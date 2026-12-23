"""用 macOS 自带的解码器在互不重叠的时间窗内取样。"""

from pathlib import Path

import cv2
import numpy as np
import objc
from AVFoundation import AVAssetImageGenerator, AVMediaTypeVideo, AVURLAsset
from CoreMedia import CMTimeGetSeconds, CMTimeMake, CMTimeMultiply

# 在主线程解析 PyObjC 的延迟绑定，避免多个解码线程同时首次加载同一个符号。
from Foundation import NSURL
from Quartz import (
    CGDataProviderCopyData,
    CGImageGetBitmapInfo,
    CGImageGetBitsPerComponent,
    CGImageGetBitsPerPixel,
    CGImageGetBytesPerRow,
    CGImageGetDataProvider,
    CGImageGetHeight,
    CGImageGetWidth,
    kCGBitmapAlphaInfoMask,
    kCGBitmapByteOrder32Little,
    kCGBitmapByteOrderMask,
    kCGImageAlphaNoneSkipFirst,
    kCGImageAlphaPremultipliedFirst,
)


def sampleFrames(path: Path, count: int, *, timer=False) -> list[np.ndarray]:
    """允许 AVFoundation 就近选择可独立解码的帧，不能可靠抽样时交给 OpenCV。"""
    with objc.autorelease_pool():
        url = NSURL.fileURLWithPath_(str(path.absolute()))
        asset = AVURLAsset.URLAssetWithURL_options_(url, None)
        tracks = asset.tracksWithMediaType_(AVMediaTypeVideo)
        if len(tracks) != 1:
            return []
        track = tracks[0]
        frameDuration = track.minFrameDuration()
        duration = track.timeRange().duration
        # 手机录像常有变帧率和非零轨道起点。大显只需独立时间窗，按毫秒取样。
        if timer:
            frameDuration = CMTimeMake(1, 1000)
        step = CMTimeGetSeconds(frameDuration)
        if not step > 0 or (not timer and CMTimeGetSeconds(track.timeRange().start) != 0):
            return []
        total = round(CMTimeGetSeconds(duration) / step)
        start, end = (0.28, 0.96) if timer else (0.1, 0.9)
        positions = np.linspace(int(total * start), int(total * end), count, dtype=int)
        # 两个相邻窗口之间至少留一帧，短片或帧率不稳定的素材用原流程。
        radius = (int(np.diff(positions).min()) - 2) // 2
        if radius < 1 or (not timer and abs(step * track.nominalFrameRate() - 1) > 0.001):
            return []
        generator = AVAssetImageGenerator.assetImageGeneratorWithAsset_(asset)
        generator.setAppliesPreferredTrackTransform_(True)
        tolerance = CMTimeMultiply(frameDuration, radius)
        generator.setRequestedTimeToleranceBefore_(tolerance)
        generator.setRequestedTimeToleranceAfter_(tolerance)
        frames = []
        for position in positions:
            with objc.autorelease_pool():
                pts = CMTimeMultiply(frameDuration, int(position))
                image, error = generator.copyCGImageAtTime_actualTime_error_(pts, objc.NULL, None)
                if error or not image:
                    return []
                # 仅处理小端 BGRX/BGRA。宽色域、高位深等其他布局回退。
                flags = CGImageGetBitmapInfo(image)
                if (CGImageGetBitsPerPixel(image) != 32
                        or CGImageGetBitsPerComponent(image) != 8
                        or flags & kCGBitmapByteOrderMask != kCGBitmapByteOrder32Little
                        or flags & kCGBitmapAlphaInfoMask not in (
                            kCGImageAlphaNoneSkipFirst, kCGImageAlphaPremultipliedFirst)):
                    return []
                w, h = CGImageGetWidth(image), CGImageGetHeight(image)
                stride = CGImageGetBytesPerRow(image)
                data = CGDataProviderCopyData(CGImageGetDataProvider(image))
                pixels = np.ndarray((h, w, 4), np.uint8, data, strides=(stride, 4, 1))
                frames.append(cv2.cvtColor(pixels, cv2.COLOR_BGRA2BGR))
        return frames
