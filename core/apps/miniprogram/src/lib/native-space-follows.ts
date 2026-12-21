import { getStoredSession, requestJson } from './auth';
import { tr } from './i18n';

declare const __MINI_PROGRAM_TARGET__: 'wechat' | 'douyin';

type Competition = { id: string; title: string; detail: string };
export const emptySpaceFollows = {
  followed: [] as Competition[], available: [] as Competition[], busy: false, error: '',
};
interface SpacePage {
  data: { accountSection: string; loginRequired: boolean; showFullSpace: boolean; spaceFollows: typeof emptySpaceFollows };
  setData(value: { spaceFollows: typeof emptySpaceFollows }): void;
}
const visits = new WeakMap<object, { token: string }>();
const writes = new Map<string, Promise<unknown>>();

export function clearSpaceFollows(page: SpacePage) {
  visits.delete(page);
  page.setData({ spaceFollows: emptySpaceFollows });
}

export async function refreshSpaceFollows(page: SpacePage) {
  if (page.data.accountSection !== 'space' || page.data.loginRequired || page.data.showFullSpace) return;
  const session = getStoredSession();
  if (!session) { clearSpaceFollows(page); return; }
  const visit = { token: session.token };
  visits.set(page, visit);
  const current = () => visits.get(page) === visit && getStoredSession()?.token === visit.token;
  page.setData({ spaceFollows: { ...emptySpaceFollows, busy: true } });
  try {
    await writes.get(visit.token)?.catch(() => undefined);
    if (!current()) return;
    const [follows, announcements] = await Promise.all([
      requestJson<{ compIds: string[] }>('/comp/follows', { token: visit.token }),
      // WeChat opens the full space. Keep the competition localizer and its
      // Unicode RegExp initialization out of the account page's startup path.
      typeof __MINI_PROGRAM_TARGET__ !== 'undefined' && __MINI_PROGRAM_TARGET__ === 'wechat'
        ? null
        : import('./announced-competitions').then(mod => mod.fetchAnnouncedCompetitions()).catch(() => null),
    ]);
    if (!current()) return;
    const catalog = new Map((announcements ?? []).map(row => [row.id, row]));
    const ids = new Set(follows.compIds);
    page.setData({ spaceFollows: {
      followed: follows.compIds.map(id => catalog.get(id) ?? { id, title: id, detail: '' }),
      available: (announcements ?? []).filter(row => !ids.has(row.id)),
      busy: false, error: announcements ? '' : tr({ zh: '近期公示比赛加载失败', en: 'Recent announcements could not be loaded' }),
    } });
  } catch {
    if (current()) page.setData({ spaceFollows: { ...emptySpaceFollows, error: tr({ zh: '关注列表加载失败', en: 'Could not load followed competitions' }) } });
  }
}

export async function changeSpaceFollow(page: SpacePage, id: string, follow: boolean) {
  const visit = visits.get(page);
  const state = page.data.spaceFollows;
  if (!visit || state.busy || visit.token !== getStoredSession()?.token
    || !(follow ? state.available : state.followed).some(row => row.id === id)) return;
  page.setData({ spaceFollows: { ...state, busy: true, error: '' } });
  const write = requestJson('/comp/follows/' + encodeURIComponent(id), { token: visit.token, method: follow ? 'PUT' : 'DELETE' });
  writes.set(visit.token, write);
  try {
    await write;
  } catch {
    if (visits.get(page) === visit && getStoredSession()?.token === visit.token) {
      page.setData({ spaceFollows: { ...state, busy: false, error: tr({ zh: '关注状态更新失败，请刷新后重试', en: 'Could not update follow status. Refresh and try again.' }) } });
    }
    return;
  } finally {
    if (writes.get(visit.token) === write) writes.delete(visit.token);
  }
  if (visits.get(page) === visit) await refreshSpaceFollows(page);
}
