import * as session from '../../web-session/route';
import { localOnly } from '../local-only';

export const GET=localOnly(session.GET);
export const POST=localOnly(session.POST);
export const PATCH=localOnly(session.PATCH);
export const DELETE=localOnly(session.DELETE);
