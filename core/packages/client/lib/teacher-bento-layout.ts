import type { TeacherProfileLayout } from '@cuberoot/shared/platform';

export * from '@cuberoot/shared/platform';

/** Keep content, placement and the toolbar's borderless preference. */
export function applyTeacherPageDefaults(layout: TeacherProfileLayout): TeacherProfileLayout {
  const { pageStyle, ...contentLayout } = layout;
  if (layout.template === 'bento' && (!pageStyle || (pageStyle.surface === 'seamless' && Object.keys(pageStyle).length === 1))) return layout;
  return { ...contentLayout, template: 'bento', ...(pageStyle?.surface === 'seamless' ? { pageStyle: { surface: 'seamless' } } : {}) };
}
