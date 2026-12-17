import { isMeetCode } from '@/lib/video-room-api';

// The shared normalizer trims to four characters. Reject extra digits before
// that step so a mistyped invitation cannot silently open a different room.
export function meetingCode(raw: string | null) {
  const value = raw?.normalize('NFKC').trim() ?? '';
  const parameter = /[?&]room=([^&#\s]*)/i.exec(value)?.[1];
  const digits = (parameter ?? value).replace(/[\s-]/g, '');
  return isMeetCode(digits) ? digits : '';
}
