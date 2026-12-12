import * as account from '../../../../web-session/account/[...path]/route';
import { localOnly } from '../../../local-only';

export const GET=localOnly(account.GET);
export const PUT=localOnly(account.PUT);
export const PATCH=localOnly(account.PATCH);
export const POST=localOnly(account.POST);
export const DELETE=localOnly(account.DELETE);
