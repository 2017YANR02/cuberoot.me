// Ported from packages/client-vite/src/utils/scrambleGenerator.ts

export const crossColorToCubeRotation = (c: string): string => {
  switch (c) {
    case 'y': return 'x2';
    case 'b': return "x'";
    case 'r': return 'z';
    case 'g': return 'x';
    case 'o': return "z'";
    case 'w': return '';
    default:
      console.error('crossColorToCubeRotation: invalid color', c);
      return '';
  }
};

export const inverseScramble = (s: string): string => {
  const arr = s.split(' ');
  return arr
    .map((it) => {
      if (it.length === 0) return '';
      if (it[it.length - 1] === '2') return it;
      if (it[it.length - 1] === "'") return it.slice(0, -1);
      return `${it}'`;
    })
    .reverse()
    .join(' ');
};

export interface PllCaseInstance {
  name: string;
  rotation: string;
  dTurn: string;
  colorShift: number;
  crossColor: string;
}

// Undo the extra turn on the pictured OLL before applying its solution.
export function ollAnswer(algorithm: string, turn = ''): string {
  if (!algorithm || !['U', 'U2', "U'"].includes(turn)) return algorithm;
  return inverseScramble(turn) + ' ' + algorithm;
}

export function pllAnswer(solution: string, instance?: Pick<PllCaseInstance, 'rotation' | 'dTurn'>): string {
  if (!solution) return '';
  // Restore the displayed angle first. Once solved, undoing a d turn
  // with a U turn leaves only a harmless whole-cube rotation.
  const auf = (instance?.dTurn ?? '').replace(/^d/, 'U');
  return [instance?.rotation, solution, inverseScramble(auf)].filter(Boolean).join(' ');
}

export const scrambleForCase = (
  pllCase: PllCaseInstance | null,
  pllMap: Record<string, Record<string, string>>,
  crossColorOverride?: string
): string => {
  if (!pllCase) return '';
  const cc = crossColorOverride ? crossColorOverride[0].toLowerCase() : pllCase.crossColor;
  // The shared PLL library, like the OLL library, stores solutions.
  const setup = inverseScramble(pllMap[pllCase.name]?.noAuf ?? '');
  const crossColorChange = crossColorToCubeRotation(cc);
  const colorShift = 'y '.repeat(pllCase.colorShift).trim();
  const inversedRotation = inverseScramble(pllCase.rotation);
  return `${crossColorChange} ${colorShift} ${pllCase.dTurn} ${setup} ${inversedRotation}`
    .replace(/\s+/g, ' ')
    .trim();
};
