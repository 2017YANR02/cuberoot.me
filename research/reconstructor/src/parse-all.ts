/**
 * parse-all.ts — 解析手写复盘标注 (videos/*.splits.txt), 拆出每段的主面名, 作为检测结果的 ground truth。
 * 与 CV 流水线无关。
 *
 * 关键规则 (来自 recon.md):
 *   - 无空格的复合 token 算 1 段 (如 UD' -> 主面 U, L2'x' -> 主面 L)
 *   - y 转体单独分段, x 转体不单独分段
 *   - 双层转 (u/d/r/f/l) 算独立段
 */

// 指法符号: ↑ ↓ · — 在两个 move 之间起分隔作用
const FINGERING = "↑↓·";

/** 指法记号替换为空格后 split */
export function splitByFingering(t: string): string[] {
  let s = t;
  for (const c of FINGERING) s = s.split(c).join(" ");
  return s.split(/\s+/).filter((p) => p.length > 0);
}

/**
 * 从一个无空格 token 中提取段的主面名。
 * 规则: 第一个出现的 UDLRFB 或双层转 udlrf 字母即主面;
 * 纯转体 y -> 'y', x -> null (不单独分段)。
 */
export function getFace(token: string): string | null {
  for (const ch of token) {
    if ("UDLRFB".includes(ch)) return ch;
    if ("udlrf".includes(ch)) return ch.toUpperCase();
  }
  if (token.startsWith("y")) return "y";
  if (token.startsWith("x")) return null;
  return null;
}

export interface SegParse {
  readonly splits: number[];
  readonly segLabels: string[];
  readonly nSegs: number;
}

/** 解析一个 splits.txt 的内容, 返回 splits / 每段面名 / 段数 */
export function parseSegMoves(content: string): SegParse {
  const lines = content.trim().split("\n");

  const splitsLine = lines.find((l) => l.trim().startsWith("Splits:"));
  let splits: number[] = [];
  if (splitsLine) {
    splits = splitsLine
      .trim()
      .slice(7)
      .replace(/\|+$/, "")
      .split(":")
      .map((x) => parseInt(x, 10));
  }
  const nSegs = splits.length - 1;

  const reconLines: string[] = [];
  for (const line of lines) {
    const stripped = line.trim();
    if (stripped.startsWith("Splits:") || !stripped) continue;
    // Python re 的 \d 匹配 Unicode 数字, 故用 \p{Nd} 兼容全角数字 (如 "３段")
    if (/^\p{Nd}+\s*(段|STM)/u.test(stripped)) continue;
    reconLines.push(stripped);
  }

  const segLabels: string[] = [];
  for (let line of reconLines) {
    const commentAt = line.indexOf("//");
    if (commentAt !== -1) line = line.slice(0, commentAt);
    line = line.trim();
    if (!line) continue;

    for (const token of line.split(/\s+/)) {
      for (const p of token.split("...")) {
        for (const st of splitByFingering(p)) {
          const face = getFace(st);
          if (face === null) continue;
          segLabels.push(face);
        }
      }
    }
  }

  return { splits, segLabels, nSegs };
}
