'use client';

import EditableTutorial from '../components/course-template/EditableTutorial';
import { ftoDocument } from './course-document';

export default function Page() {
  return <EditableTutorial course="fto-beginner" source={ftoDocument} />;
}
