'use client';

import EditableTutorial from '../components/course-template/EditableTutorial';
import { fourDocument } from './course-document';

export default function Page() {
  return <EditableTutorial course="4x4-beginner" source={fourDocument} />;
}
