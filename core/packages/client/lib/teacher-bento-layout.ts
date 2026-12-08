import { fitGridContent, profileGrid, teacherProfileBlockId, teacherWidgetSource, tileShape,
  type BentoContentHeights, type GridColumns, type TeacherProfileBlock, type TeacherProfileLayout } from '@cuberoot/shared/platform';

export * from '@cuberoot/shared/platform';

export function isCourseFeed(block: TeacherProfileBlock) {
  if (block.kind === 'courses') return true;
  const source = block.kind === 'embed' ? teacherWidgetSource(block.source ?? '') : null;
  return source?.type === 'cuberoot' && (source.resource === 'courses' || source.resource === 'course');
}

export function fitTeacherGrid(blocks: TeacherProfileBlock[], columns: GridColumns, heights: BentoContentHeights) {
  const courseFeeds = new Set(blocks.filter(isCourseFeed).map(teacherProfileBlockId));
  const items = profileGrid(blocks, columns);
  const fittedHeights = new Map(heights);
  for (const item of items) {
    if (tileShape(item) === 'compact') fittedHeights.delete(item.id);
  }
  return fitGridContent(items, columns, fittedHeights, courseFeeds);
}

/** Keep content, placement and the toolbar's borderless preference. */
export function applyTeacherPageDefaults(layout: TeacherProfileLayout): TeacherProfileLayout {
  const { pageStyle, ...contentLayout } = layout;
  if (layout.template === 'bento' && (!pageStyle || (pageStyle.surface === 'seamless' && Object.keys(pageStyle).length === 1))) return layout;
  return { ...contentLayout, template: 'bento', ...(pageStyle?.surface === 'seamless' ? { pageStyle: { surface: 'seamless' } } : {}) };
}
