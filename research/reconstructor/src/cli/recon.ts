/**
 * recon CLI — 回归测试: 对一组 (img1, img2, expected) 帧对跑 determineMove, 打印 PASS/FAIL。
 * 用法: pnpm recon           (跑内置 test_cases)
 *      pnpm recon a.png b.png (推断单对)
 */

import { existsSync } from "node:fs";
import { determineMove, COLOR_NAMES } from "../reconstructor.ts";
import { sampleFramePair } from "../vision/hsv-sampler.ts";

interface TestCase {
  img1: string;
  img2: string;
  expected: string;
}

const TEST_CASES: TestCase[] = [
  { img1: "frames/44.png", img2: "frames/45.png", expected: "U'" },
  { img1: "frames/43.png", img2: "frames/44.png", expected: "R'" },
];

function reconPair(img1: string, img2: string): string {
  const { observations, samples, refHsv } = sampleFramePair(img1, img2);

  console.log(
    `[视觉特征] 基准 R-center HSV: H=${refHsv[0].toFixed(0)} S=${refHsv[1].toFixed(0)} V=${refHsv[2].toFixed(0)}`,
  );
  for (const { point, hsv, color } of samples) {
    console.log(
      `[视觉特征] Facelet ${point.facelet}: ${COLOR_NAMES[color]} (H=${hsv[0].toFixed(0)} S=${hsv[1].toFixed(0)})`,
    );
  }

  const { move, ranked } = determineMove(observations);
  const second = ranked[1] ? `${ranked[1].move}(${ranked[1].score})` : "无";
  console.log(`[匹配结果] 最佳: ${move} (来自 ${ranked.length} 个候选), 次选: ${second}`);
  return move;
}

function main(): void {
  const args = process.argv.slice(2);

  if (args.length === 2) {
    const move = reconPair(args[0]!, args[1]!);
    console.log(`=== 结合状态机最终判断出的单步转动为: ${move} ===`);
    return;
  }

  console.log("=== Starting Regression Test ===\n");
  let passed = 0;
  for (const { img1, img2, expected } of TEST_CASES) {
    console.log(`--- Testing ${img1} -> ${img2} ---`);
    console.log(`Expected: ${expected}`);
    if (!existsSync(img1) || !existsSync(img2)) {
      console.log(`Error: Images not found: ${img1}, ${img2}\n`);
      continue;
    }
    const move = reconPair(img1, img2);
    const ok = move === expected;
    if (ok) passed += 1;
    console.log(`Detected: ${move}`);
    console.log(`Result: ${ok ? "PASS" : "FAIL"}\n`);
  }
  console.log(`=== Test Complete: ${passed}/${TEST_CASES.length} passed ===`);
  if (passed !== TEST_CASES.length) process.exitCode = 1;
}

main();
