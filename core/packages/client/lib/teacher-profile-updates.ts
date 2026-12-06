import type { TeacherDirectoryEntry } from './teacher-directory-api';
import { persistItem } from './safe-storage';

export const teacherProfileUpdateKey = (id: string | number) => `teacher-profile.saved.${id}`;

export function notifyTeacherProfileSaved(entry: TeacherDirectoryEntry) {
  if (!entry.updatedAt) return;
  // Other local tabs re-read the public endpoint, including its visibility check.
  persistItem(teacherProfileUpdateKey(entry.id), entry.updatedAt);
}
