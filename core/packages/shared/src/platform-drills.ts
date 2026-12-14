/** Lesson targets describe what to time, separately from the timer's generator IDs. */
export interface PlatformDrill {
  method?: string;
  id: string; zh: string; en: string; hintZh: string; hintEn: string;
}
function drill(id: string, zh: string, en: string, hintZh: string, hintEn: string): PlatformDrill {
  return { id, zh, en, hintZh, hintEn };
}
const full = drill('full', '整把速拧', 'Full solve', '按打乱完成整把复原，复原后停表。', 'Apply the scramble and stop when the puzzle is solved.');
const slow = drill('slow', '连贯慢拧', 'Continuous slow turns',
  '从第一步到复原，按设定的转速和停顿要求练习。',
  'Practice from the first turn to the solved state at the assigned pace.');
const two = [
  drill('face', '第一面', 'First face', '完成任意一面同色即可停表，不要求侧色对齐。', 'Stop when one face is a single color. Side colors need not match.'),
  drill('layer', '第一层', 'First layer', '复原一层，四周侧色也要对齐。', 'Stop after solving one layer with matching side colors.'),
  drill('cll', 'CLL', 'CLL', '底层已复原，完成顶层并对齐。', 'Start with a solved layer. Solve the last layer and align it.'),
  drill('eg1', 'EG-1', 'EG-1', '底面同色，底角邻换。整颗复原后停表。', 'The first face needs an adjacent corner swap. Finish the cube.'),
  drill('eg2', 'EG-2', 'EG-2', '底面同色，底角对换。整颗复原后停表。', 'The first face needs a diagonal corner swap. Finish the cube.'),
  drill('eg', 'EG 混合', 'Mixed EG', '底面已同色，识别底角排列，整颗复原后停表。', 'Identify the first-face permutation and solve the cube.'),
];
const cfop = [
  drill('cross', '底十字', 'Cross', '完成底十字，四条底棱的侧色都要对齐中心。', 'Stop with the cross solved and all four edges aligned to the centers.'),
  drill('f2l', '前两层 F2L', 'F2L', '底十字已完成。还原四组角棱，前两层完成就停表。', 'Start with the cross solved. Stop after inserting all four pairs.'),
  drill('oll', '顶面定向 OLL', 'OLL', '前两层已完成。顶面同色就停表，不要求顶层排列。', 'Start with F2L solved. Stop once the top face is oriented.'),
  drill('pll', '顶层排列 PLL', 'PLL', '顶面已同色。完成顶层排列和最终对齐。', 'Start with the top face oriented. Permute the last layer and align it.'),
  drill('ll', '完整顶层 LL', 'Last layer', '从前两层已完成开始，整颗复原后停表。', 'Start with F2L solved. Stop when the cube is solved.'),
  drill('coll', '顶角 COLL', 'COLL', '顶棱已定向。完成顶角定向和排列，不要求顶棱归位。', 'With top edges oriented, solve the last-layer corners. Edge permutation is optional.'),
  drill('zbll', '顶层 ZBLL', 'ZBLL', '前两层已完成且顶棱已定向。整颗复原后停表。', 'Start with F2L solved and last-layer edges oriented. Solve the cube.'),
  drill('eoll', '顶棱定向 EOLL', 'EOLL', '前两层已完成。还原顶层四条棱的色向。', 'Start with F2L solved. Orient the four last-layer edges.'),
  drill('ocll', '顶角定向 OCLL', 'OCLL', '顶棱已定向。保持顶棱色向，还原四个顶角的色向。', 'With top edges oriented, orient all top corners and keep the edges oriented.'),
  drill('ollcp', '顶面定向与角排列 OLLCP', 'OLLCP', '前两层已完成。还原顶层色向和角块排列。', 'Start with F2L solved. Orient the last layer and permute its corners.'),
  drill('eocp', '顶棱定向与角排列 EOCP', 'EOCP', '前两层已完成。还原顶层棱块色向和角块排列。', 'Start with F2L solved. Orient the top edges and permute the corners.'),
  drill('cll', '顶角 CLL', 'CLL', '前两层已完成。还原四个顶角，顶棱不作要求。', 'Start with F2L solved. Solve the top corners, leaving the edges free.'),
  drill('ell', '顶棱 ELL', 'ELL', '顶角已复原。还原顶棱并对齐。', 'Start with solved corners. Solve the top edges and align the cube.'),
  drill('zbls', '末槽与顶棱定向 ZBLS', 'ZBLS', '还原最后一组角棱，同时完成顶棱定向。', 'Insert the last F2L pair and orient all top edges.'),
];
const roux = [
  drill('fb', '左桥 FB', 'First block (FB)', '在左下方搭好 1×2×3 的左桥。', 'Build the lower left 1×2×3 block.'),
  drill('sb', '右桥 SB', 'Second block (SB)', '左桥已完成。搭好右桥并保持双桥完整。', 'Start with the left block solved. Build the right block and keep both intact.'),
  drill('cmll', '桥式顶角 CMLL', 'CMLL', '双桥已完成。保持双桥，解好四个顶角。', 'Keep both Roux blocks intact and solve all four top corners.'),
  drill('lse', '桥式最后六棱 LSE', 'Last six edges', '双桥和顶角已完成。解好最后六棱并对齐。', 'Start with both blocks and the corners solved. Solve the last six edges and align.'),
];
const zz = [
  drill('eoline', 'EOLine', 'EOLine', '还原全部棱的色向，并归位底层前棱和后棱。', 'Orient all edges and solve the front and back edges of the bottom layer.'),
  drill('zzleft', '左块', 'Left block', '保持 EOLine，完成左下方的 1×2×3 块。', 'Keep EOLine solved and build the lower left 1×2×3 block.'),
  drill('zzright', '右块', 'Right block', '保持 EOLine 和左块，完成右块。', 'Keep EOLine and the left block solved and finish the right block.'),
  drill('zzll', '顶层 LL', 'Last layer', '前两层和棱块色向已完成。复原顶层并对齐。', 'Start with F2L solved and all edges oriented. Solve and align the last layer.'),
];
const three = [
  ...cfop.map(row => ({ ...row, method: 'CFOP' })),
  ...roux.map(row => ({ ...row, method: 'Roux' })),
  ...zz.map(row => ({ ...row, method: 'ZZ' })),
];
const big = [
  drill('centers', '六面中心', 'Centers', '从完整打乱开始，六面中心按正确配色复原就停表。', 'From the full scramble, solve all six centers in the correct color scheme.'),
  drill('edges', '配棱', 'Edge pairing', '六面中心已完成。配好全部 12 组棱，保持中心复原。', 'Start with solved centers. Pair all 12 edges and restore the centers.'),
  drill('last-two-edges', '最后两棱', 'Last two edges', '已配好十组棱。完成最后两组并保持中心复原。', 'Finish the last two edge groups without disturbing the solved centers or other edges.'),
  drill('reduced', '降阶后三阶阶段', 'Reduced 3×3 stage', '中心和棱组已完成。按三阶复原，整颗复原后停表。', 'Centers and edge groups are complete. Finish the reduced cube as a 3×3.'),
];
const parity = [
  drill('oll-parity', '单翻棱 OLL Parity', 'OLL parity', '修正单组翻棱，整颗复原后停表。', 'Fix the flipped edge group and finish the cube.'),
  drill('pll-parity', '两棱互换 PLL Parity', 'PLL parity', '修正两组棱互换，整颗复原后停表。', 'Fix the swapped edge groups and finish the cube.'),
];
const byEvent = new Map<string, readonly PlatformDrill[]>([
  ['pyram', [full, drill('v', 'V 字', 'V shape', '在任意一面完成 V 字，不计小角。', 'Make a V on any face. Tips are ignored.')]],
  ['222', [full, slow, ...two.map(row => ({ ...row, method: row.id === 'layer' || row.id === 'cll' ? 'CLL' : 'EG' }))]],
  ['333', [full, slow, ...three]], ['333oh', [full, slow, ...three]],
  ...['444', '666'].map(id => [id, [full, slow, ...big, ...parity]] as const),
  ...['555', '777'].map(id => [id, [full, slow, ...big]] as const),
]);
const standard = [full];
export function platformDrills(eventId: string): readonly PlatformDrill[] {
  return byEvent.get(eventId) ?? standard;
}
