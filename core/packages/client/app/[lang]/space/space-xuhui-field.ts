// Shared by the offline ground bake and the runtime shader. Work at four
// samples per metre. The western blocks use half as many horizontal texels
// on disk and GPU. The five tanks and the river gardens keep every sample.
const split = -144, ox = 624;
export const groundField = { ox, oz: 292, width: 984, height: 848, half: (ox + split) / 2 } as const;
