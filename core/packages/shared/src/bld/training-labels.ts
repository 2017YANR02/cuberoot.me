// Matches the cycle-break options shared by the tracing and scramble trainers.
export const CYCLE_BREAK_LABELS = {
  order: { zh: '借位顺序', en: 'Cycle break order' },
  keepHueC: { zh: '角块保持色相借位', en: 'Preserve corner orientation at cycle breaks' },
  keepHueE: { zh: '棱块保持色相借位', en: 'Preserve edge orientation at cycle breaks' },
  skipC: { zh: '角块跳编法', en: 'Close the first corner cycle break last' },
  skipE: { zh: '棱块跳编法', en: 'Close the first edge cycle break last' },
} as const;

export const TRACE_AND_SOLVE = { zh: '读码还原助手', en: 'Trace & Solve' };
export const PARITY_AND_TWIST = { zh: '奇偶带翻训练', en: 'Parity + Twist (LTCT)' };
