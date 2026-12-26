import { endianness } from 'node:os';
import { runInNewContext } from 'node:vm';

// Adapter for the pinned TeaVM output. Never silently patch a different
// TNoodle version if the generator or the solver layout changes.
function replaceOnce(source: string, marker: string, replacement: string) {
  if (source.indexOf(marker) < 0 || source.indexOf(marker) !== source.lastIndexOf(marker)) {
    throw new Error('Check watch TNoodle adapter: ' + marker);
  }
  return source.replace(marker, () => replacement);
}

// Only tables populated by CoordCube.init. The remaining static fields are
// constructed normally by the TeaVM class initializers. No seeds or solves
// are included in the bundle.
const cubeFields = [
  ...['FlipS2R', 'TwistS2R', 'EPermS2R', 'Perm2CombP', 'PermInvEdgeSym',
    'MPermInv', 'FlipR2S', 'TwistR2S', 'EPermR2S', 'FlipS2RF'].map(id => 'cm_CubieCube_' + id),
  ...['UDSliceMove', 'TwistMove', 'FlipMove', 'UDSliceConj', 'UDSliceTwistPrun',
    'UDSliceFlipPrun', 'TwistFlipPrun', 'CPermMove', 'EPermMove', 'MPermMove',
    'MPermConj', 'CCombPConj', 'MCPermPrun', 'EPermCCombPPrun'].map(id => 'cm_CoordCube_' + id),
].join(',');

// These solvers allocate the arrays before calling their table builders.
// Keep class initialization lazy so unused events never decode their data.
function puzzle(solver: string, names: string[], builders = ['initMoves', 'initPrun']) {
  const prefix = 'owtp_' + solver + 'Solver_';
  return {
    fields: names.map(name => prefix + name).join(','),
    initialize: prefix + '$callClinit();',
    marker: builders.map(name => prefix + name + '();').join('\n    '),
  };
}

const groups = [
  {
    fields: cubeFields,
    initialize: 'cm_Search_init(); if (cm_CoordCube_initLevel !== 2) throw Error("Incomplete watch tables");',
    marker: 'cm_CoordCube_init = $fullInit => {',
  },
  puzzle('TwoByTwo', ['movePerm', 'moveOrient', 'prunPerm', 'prunOrient']),
  puzzle('Pyraminx', ['moveEdgePerm', 'moveEdgeOrient', 'moveCornerOrient', 'prunPerm', 'prunOrient']),
  puzzle('Skewb', ['permmv', 'twstmv', 'permprun', 'twstprun'], ['init']),
];

function visitRows(fields: string, callback: string) {
  return `for (const table of [${fields}]) {
    if (ArrayBuffer.isView(table.data)) ${callback}(table.data);
    else for (const row of table.data) ${callback}(row.data);
  }`;
}

export function watchSolverTables(source: string) {
  if (endianness() !== 'LE') throw new Error('Watch tables require a little-endian build host');
  const probe = replaceOnce(source, '$rt_exports.main = $rt_export_main;',
    groups.map(({ initialize, fields }, i) =>
      `${initialize} { const emit = view => collect(${i}, view); ${visitRows(fields, 'emit')} }`
    ).join('\n'));
  const chunks = groups.map((): Buffer[] => []);
  runInNewContext(probe, {
    exports: {},
    collect: (i: number, view: ArrayBufferView) =>
      chunks[i].push(Buffer.from(view.buffer, view.byteOffset, view.byteLength)),
  }, { timeout: 10000 });

  for (const [i, { marker, fields }] of groups.entries()) {
    const snapshot = Buffer.concat(chunks[i]).toString('base64');
    if (!snapshot) throw new Error('Missing watch tables for ' + marker);
    const restore = `
      const bytes = Uint8Array.fromBase64("${snapshot}");
      let offset = 0;
      function restore(view) {
        const end = offset + view.byteLength;
        new Uint8Array(view.buffer, view.byteOffset, view.byteLength).set(bytes.subarray(offset, end));
        offset = end;
      }
      ${visitRows(fields, 'restore')}
      if (offset !== bytes.length) throw new Error("Invalid watch table size");
    `;
    // QuickJS provides a native decoder. Retain the original builders for
    // other runtimes. Correction may enter min2phase before the first scramble.
    source = replaceOnce(source, marker, fields === cubeFields ? `${marker}
      if (cm_CoordCube_initLevel === 2) return;
      if (typeof Uint8Array.fromBase64 === 'function') {
        cm_CoordCube_$callClinit();
        cm_CubieCube_$callClinit();
        ${restore}
        cm_CoordCube_initLevel = 2;
        return;
      }` : `
      if (typeof Uint8Array.fromBase64 === 'function') {
        ${restore}
      } else {
        ${marker}
      }`);
  }

  // SearchWCA interprets probeMin as milliseconds spent improving an
  // already valid solution. Keep the sampled state, 21-move cap, search
  // timeout and generateWcaScramble's minimum-distance rejection intact.
  return replaceOnce(source,
    '$solution0($randomState, 21, Long_fromInt(60000), Long_fromInt(200), 2,',
    '$solution0($randomState, 21, Long_fromInt(60000), Long_fromInt(0), 2,');
}
