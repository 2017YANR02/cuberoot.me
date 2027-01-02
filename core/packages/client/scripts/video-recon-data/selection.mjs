/** Operator-run experiments only. A user's own file in the app has no age restriction. */
import { readFileSync, statSync } from 'node:fs';
import { parse } from 'node:path';
import { pathToFileURL } from 'node:url';

export const firstRecordingYear = 2021;

// recordedYear is verified from the event or recording, never the upload or file timestamp.
export function eligibleView(review, view, file) {
  if (review?.criteria !== 'three-faces-hd-clear' || !view?.id || !view.identity || !file) return false;
  if (!Number.isInteger(view.recordedYear) || view.recordedYear < firstRecordingYear ||
      view.recordedYear > new Date().getFullYear()) return false;
  if (review.singleFace?.includes(view.id) || parse(file).name.endsWith('遮挡') ||
      review.excluded?.some(e => e.id === view.id || e.identity === view.identity)) return false;
  try {
    const stat = statSync(file, { bigint: true });
    return stat.isFile() && view.identity === [stat.dev, stat.ino, stat.size, stat.mtimeNs].join('-');
  } catch {
    return false;
  }
}

export function approvedView(review, id, file) {
  if (!review?.approved?.includes(id) || review.pending?.some(v => v.id === id)) return false;
  const v = review.approvalBySource?.[id];
  return v?.confirmedByUser === true && v.threeFaces === true && v.unobstructed === true &&
    v.sharpHD === true && eligibleView(review, { ...v, id }, file);
}

export function canRecognize(review, entry) {
  if (entry?.mode !== 'given' || !entry.scramble?.trim() || !approvedView(review, entry.id, entry.file)) return false;
  const view = review.approvalBySource[entry.id];
  return Number.isFinite(entry.start) && Number.isFinite(entry.end) && entry.start >= 0 &&
    entry.start < entry.end && view.start === entry.start && view.end === entry.end;
}

// The local review launcher checks the same manifest immediately before starting a reader.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const review = JSON.parse(readFileSync(process.argv[2], 'utf8'));
  process.exitCode = canRecognize(review, JSON.parse(readFileSync(0, 'utf8'))) ? 0 : 1;
}
