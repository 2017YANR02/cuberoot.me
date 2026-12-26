import { cubeOnly, resolveU2DoubleFlick } from './alg_notation';

/**
 * 吃镜像系统(issue #40 T5)的 set —— **`puzzle/set` 全名**,client 与 server 共用这一份。
 *
 * 门槛:每个 case 有且仅有一个 F2L 槽、槽已归一到 FR、镜像伙伴**就在同一个 set 里**。
 * 八个候选逐一核过(`scripts/mirror-link-plan.mts`,结果见 docs/product/cubing/history/issue-40-alg-mirror-plan.md §5.7),
 * 只有这三个够格:
 *
 *   f2l   41 案:38 配对 + 3 自镜像,一个不缺;± 命名与状态判据 38/38 全对
 *   zbls  305 案:296 配对 + 9 自镜像,一个不缺(但 ± 命名只有 32/284 对得上 —— 别信名字)
 *   cls   97 案:93 配对 + 3 自镜像 + 1 缺(那 1 个槽在 BL,归一后补上)
 *
 * 这三个只是**有镜像伙伴**;能不能把生成的公式写回库是另一档,见 {@link MIRROR_ALG_SYNC_SETS}。
 *
 * 落选的原因各不相同,想加回来先看 §5.7:
 *   wv / sv / vls —— 各自只覆盖**一种** F2L 构型(全 A+ / 全 B+ / 全 A+),镜像伙伴那一族
 *                    库里压根没收录,开了就等于凭空造 243 个 case;
 *   adv-f2l       —— 54 个 case **每个破两个槽**,按设计就不是单槽 set;
 *   sbls          —— Roux 二块,补 y² 之后 σ 仍成立,但 65 个伙伴全不在库,
 *                    且 40/65 的 setup 带 x 转体,颜色框架都不统一。
 */
export const MIRROR_SETS: ReadonlySet<string> = new Set(['3x3/f2l', '3x3/zbls', '3x3/cls']);

/**
 * 还能把生成的镜像公式**写回库**的 set —— 比 {@link MIRROR_SETS} 少一个 cls。
 *
 * 差别不在数学上,在数据形状上:镜像公式落到的是**别的视角**(左右镜落伙伴的 FL、前后镜落
 * 伙伴的 BR、y² 落自己的 BL,见上面那张表),而 f2l / zbls 的每个 case 都存了四个视角的
 * 公式数组,cls 只存一个(FR)。cls 没有 FL / BL / BR 那三个数组,生成的公式**没有格子可放**。
 *
 * 所以 cls 拿得到伙伴链和 case 页上现算的三份镜像,拿不到入库同步。要让它也同步,得先给
 * cls 补四视角数据(独立一件事,不在 T5 里)。
 */
export const MIRROR_ALG_SYNC_SETS: ReadonlySet<string> = new Set(['3x3/f2l', '3x3/zbls']);

/** Track wrist turns from two home grips in execution order. A repeated or
 * inverted group can execute the same written U2 with different grips. */
export function y2GripNotation(alg: string, source: string): string {
  if (!alg.includes('U2') || /\)[0-9']/.test(alg) ||
      cubeOnly(source) !== source.trim().replace(/\s+/g, ' ')) return alg;
  let right = 0;
  let left = 0;
  let known = true;
  return alg.replace(/[^\s()]+/g, token => {
    if (!known) return token;
    const wrist = /^([RLrl])(?:w)?(2)?(')?$/.exec(token);
    if (wrist) {
      const amount = (wrist[2] ? 2 : 1) * (wrist[3] ? -1 : 1);
      if (wrist[1].toUpperCase() === 'R') right = (right + amount + 4) % 4;
      else left = (left + amount + 4) % 4;
    } else if (token === 'U2' || token === "U2'") {
      return resolveU2DoubleFlick(token, { leftHome: left === 0, rightHome: right === 0 });
    } else if (!/^U'?$/.test(token)) {
      known = false;
    }
    return token;
  });
}
