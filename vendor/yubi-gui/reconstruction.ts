import { clone, normalizeInput, expandAndSimplify } from './core.ts';
import { errorMessage, type Schedule, type Line, type BoundLine } from './types.ts';
const RECON_TOKEN = /^([URFDLBurfdlbMESxyz])(2'|'2|2|'|3)?$/;
function parseSolution(text: string) {
  const lines: (Line & { source: string })[] = [];
  String(text || '')
    .split(/\r?\n/)
    .forEach((raw, n) => {
      const m = /^(.*?)(?:\/\/|#)(.*)$/.exec(raw);
      const source = (m ? m[1] : raw).trim().replace(/\s+/g, ' '),
        comment = (m ? m[2] : '').trim();
      if (!source) return;
      let moves;
      try {
        moves = expandAndSimplify(source);
      } catch (e) {
        throw Error(`${n + 1}行目：${errorMessage(e)}`);
      }
      if (!moves.length) return;
      const alg = moves.join(' ');
      lines.push({ alg, comment: comment || (alg !== normalizeInput(source) ? source : ''), source });
    });
  return lines;
}
function parseScramble(text: string) {
  let tokens;
  try {
    tokens = expandAndSimplify(
      String(text || '')
        .replace(/\/\/.*$/gm, '')
        .replace(/#.*$/gm, '')
    );
  } catch (e) {
    throw Error(`スクランブル：${errorMessage(e)}`);
  }
  const bad = tokens.find((t) => !RECON_TOKEN.test(t));
  if (bad) throw Error(`スクランブルに読めない記号があります：${bad}`);
  return tokens.map((t) => t.replace(/'2$/, "2'").replace(/^(.)3$/, "$1'"));
}
function parseTime(text: string) {
  const t = String(text || '').trim();
  if (!t) return null;
  const m = /^(?:(\d+):)?(\d+(?:\.\d+)?)$/.exec(t);
  if (!m) throw Error('タイムは 12.34 または 1:02.34 の形で入れてください。');
  const sec = (+m[1] || 0) * 60 + +m[2];
  if (!(sec > 0)) throw Error('タイムは0より大きい値にしてください。');
  return sec;
}
/* 行ごとの生の経路（エンジン出力そのまま）を1本にする。時刻は行ごとに続いているのでそのまま並べ、
   move の i・path_index・regrip の after_pos だけ全体の番号に直す。lanes は前の行の残り（回復など）が
   次の行にも入っているので id で重複を落とす。 */
function combineSegments(
  segments: (Line & { route: Schedule })[],
  scramble: string[]
): Schedule & { segments: BoundLine[] } {
  const first = segments[0].route,
    last = segments[segments.length - 1].route;
  const out: Schedule & { segments: BoundLine[] } = {
    ...clone(first),
    moves: [],
    path: [],
    regrips: [],
    lanes: {},
    pose_bindings: {},
    clip_hashes: {},
    limitations: [],
    segments: [],
    recon: true,
    scramble_setup: [...scramble],
  };
  const seen = new Set();
  let moveOffset = 0,
    pathOffset = 0;
  segments.forEach((sg, k) => {
    const r = sg.route;
    out.segments.push({
      index: k,
      alg: sg.alg,
      comment: sg.comment,
      move_start: moveOffset,
      move_count: r.moves.length,
      path_start: pathOffset,
      path_count: r.path.length,
    });
    for (const m of r.moves)
      out.moves.push({ ...clone(m), i: moveOffset + m.i, path_index: pathOffset + m.path_index });
    for (const [rgIndex, rg] of (r.regrips || []).entries())
      out.regrips.push({
        ...clone(rg),
        path_index: pathOffset + rg.path_index,
        segment_index: k,
        source_regrip_index: rgIndex,
        after_pos: moveOffset + (rg.after_pos ?? -1),
      });
    out.path.push(...r.path);
    for (const [key, events] of Object.entries(r.lanes || {})) {
      out.lanes[key] ??= [];
      for (const e of events) {
        const id = e.id || JSON.stringify([key, e.kind, e.start, e.end]);
        if (seen.has(id)) continue;
        seen.add(id);
        out.lanes[key].push(clone(e));
      }
    }
    Object.assign(out.pose_bindings, r.pose_bindings || {});
    if (Array.isArray(r.clip_hashes)) {
      if (!Array.isArray(out.clip_hashes)) out.clip_hashes = [];
      out.clip_hashes.push(...r.clip_hashes);
    } else Object.assign(out.clip_hashes, r.clip_hashes || {});
    out.limitations.push(...(r.limitations || []));
    moveOffset += r.moves.length;
    pathOffset += r.path.length;
  });
  for (const key of Object.keys(out.lanes)) out.lanes[key].sort((a, b) => a.start - b.start);
  for (const field of ['t_end', 't_turn_end', 't_task_end', 't_motion_end'] as const)
    out[field] = Math.max(...segments.map((sg) => +sg.route[field] || 0));
  out.end_state = clone(last.end_state);
  for (const field of ['cost', 'preference_score', 'physical_cost', 'awk', 'bursts'] as const)
    if (segments.every((sg) => Number.isFinite(sg.route[field])))
      out[field] = segments.reduce((a, sg) => a + sg.route[field]!, 0);
  out.alg = segments.map((sg) => sg.alg).join(' ');
  out.id = 'recon:' + segments.map((sg) => sg.route.id).join('|');
  return out;
}

export { parseSolution, parseScramble, parseTime, combineSegments };
