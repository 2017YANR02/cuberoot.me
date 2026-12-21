import { fromWcaSpelling } from '@cuberoot/shared/timer/types';
import { eventDefaultFormat } from '@cuberoot/shared/timer/stats';
import type { AssessmentStage } from '@cuberoot/shared/timer/stage-assessment';

// Editorial drills adapted from CubeSkills' Beginner's Method, Intermediate
// Cross and F2L, Lookahead Progression Framework and Advanced F2L.
type Copy = { zh: string; en: string };
type Entry = { title: Copy; description: Copy; href: string };
type CourseRecommendation = Entry & { category: 'speed' | 'beginner'; query: string };
type LearningStage = { id: AssessmentStage; name: Copy; description: Copy; minutes: string; course: CourseRecommendation; practice: readonly Entry[] };

function exercise(zh: string, en: string, instruction: string, english: string, href: string): Entry {
  return { title: { zh, en }, description: { zh: instruction, en: english }, href };
}

function courseRecommendation(seconds?: number): CourseRecommendation {
  const category = seconds ? 'speed' : 'beginner';
  const query = seconds ? String(seconds) : '';
  return {
    category, query,
    title: { zh: seconds ? `${seconds} 秒阶段课程` : '入门课程', en: seconds ? `Courses for the ${seconds}s stage` : 'Beginner courses' },
    description: { zh: '查看课程列表中符合本阶段的内容。', en: 'Browse the catalog filtered for this stage.' },
    href: `/platform/courses?category=${category}${query ? `&q=${query}` : ''}`,
  };
}

export const learningStages: readonly LearningStage[] = [
  { id: 'first-solve', name: { zh: '入门复原', en: 'First solve' }, description: { zh: '学会层先法，独立复原三阶。', en: 'Learn layer-by-layer solving.' }, minutes: '15–20',
    course: courseRecommendation(), practice: [
      exercise('跟练层先法', 'Solve layer by layer', '跟着教程做一次，再遮住提示重做最容易忘记的一步。', 'Follow a solve, then repeat the trickiest step without the guide.', '/platform/courses?puzzle=333&category=beginner'),
    ] },
  { id: 'sub60', name: { zh: '稳定 60 秒', en: 'Consistent 60s' }, description: { zh: '熟练复原流程，减少停顿。', en: 'Build fluency and reduce pauses.' }, minutes: '15–20',
    course: courseRecommendation(60), practice: [
      exercise('底面十字', 'Build the cross on the bottom', '在底面做好十字，检查四条棱的侧色是否对齐中心。', 'Build a bottom cross and check all four side colours against their centres.', '/timer?content=cross'),
      exercise('角棱配对', 'Pair a corner and an edge', '跟着教程配出一组角棱，观察它们怎样一起进入槽位。', 'Follow one pair through setup and insertion.', '/platform/courses?puzzle=333&q=F2L'),
    ] },
  { id: 'sub30', name: { zh: '稳定 30 秒', en: 'Consistent 30s' }, description: { zh: '学习十字与 F2L 的高效衔接。', en: 'Connect the cross to the first pair.' }, minutes: '20–30',
    course: courseRecommendation(30), practice: [
      exercise('F2L 慢拧', 'Slow F2L solves', '放慢当前一组的插入，在最后几步寻找下一组角棱。', 'Slow down the insertion and look for the next pair during its final moves.', '/timer?content=f2l'),
    ] },
  { id: 'sub20', name: { zh: '稳定 20 秒', en: 'Consistent 20s' }, description: { zh: '系统练习 CFOP 与识别。', en: 'Practise CFOP and recognition.' }, minutes: '20–30',
    course: courseRecommendation(20), practice: [
      exercise('整次连续转动', 'Continuous turning', '用能看清下一组的速度完成前两层，记下第一次停顿的位置。', 'Solve F2L at a pace that lets you track the next pair. Note the first pause.', '/timer'),
      exercise('顶层朝向识别', 'Recognise last-layer orientation', '先辨认顶面和侧面的色块，再执行对应的 OLL。', 'Read the top and side stickers before executing the OLL.', '/timer?content=oll'),
    ] },
  { id: 'sub15', name: { zh: '稳定 15 秒', en: 'Consistent 15s' }, description: { zh: '优化预判、指法与节奏。', en: 'Refine lookahead, finger tricks and rhythm.' }, minutes: '25–30',
    course: courseRecommendation(15), practice: [
      exercise('顶层排列识别', 'Recognise the permutation', '观察相邻两侧的色块，决定起手方向，再连贯执行 PLL。', 'Read two adjacent sides, choose an angle and execute the PLL smoothly.', '/timer?content=pll'),
    ] },
  { id: 'sub10', name: { zh: '稳定 10 秒', en: 'Consistent 10s' }, description: { zh: '专项分析复盘与失分环节。', en: 'Analyse solves and target weaknesses.' }, minutes: '30–40',
    course: courseRecommendation(10), practice: [
      exercise('预判十字与首组', 'Plan cross and first pair', '在一条复盘的打乱上预判十字和首组，再对照原解法的衔接。', 'Plan the cross and first pair on a reconstructed scramble, then compare transitions.', '/recon'),
    ] },
];

