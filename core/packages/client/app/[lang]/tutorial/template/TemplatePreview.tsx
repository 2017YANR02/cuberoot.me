'use client';

import EditableTutorial from '../components/course-template/EditableTutorial';
import { templateDocument } from './course-document';

export default function TemplatePreview() {
  return <EditableTutorial course="template" source={templateDocument} defaultChapterIndex={1} />;
}
