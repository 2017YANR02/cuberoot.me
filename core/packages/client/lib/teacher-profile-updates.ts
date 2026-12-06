import type { TeacherDirectoryEntry } from './teacher-directory-api';

export const teacherProfileUpdateKey = (id: string | number) => `teacher-profile.saved.${id}`;

export function notifyTeacherProfileSaved(entry: TeacherDirectoryEntry) {
  if (!entry.updatedAt) return;
  // Other local tabs re-read the public endpoint, including its visibility check.
  try { localStorage.setItem(teacherProfileUpdateKey(entry.id), entry.updatedAt); } catch { /* storage unavailable */ }
}
