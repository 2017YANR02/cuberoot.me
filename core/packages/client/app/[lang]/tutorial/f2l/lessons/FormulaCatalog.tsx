'use client';

import { useContext, useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { parseAsString, parseAsStringEnum, useQueryStates } from 'nuqs';
import { ArrowLeft, ChevronRight } from '@app-foundation/icons/lucide';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { bindTransientScrollbar } from '../../components/transient-scrollbar';
import { VisualCube } from '@/components/VisualCube';
import { tr, T } from '@/i18n/tr';
import { CUBE_COLOR_NAMES } from '@/lib/cube-colors';
import { orientedFaceColors } from '@/lib/cube-orientation';
import StudyActions, { StudyNavigation } from '../components/StudyActions';
import AlgCard from '../components/AlgCard';
import { F2L_CLASSIFICATION_SECTIONS } from '../data/classification';
import type { LocalizedText } from '../data/chapters';
import type { f2lCatalogDiagrams, f2lTeachingPaths } from '../lib/curriculum';
import type { FreePracticeCase } from '../lib/free-practice';
import FreePracticeLesson from './FreePracticeLesson';

const modes = ['all', 'categories', 'cube'] as const;
const compactLandscapeQuery = '(orientation: landscape) and (max-height: 500px)';

function subscribeToCompactLandscape(onChange: () => void) {
  const media = window.matchMedia(compactLandscapeQuery);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

type Mode = typeof modes[number];
const modeCopy = {
  all: { title: { zh: '查看全部', en: 'View all' }, description: { zh: '对照全部公式的状态图', en: 'Compare the diagrams for every algorithm' } },
  categories: { title: { zh: '按分类找', en: 'Browse by category' }, description: { zh: '先选类型，再看公式', en: 'Choose a category to see its algorithms' } },
  cube: { title: { zh: '在魔方上点选', en: 'Select on the cube' }, description: { zh: '摆出手上魔方的棱角', en: 'Match the corner and edge on your cube' } },
} satisfies Record<Mode, { title: LocalizedText; description: LocalizedText }>;

export default function FormulaCatalog({ diagrams, lessons, orientation, pauseBetween, openFormula, openPlacement, picked }: {
  diagrams: ReturnType<typeof f2lCatalogDiagrams>;
  lessons: ReturnType<typeof f2lTeachingPaths>;
  orientation: string;
  pauseBetween: boolean;
  openFormula: (name: string) => void;
  openPlacement: (exercise: FreePracticeCase) => void;
  picked?: FreePracticeCase;
}) {
  const [{ catalog, algGroup, algCase }, setCatalogSelection] = useQueryStates({
    catalog: parseAsStringEnum([...modes]),
    algGroup: parseAsString,
    algCase: parseAsString,
  });
  const group = F2L_CLASSIFICATION_SECTIONS.find(item => item.id === algGroup);
  const { mobileMenuTarget } = useContext(StudyNavigation);
  const compactLandscape = useSyncExternalStore(
    subscribeToCompactLandscape,
    () => window.matchMedia(compactLandscapeQuery).matches,
    () => false,
  );
  // Keep pre-catalog links to a category or formula readable.
  const mode = catalog ?? (group ? 'categories' : lessons.some(item => item.name === algCase) ? 'all' : null);
  const formulae = F2L_CLASSIFICATION_SECTIONS.flatMap(section =>
    section.cases.flatMap(name => lessons.find(item => item.name === name) ?? []));
  const catalogRoot = useRef<HTMLElement>(null);
  const contentStart = useRef<HTMLHeadingElement>(null);
  const moveFocus = useRef(false);
  const showsFormulaList = mode === 'all' || mode === 'categories';
  useLayoutEffect(() => {
    const scroll = catalogRoot.current?.closest<HTMLElement>('.f2l-lesson-scroll');
    if (!scroll || !showsFormulaList || compactLandscape) return;
    const desktop = window.matchMedia('(min-width: 761px) and (hover: hover) and (pointer: fine)');
    let unbind: (() => void) | undefined;
    const update = () => {
      unbind?.();
      scroll.classList.toggle('tutorial-auto-scrollbar', desktop.matches);
      unbind = desktop.matches ? bindTransientScrollbar(scroll) : undefined;
    };
    update();
    desktop.addEventListener('change', update);
    return () => {
      desktop.removeEventListener('change', update);
      unbind?.();
      scroll.classList.remove('tutorial-auto-scrollbar');
    };
  }, [showsFormulaList, compactLandscape]);
  useLayoutEffect(() => {
    const scroll = catalogRoot.current?.closest('.f2l-lesson-scroll');
    scroll?.scrollTo({ top: 0 });
    if (!moveFocus.current) return;
    moveFocus.current = false;
    const heading = contentStart.current;
    heading?.focus({ preventScroll: true });
    if (heading && (heading.getBoundingClientRect().bottom < 0 || heading.getBoundingClientRect().top >= window.innerHeight)) {
      heading.scrollIntoView({ block: 'start' });
    }
  }, [mode, group?.id]);

  const selectCatalog = (next: Mode, groupId: string | null, navigate: boolean) => {
    const selection = { catalog: next, algGroup: groupId, algCase: null };
    if (navigate) {
      void setCatalogSelection({ catalog: selection.catalog, algGroup: selection.algGroup, algCase: selection.algCase }, { history: 'push' });
    } else {
      void setCatalogSelection(selection);
    }
  };
  const selectMode = (next: Mode) => {
    if (next === mode && (mode !== 'categories' || !group)) return;
    moveFocus.current = !mode;
    selectCatalog(next, null, !mode);
  };
  const selectGroup = (id: string | null) => {
    moveFocus.current = true;
    selectCatalog('categories', id, !!id);
  };
  const bottom = CUBE_COLOR_NAMES[orientedFaceColors(orientation).D];
  const groupTitle = (title: LocalizedText) => tr({
    zh: title.zh.replace('{bottom}', bottom.zh), en: title.en.replace('{bottom}', bottom.en),
  });
  const diagram = (name: string, size: number, lazy = false) => {
    const source = diagrams.find(item => item.name === name);
    return source && <VisualCube local loading={lazy ? 'lazy' : undefined} view="iso" size={size} faceletColors={source.facelets} alt="" />;
  };
  const visible = mode === 'categories' && group ? formulae.filter(item => group.cases.includes(item.name)) : formulae;
  const categoriesTitle = tr({ zh: '公式分类', en: 'Algorithm categories' });
  const title = mode === 'categories' ? (group ? groupTitle(group.title) : categoriesTitle)
    : tr({ zh: '全部公式', en: 'All algorithms' });
  const toolbar = mode && <div className="f2l-catalog-toolbar">
    <LiquidGlassChips<Mode> items={modes.map(value => ({ value, label: tr(modeCopy[value].title) }))}
      value={mode} onChange={selectMode} controls="f2l-catalog-results" ariaLabel={tr({ zh: '查找公式的方式', en: 'Ways to find an algorithm' })} />
  </div>;

  return <>
    <section ref={catalogRoot} className="f2l-formula-catalog" data-tutorial-layout="E">
      {mode === null ? <div className="f2l-catalog-home">
        <h2 ref={contentStart} tabIndex={-1}><T zh="怎么找公式？" en="How do you want to find an algorithm?" /></h2>
        <div className="f2l-catalog-entries">
          {modes.map((item, index) => <button type="button" key={item} className="f2l-catalog-entry" data-mode={item}
            data-site-surface="panel" onClick={() => selectMode(item)}>
            <span className="f2l-catalog-entry-art" aria-hidden="true">
              {(index === 0 ? ['E+', 'E-', 'W+', 'W-'] : index === 1 ? ['J+', 'R+', 'M+'] : ['G+'])
                .map(name => <span key={name}>{diagram(name, index === 2 ? 176 : index === 1 ? 110 : 78)}</span>)}
            </span>
            <span className="f2l-catalog-entry-label">
              <strong>{tr(modeCopy[item].title)}</strong>
              <span>{tr(modeCopy[item].description)}</span>
            </span>
            <ChevronRight className="f2l-catalog-next-icon" size={22} aria-hidden="true" />
          </button>)}
        </div>
      </div> : <>
        {compactLandscape && mobileMenuTarget ? createPortal(toolbar, mobileMenuTarget) : toolbar}
        <div id="f2l-catalog-results" className="f2l-catalog-results">
          {mode === 'cube' ? <FreePracticeLesson orientation={orientation} pauseBetween={pauseBetween} headingRef={contentStart}
            initialPlacement={picked?.placement} onDemonstrate={openPlacement} /> : <>
            {mode === 'categories' && group ? <nav className="f2l-catalog-results-heading f2l-catalog-breadcrumb" aria-label={categoriesTitle}>
              <button type="button" className="f2l-catalog-breadcrumb-back" onClick={() => selectGroup(null)}>
                <ArrowLeft size={16} aria-hidden="true" /><T zh="返回全部分类" en="Back to all categories" />
              </button>
              <span aria-hidden="true">/</span>
              <h2 ref={contentStart} tabIndex={-1} aria-current="page">{title}</h2>
            </nav> : <h2 ref={contentStart} tabIndex={-1} className="f2l-catalog-results-heading">{title}</h2>}
            {mode === 'categories' && !group ? <ul className="f2l-catalog-grid f2l-catalog-category-grid">
              {F2L_CLASSIFICATION_SECTIONS.map(section => <li key={section.id} data-site-surface="panel">
                <button type="button" className="f2l-catalog-category" onClick={() => selectGroup(section.id)}>
                  <span className="f2l-catalog-category-art" aria-hidden="true">
                    {section.cases.slice(0, 2).map(name => <span key={name}>{diagram(name, 100, true)}</span>)}
                  </span>
                  <span>{groupTitle(section.title)}</span>
                  <ChevronRight size={17} aria-hidden="true" />
                </button>
              </li>)}
            </ul> : <ul className="f2l-catalog-grid f2l-alg-card-grid" aria-label={title}>
              {visible.map(item => <AlgCard key={item.name} name={item.name} alg={item.alg}
                diagram={diagram(item.name, 116, true)} onOpen={() => openFormula(item.name)} />)}
            </ul>}
          </>}
        </div>
      </>}
    </section>
    <StudyActions />
  </>;
}
