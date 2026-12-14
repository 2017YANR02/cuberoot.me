/**
 * hsv-sampler.ts — 图像采样层 (reconstructor 的 CV 适配器)
 *
 * 用纯 JS 解码 PNG, 按 OpenCV 8-bit 的方式做 BGR->HSV, 在小块区域上取均值。
 * 复现原 Python 的 `np.mean(cv2.cvtColor(img, BGR2HSV)[patch], axis=(0,1))`:
 * 逐像素转 HSV 并四舍五入到 uint8, 再对三个通道求均值。
 *
 * 这里不需要 OpenCV: reconstructor 只要几个采样点的均值 HSV。真正需要 OpenCV
 * 的是 detect_cube (轮廓/角点等), 那部分尚未移植。
 */

import { readFileSync } from "node:fs";
import { PNG } from "pngjs";
import type { Hsv, Observation, Classified, SamplePoint } from "../reconstructor.ts";
import { classifyColor, SAMPLE_POINTS, REF_R_CENTER } from "../reconstructor.ts";

export interface DecodedImage {
  readonly width: number;
  readonly height: number;
  /** RGBA, 行优先 */
  readonly data: Uint8Array | Buffer;
}

export function loadPng(path: string): DecodedImage {
  const png = PNG.sync.read(readFileSync(path));
  return { width: png.width, height: png.height, data: png.data };
}

/** OpenCV 8-bit BGR->HSV 单像素: 返回四舍五入到整数的 [H(0-180), S(0-255), V(0-255)] */
export function rgbToHsv(r: number, g: number, b: number): [number, number, number] {
  const v = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const diff = v - min;

  const s = v === 0 ? 0 : Math.round((diff * 255) / v);

  let h: number;
  if (diff === 0) {
    h = 0;
  } else if (v === r) {
    h = (60 * (g - b)) / diff;
  } else if (v === g) {
    h = 120 + (60 * (b - r)) / diff;
  } else {
    h = 240 + (60 * (r - g)) / diff;
  }
  if (h < 0) h += 360;
  return [Math.round(h / 2), s, v]; // H/2 收进 [0,180]

}

/**
 * 在相对坐标 (relX, relY) 处取一小块区域的均值 HSV。
 * 采样窗口为 [x-radius, x+radius) × [y-radius, y+radius) — 与原 numpy 切片一致 (宽 2*radius)。
 * 坐标基于 (refW, refH) 缩放并裁剪到公共尺寸, 复现原代码对齐两帧到最小公共尺寸的行为。
 */
export function samplePointHsv(
  img: DecodedImage,
  relX: number,
  relY: number,
  refW: number,
  refH: number,
  radius = 5,
): Hsv {
  let x = Math.trunc(relX * refW);
  let y = Math.trunc(relY * refH);
  x = Math.max(radius, Math.min(refW - radius, x));
  y = Math.max(radius, Math.min(refH - radius, y));

  const { width, data } = img;
  let sh = 0;
  let ss = 0;
  let sv = 0;
  let n = 0;
  for (let py = y - radius; py < y + radius; py++) {
    for (let px = x - radius; px < x + radius; px++) {
      const idx = (py * width + px) * 4;
      const [h, s, v] = rgbToHsv(data[idx]!, data[idx + 1]!, data[idx + 2]!);
      sh += h;
      ss += s;
      sv += v;
      n += 1;
    }
  }
  return [sh / n, ss / n, sv / n];
}

export interface PointSample {
  readonly point: SamplePoint;
  readonly hsv: Hsv;
  readonly color: Classified;
}

export interface FrameSampling {
  /** 传给 determineMove 的观测 (取自 img2 = "转动后"帧) */
  readonly observations: Observation[];
  /** 每个观测点的原始 HSV + 分类, 供诊断打印 */
  readonly samples: PointSample[];
  /** R 面中心基准 HSV (取自 img1), 仅诊断用 */
  readonly refHsv: Hsv;
}

/**
 * 采样一对帧 (img1 = 转动前 / img2 = 转动后), 产出 determineMove 所需的观测。
 * 坐标按两帧最小公共尺寸缩放, 与原 reconstructor 对齐逻辑一致。
 */
export function sampleFramePair(img1Path: string, img2Path: string): FrameSampling {
  const img1 = loadPng(img1Path);
  const img2 = loadPng(img2Path);
  const refW = Math.min(img1.width, img2.width);
  const refH = Math.min(img1.height, img2.height);

  const samples: PointSample[] = SAMPLE_POINTS.map((point) => {
    const hsv = samplePointHsv(img2, point.rel[0], point.rel[1], refW, refH);
    return { point, hsv, color: classifyColor(hsv) };
  });

  const observations: Observation[] = samples.map((s) => ({
    facelet: s.point.facelet,
    color: s.color,
  }));

  const refHsv = samplePointHsv(img1, REF_R_CENTER[0], REF_R_CENTER[1], refW, refH);

  return { observations, samples, refHsv };
}
