'use client';

import EditableTutorial from '../components/course-template/EditableTutorial';
import { crossDocument } from './course-document';

export default function Page() {
  return <EditableTutorial course="3x3-cross" source={crossDocument} />;
}
