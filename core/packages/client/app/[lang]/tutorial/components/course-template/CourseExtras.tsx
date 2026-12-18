'use client';

import { Component, createContext, useContext, type ComponentType, type ReactNode } from 'react';
import { tr, useLang } from '@/i18n/tr';
import type { StudioSection } from './studio/studio-model';

type ExtraProps = {
  data: unknown;
  section: Readonly<StudioSection>;
  sceneId?: string;
  step: number;
  language: 'zh' | 'en';
  editing: boolean;
};

// Only the course entry point supplies executable components. An imported
// document can identify a registered renderer, never a module path or HTML.
export type CourseRenderers = Readonly<Record<string, ComponentType<ExtraProps>>>;
export const CourseExtrasContext = createContext<CourseRenderers>({});

class ExtraBoundary extends Component<{ fallback: ReactNode; children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

export default function CourseExtras({ section, sceneId, step, language, editing = false }: Omit<ExtraProps, 'data' | 'language' | 'editing'> & {
  language?: 'zh' | 'en'; editing?: boolean;
}) {
  const renderers = useContext(CourseExtrasContext);
  const locale = useLang();
  const label = editing ? { zh: '自定义内容已保留', en: 'Custom content preserved' }
    : { zh: '自定义内容暂不可用', en: 'Custom content unavailable' };
  return section.customContent?.map(({ id, type, data }) => {
    const Renderer = Object.hasOwn(renderers, type) ? renderers[type] : undefined;
    const fallback = <span role="status">{tr(label, language ?? locale)} ({type})</span>;
    return <ExtraBoundary key={JSON.stringify([section.id, id, type])} fallback={fallback}>
      {Renderer ? <Renderer data={data} section={section} sceneId={sceneId} step={step}
        language={language ?? locale} editing={editing} /> : fallback}
    </ExtraBoundary>;
  });
}
