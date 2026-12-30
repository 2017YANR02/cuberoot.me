"""Standalone conservative 4x4 ink filter. Input a sequence of RGB[A] frames and their gridRGB ink maps.

No image, frame, source, puzzle state or solve metadata is stored or queried.
Construct a single instance inside a single inference process and reuse it.
"""
from __future__ import annotations
import hashlib
from pathlib import Path
from typing import Sequence

import cv2 as cv
import numpy as np

_SIDE = 112
MODEL_SHA256 = "48e9614eea914e4f3e0f94dd8bec289ad81a6a0bc5ebc4fdc8acf7e297ff2de0"


def _load_opencv(file: Path):
    net = cv.dnn.readNetFromONNX(str(file))
    net.setPreferableBackend(cv.dnn.DNN_BACKEND_OPENCV)
    if hasattr(net, "enableWinograd"):
        net.enableWinograd(False)

    def infer(images):
        x = np.ascontiguousarray(images.transpose(0, 3, 1, 2), dtype=np.float32)
        x /= np.float32(127.5)
        x -= np.float32(1.)
        net.setInput(x)
        logits = net.forward()
        if logits.shape != (len(x), 10, _SIDE, _SIDE):
            raise ValueError("Unexpected 4x4 network output shape")
        p = logits[:, :9]
        p -= p.max(axis=1, keepdims=True)
        np.exp(p, out=p)
        p /= p.sum(axis=1, keepdims=True)
        logits[:, 9] = 1. / (1. + np.exp(-logits[:, 9]))
        return np.ascontiguousarray(logits.transpose(0, 2, 3, 1))

    return infer


def _prepare(rgb):
    if not isinstance(rgb, np.ndarray) or rgb.dtype != np.uint8:
        raise TypeError("Expected an RGB or RGBA uint8 array")
    if rgb.ndim != 3 or rgb.shape[2] not in (3, 4):
        raise ValueError("Expected H x W x 3 or H x W x 4")
    h, w = rgb.shape[:2]
    if min(w, h) < 8 or abs(h - w) > 1:
        raise ValueError("Expected a square crop within one pixel of rounding")
    image = rgb[:, :, :3]
    if (w, h) == (_SIDE, _SIDE):
        return image
    method = cv.INTER_AREA if max(w, h) > _SIDE else cv.INTER_LINEAR
    return cv.resize(image, (_SIDE, _SIDE), interpolation=method)


def filter_ink(scores: np.ndarray, ink: np.ndarray) -> np.ndarray:
    """Only suppress low-support observations. Every other ink byte is unchanged."""
    if not isinstance(ink, np.ndarray) or ink.ndim != 2 or ink.dtype != np.uint8:
        raise TypeError("Expected a two-dimensional uint8 ink array")
    if scores.shape != (_SIDE, _SIDE, 10) or not np.isfinite(scores).all():
        raise ValueError("Invalid 4x4 pixel evidence")
    outside = scores[..., 6:9].sum(-1)
    nearby = cv.dilate(1. - outside, np.ones((3, 3), np.uint8))

    def project(a):
        return cv.resize(a.astype(np.uint8), ink.shape[::-1], interpolation=cv.INTER_NEAREST_EXACT).astype(bool)

    hue = ink & 15
    low = (ink >> 4) <= 10
    pale = (hue == 0) | ((hue == 3) & low)
    weak = (hue < 6) & low
    remove = (pale & project((outside >= .85) & (nearby < .45))) | (
        weak & project((outside >= .975) & (nearby < .25))
    )
    return np.where(remove, 15, ink).astype(np.uint8)


class StickerMask:
    """Create one instance per stream. The OpenCV DNN backend is not thread safe."""

    def __init__(self, backend: str = "opencv", folder=None):
        if backend != "opencv":
            raise ValueError("Expected OpenCV DNN")
        root = Path(folder) if folder is not None else Path(__file__).resolve().parent
        file = root / "stickers.onnx"
        if hashlib.sha256(file.read_bytes()).hexdigest() != MODEL_SHA256:
            raise ValueError("4x4 model SHA256 mismatch")
        self._infer = _load_opencv(file)

    def scores(self, rgbs: Sequence[np.ndarray]) -> np.ndarray:
        """Return 9 class probabilities followed by center heat per 112 x 112 pixel."""
        if not 1 <= len(rgbs) <= 16:
            raise ValueError("Pass from 1 to 16 images per batch")
        return self._infer(np.stack([_prepare(image) for image in rgbs]))

    def batch(self, rgbs: Sequence[np.ndarray], inks: Sequence[np.ndarray]) -> list[np.ndarray]:
        if len(rgbs) != len(inks) or any(
            frame.shape[:2] != ink.shape for frame, ink in zip(rgbs, inks)
        ):
            raise ValueError("Match the image dimensions and frame counts before filtering")
        return [filter_ink(p, ink) for p, ink in zip(self.scores(rgbs), inks)]

    def __call__(self, rgb: np.ndarray, ink: np.ndarray) -> np.ndarray:
        return self.batch([rgb], [ink])[0]


def network_ink(scores: np.ndarray) -> np.ndarray:
    # This is the frozen network's original colour threshold and confidence packing.
    labels = scores[:, :, :9].argmax(-1).astype(np.uint8)
    confidence = scores[:, :, :6].max(-1)
    weight = np.rint(confidence * 255).astype(np.uint8) & 240
    network = np.where((labels < 6) & (confidence >= .55), labels | weight, 15).astype(np.uint8)
    return network
