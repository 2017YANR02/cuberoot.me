export const MAX_SESSION_ATTENDEES = 1_000;
// A class may exceed one lesson's capacity. The snapshot still covers the full class.
export const MAX_SESSION_ROSTER = 10_000;

// Older makeups could expand a class beyond the scheduling limit. Bound submitted
// data, not the size of an existing roster, for check-in and completion.
export const ATTENDANCE_BODY_BYTES = 1_048_576;

export const TRAINING_REVIEW_CREATE_OPERATION = 'training.review.create';

export const LESSON_FEEDBACK_CREATE_OPERATION = 'lesson.feedback.create';

export const SELF_TRAINING_EVIDENCE_BACKFILL_MS = 30 * 24 * 60 * 60 * 1_000;