export function learningStage(id: AssessmentStage) {
  return learningStages.find(stage => stage.id === id)!;
}

// These are practice prompts, never the teacher's graded lesson assignments.
export function eventPractice(eventId: string) {
  const event = fromWcaSpelling(eventId);
  const timer = `/timer?event=${encodeURIComponent(event)}`;
  const format = eventDefaultFormat(event);
  const drills = practiceDrills(eventId, timer);
  const warmup = exercise('慢拧热身', 'Warm up slowly', '先慢速复原一遍，找出最容易停顿的地方。', 'Solve once slowly and notice where you pause.', timer);
  return { timer, format, drills, warmup };
}

function practiceDrills(eventId: string, timer: string): Entry[] {
  switch (eventId) {
    case '222':
      return [exercise('预判第一面', 'Plan the first face', '观察时确定第一面的完整转法，开始后尽量一气呵成。', 'Plan the entire first face during inspection, then solve it without pausing.', timer)];
    case '333oh':
      return [exercise('单手指法', 'One-handed turns', '慢转一遍，找出需要换手的位置，再用同一只手完成整次复原。', 'Find regrips at a slow pace, then use the same hand for a full solve.', timer)];
    case '444': case '555': case '666': case '777':
      return [
        exercise('中心块衔接', 'Connect the centers', '每完成一条中心条，提前观察下一条所需的色块。', 'As you finish each center bar, locate the pieces for the next one.', timer),
        exercise('棱块配对', 'Pair the edges', '配对当前棱组时，目光提前移到下一组。', 'Look for the next edge while pairing the current one.', timer),
      ];
    case '333bf': case '444bf': case '555bf':
      return [exercise('记忆与执行', 'Memo and execution', '完成一次盲拧，再核对最先出错的编码或执行步骤。', 'Do a blindfolded solve, then check the first memo or execution error.', timer)];
    case 'pyram':
      return [exercise('观察底层', 'Plan the first layer', '观察时选定底色，预判底层棱块的处理顺序。', 'Choose a base color and plan the order of the first-layer edges.', timer)];
    case 'minx':
      return [exercise('换面衔接', 'Face transitions', '完成当前一面之前，先找到下一面的第一组角棱。', 'Locate the first pair on the next face before finishing the current face.', timer)];
    case 'skewb':
      return [exercise('第一面与中心', 'First face and centers', '完成第一面时观察中心块位置，减少下一步的停顿。', 'Track the centers while finishing the first face to reduce pauses.', timer)];
    case 'clock':
      return [exercise('读盘与拨针', 'Read the dials', '拨针时提前看下一个表盘，保持两面的操作节奏。', 'Read the next dial as you turn and maintain a steady pace across both sides.', timer)];
    case 'sq1':
      return [exercise('复形识别', 'Recognize cube shape', '观察上下层的角块分布，先计划复形的前几步。', 'Read the corner groups on both layers and plan the first moves toward cube shape.', timer)];
    default: return [];
  }
}
