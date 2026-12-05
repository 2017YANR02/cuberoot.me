'use client';

import { useState } from 'react';
import { ArrowRight } from '@app-foundation/icons/lucide';
import { VisualCube } from '@/components/VisualCube';
import { T, tr } from '@/i18n/tr';
import { PAGE_META } from '@/lib/page-meta';
import InteractiveTutorial, { type CourseChapter, type CoursePosition } from '../../components/InteractiveTutorial';
import { CourseOverview, Playback } from '../CourseSections';
import { ORIENTATION, SCHEME, type Demo } from '../lesson-data';
import '../reduction-course.css';

const overviewTitle = { zh: '章节概览', en: 'Chapter overview' };
const shortTitle = { zh: '短公式', en: 'Short sequence' };
const longTitle = { zh: '长公式', en: 'Long sequence' };
const observationTitle = { zh: '静态观察', en: 'Static observation' };
const caption = { zh: '这里放当前阶段的一句简短说明', en: 'A short placeholder caption for the current stage.' };

const samples = [
  { id: 'short', title: shortTitle, setup: "Rw U F'", note: { zh: '单行说明占位', en: 'One line of placeholder text.' } },
  { id: 'long', title: longTitle, setup: "2R U2 F Rw'", note: {
    zh: '这里预留较长的说明，用于检查文字换行后的图文比例',
    en: 'A longer placeholder checks how wrapping changes the balance between the image and text.',
  } },
  { id: 'observation', title: observationTitle, setup: "U Rw2 F'", note: {
    zh: '一张示意图与简短说明', en: 'One diagram with a short caption.',
  } },
];

const shortDemo: Demo = {
  title: shortTitle,
  intro: { zh: '这里放一行小节说明', en: 'A one-line introduction to the sample section.' },
  setup: samples[0].setup,
  phases: [
    { title: { zh: '阶段一', en: 'First stage' }, moves: "Rw U", note: caption },
    { title: { zh: '阶段二', en: 'Second stage' }, moves: "Rw'", note: caption },
  ],
};

const longDemo: Demo = {
  title: longTitle,
  intro: {
    zh: '这里放一段较长的小节说明。窄屏时可以看到标题、正文和公式各自如何换行。',
    en: 'This deliberately longer introduction lets you see how the heading, reading area, and sequence wrap independently on smaller screens.',
  },
  setup: samples[1].setup,
  phases: [
    { title: { zh: '阶段一的标题占位', en: 'Placeholder heading for the first stage' }, moves: "2R U2 F' Rw U' 2R2 U F2 Rw' U2 R F'", note: {
      zh: '这里是两句占位说明。第二句用来检查说明变长以后，公式和图示之间的间距。',
      en: 'The first placeholder sentence sits below the sequence. This second sentence checks how the reading area handles an explanation that wraps over several lines.',
    } },
    { title: { zh: '阶段二', en: 'Second stage' }, moves: "Rw U2 Rw' U 2R F' U2", note: caption },
    { title: { zh: '阶段三', en: 'Third stage' }, moves: "F2 U' Rw2 B2 U2 2R'", note: caption },
  ],
  result: { zh: '末尾说明占位', en: 'Placeholder for the final note.' },
};

const chapters: readonly CourseChapter[] = [
  { id: 'overview', title: overviewTitle, sections: [{
    id: 'overview', title: overviewTitle,
    index: select => <CourseOverview
      heading={{ zh: '章节标题占位', en: 'Sample chapter heading' }}
      introduction={{
        zh: '这里放一两句概览文字。下方三张图示使用相同尺寸，可以检查不同长度说明的排列。',
        en: 'A short introduction sits above three equally sized diagrams. Each entry shows a different length of supporting text.',
      }}
      items={samples} select={id => select('demo', id)}
      actions={<button type="button" className="four-reduction-button btn-primary" onClick={() => select('demo', 'short')}>
        <T zh="查看演示样例" en="Open the demonstration sample" /><ArrowRight size={16} aria-hidden="true" />
      </button>} />,
  }] },
  { id: 'demo', title: { zh: '动作演示', en: 'Move demonstration' }, sections: [
    { id: 'short', title: shortTitle, stage: () => <Playback key="short" demo={shortDemo} /> },
    { id: 'long', title: longTitle, stage: () => <Playback key="long" demo={longDemo} /> },
    { id: 'observation', title: observationTitle, stage: () =>
      <section className="course-stage four-reduction-observation-stage" data-course-stage data-tutorial-layout="A">
        <figure className="four-reduction-observation">
          <VisualCube puzzleSize={4} view="iso" scheme={SCHEME} size={440} setup={samples[2].setup} local
            alt={tr({ zh: '四阶魔方示意图', en: 'Sample 4×4 cube diagram' })} />
          <figcaption className="course-copy">
            <h2><T {...observationTitle} /></h2>
            <p><T zh="这里放一条观察提示" en="One short observation prompt goes here." /></p>
          </figcaption>
        </figure>
      </section> },
  ] },
];

export default function TemplatePreview() {
  const [location, setLocation] = useState<CoursePosition>({ chapterIndex: 1, sectionId: 'short' });

  return <InteractiveTutorial title={PAGE_META['tutorial/4x4-beginner/template'].title} puzzle="4x4"
    orientation={ORIENTATION} chapters={chapters} location={location} onNavigate={setLocation}
    catalogHref="/tutorial?puzzle=4x4" practiceEnabled={false} compactLandscapeHeader />;
}
