'use client';

import EditableTutorial from '../components/course-template/EditableTutorial';
import { reductionDocument } from './course-document';

export default function Page() {
  return <EditableTutorial course="4x4-84" source={reductionDocument} />;
}
