/**
 * parse-all CLI — 解析 videos/ 下所有复盘标注, 汇总每面段数。
 * 用法: pnpm parse-all [file1.splits.txt ...]   (默认跑内置 FILES 列表)
 */

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseSegMoves } from "../parse-all.ts";

const VIDEOS_DIR = "videos";
const DEFAULT_FILES = [
  "1 4.448.MP4.splits.txt",
  "2 4.369.MP4.splits.txt",
  "3 4.375.MP4.splits.txt",
  "4 4.610.MP4.splits.txt",
  "5 4.067.MP4.splits.txt",
];

function main(): void {
  const files = process.argv.slice(2);
  const targets = files.length > 0 ? files : DEFAULT_FILES;

  const totalFaces = new Map<string, number>();
  let allSegs = 0;
  let allGood = true;
  let anyFound = false;

  for (const fn of targets) {
    const path = files.length > 0 ? fn : join(VIDEOS_DIR, fn);
    if (!existsSync(path)) {
      console.log(`=== ${fn}: (文件不存在, 跳过) ===\n`);
      continue;
    }
    anyFound = true;
    const { segLabels, nSegs } = parseSegMoves(readFileSync(path, "utf-8"));
    const vName = fn.replace(".MP4.splits.txt", "");

    const faces = new Map<string, number>();
    for (const m of segLabels) faces.set(m, (faces.get(m) ?? 0) + 1);

    console.log(`=== ${vName}: ${nSegs} segs ===`);
    segLabels.forEach((m, i) => console.log(`  ${String(i + 1).padStart(3)}. ${m}`));
    // 序数排序, 与 Python sorted() 一致 (localeCompare 会按区域规则, 大小写混排时会分叉)
    const facesStr = [...faces.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    console.log(`  Faces: {${facesStr.map(([k, v]) => `${k}: ${v}`).join(", ")}}`);

    if (nSegs !== segLabels.length) {
      console.log(`  *** MISMATCH: ${nSegs} segs vs ${segLabels.length} labels ***`);
      allGood = false;
    } else {
      console.log("  OK");
    }
    console.log("");

    for (const [k, v] of faces) totalFaces.set(k, (totalFaces.get(k) ?? 0) + v);
    allSegs += nSegs;
  }

  if (!anyFound) {
    console.log("没有找到任何 splits.txt 文件。把标注放到 videos/ 下, 或作为参数传入路径。");
    return;
  }

  console.log(`=== TOTAL: ${allSegs} segments ===`);
  for (const face of [...totalFaces.keys()].sort()) {
    if (face !== "y") console.log(`  ${face}: ${totalFaces.get(face)}`);
  }
  const yCount = totalFaces.get("y") ?? 0;
  if (yCount) console.log(`  y-rotation: ${yCount}`);
  const realTotal = [...totalFaces].reduce((sum, [k, v]) => (k === "y" ? sum : sum + v), 0);
  console.log(`  Total (excl y): ${realTotal}`);
  console.log(allGood ? "\nAll OK!" : "\nMismatches found!");
}

main();
