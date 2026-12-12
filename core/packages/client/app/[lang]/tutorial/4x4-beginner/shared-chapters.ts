import { firstWhiteBar, firstYellowBar, fixCenterOrder, fullCubeFocus, oll, pll, secondWhiteBar, secondYellowBar, white, yellow } from './lesson-data';
import { bilingual as t, sectionFromDemo, type CubeSnapshot, type StudioChapter } from '../components/course-template/studio/studio-model';

export const centers = t('白黄中心', 'White and yellow centers');
export const parity = t('四阶特殊情况', '4×4 parity');
export const intro = t('引言', 'Introduction');
export const whiteYellow = { centers: ['w', 'y'] };
const secondWhite = sectionFromDemo(white[1].id, secondWhiteBar);
const exampleStart = secondWhite.scenes.findIndex(scene => scene.inspection);
const sceneNames = [t('观察底面', 'Observe the bottom'), t('错误示范', 'Wrong turn'), t('保护白条', 'Protect the white bar'), t('合成第二条', 'Join the second bar')];
secondWhite.scenes = secondWhite.scenes.map((scene, index) => ({ ...scene, name: sceneNames[index - exampleStart] }));

export const overview = (title: ReturnType<typeof t>, note: ReturnType<typeof t>, before: CubeSnapshot, after: CubeSnapshot) =>
  sectionFromDemo('overview', { ...before, title, intro: note, phases: [] }, { kind: 'comparison', after });

export const oppositeCenters: StudioChapter = { id: 'centers', title: centers, sections: [
  overview(centers, t('各拼两条白条和黄条，分别合成白色中心和它对面的黄色中心。', 'Make two bars of each color, then join them to build the white and yellow centers on opposite faces.'), { setup: firstWhiteBar.setup, focus: whiteYellow }, { setup: 'x2', focus: whiteYellow }),
  sectionFromDemo(white[0].id, firstWhiteBar), secondWhite,
  sectionFromDemo(white[2].id, white[2].demo), sectionFromDemo('yellow-bar', firstYellowBar),
  sectionFromDemo(yellow[0].id, secondYellowBar), sectionFromDemo(yellow[1].id, yellow[1].demo),
] };

export const parityChapter: StudioChapter = { id: 'finish', title: parity, sections: [
  overview(parity, t('中心和棱都配好后，四阶已降阶成三阶。把每组中心和每对翼棱各当成一块，按你熟悉的三阶方法复原。',
    'With the centers built and the edges paired, the 4×4 is reduced to a 3×3. Treat each center and each edge pair as one piece and solve as usual.'),
    { setup: oll[0].demo.setup, focus: fullCubeFocus }, { setup: '', focus: fullCubeFocus }),
  sectionFromDemo('fix-centers', fixCenterOrder),
  ...[...oll, ...pll].map(({ id, demo }) => sectionFromDemo(id, demo, { captionMode: 'steps' })),
] };
