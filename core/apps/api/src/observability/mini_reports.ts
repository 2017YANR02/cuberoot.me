import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { MiniReport } from '@cuberoot/shared/product-analytics';

const channels = ['wechat', 'douyin', 'douyinLegacy'] as const;
type Channel = typeof channels[number];
const prefixes = { wechat: 'WECHAT_MINI', douyin: 'DOUYIN_COMPANY_MINI', douyinLegacy: 'DOUYIN_MINI' };
const directory = () => process.env.APP_DOWNLOAD_STORE_DIR || '/root/core-api/data/download-stores';
const path = (id: Channel) => join(directory(), 'mini-' + id + '.json');

export function miniReportDay(now: number) {
  // Both providers publish the prior calendar day in China. Wait until noon for late batches.
  return new Date(now - 28 * 3600000).toISOString().slice(0, 10);
}

async function request(url: string, body?: object, headers?: Record<string,string>) {
  const res = await fetch(url, {
    ...(body ? { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } } : { headers }),
    signal: AbortSignal.timeout(8000), redirect: 'error',
  });
  if (!res.ok) throw new Error('Mini report unavailable');
  return res.json();
}

function count(value: unknown) {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) throw new Error('Invalid count');
  return value;
}

async function query(id: Channel, date: string, appId: string, secret: string): Promise<MiniReport> {
  if (id === 'wechat') {
    // Stable token in non-refresh mode leaves the login and phone-number grant flow alone.
    const token = await request('https://api.weixin.qq.com/cgi-bin/stable_token', {
      grant_type: 'client_credential', appid: appId, secret, force_refresh: false,
    }) as { access_token?: string };
    if (!token.access_token) throw new Error('No access');
    const day = date.replaceAll('-', '');
    const report = async (name: string) => {
      const data = await request('https://api.weixin.qq.com/datacube/getweanalysisappid' + name
        + '?access_token=' + encodeURIComponent(token.access_token!), { begin_date: day, end_date: day }) as { list?: Record<string,unknown>[] };
      const row = data.list?.find(item => item.ref_date === day);
      if (!row) throw new Error('No data');
      return row;
    };
    const [visits, summary] = await Promise.all([report('dailyvisittrend'), report('dailysummarytrend')]);
    return { id, date, total: count(summary.visit_total), added: count(visits.visit_uv_new),
      active: count(visits.visit_uv), opens: count(visits.session_cnt) };
  }
  const auth = await request('https://open.douyin.com/oauth/client_token/', {
    grant_type: 'client_credential', client_key: appId, client_secret: secret,
  }) as { data?: { access_token?: string } };
  if (!auth.data?.access_token) throw new Error('No access');
  // A one-day query may return only the summary. Select the exact day from a multi-day response.
  const start = Date.parse(date + 'T00:00:00+08:00') / 1000;
  const data = await request('https://open.douyin.com/api/platform/v2/data_analysis/query_behavior_data/?start_time='
    + (start - 6 * 86400) + '&end_time=' + (start + 86399), undefined, { 'access-token': auth.data.access_token }) as { err_no: number; data?: { behaviors?: Record<string,unknown>[] } };
  const row = data.data?.behaviors?.find(item => item.time_type === 1 && item.time === date);
  if (data.err_no !== 0 || !row) throw new Error('No data');
  return { id, date, total: count(row.total_user_num), added: count(row.new_user_num),
    active: count(row.active_user_num), opens: count(row.open_time) };
}

async function cached(id: Channel): Promise<MiniReport | null> {
  try {
    const row = JSON.parse(await readFile(path(id), 'utf8'));
    if (row.id !== id || !/^20\d\d-\d\d-\d\d$/.test(row.date) || row.date > miniReportDay(Date.now())) return null;
    return { id, date: row.date, total: count(row.total), added: count(row.added), active: count(row.active), opens: count(row.opens) };
  } catch { return null; }
}

export async function miniReports() {
  const rows = await Promise.all(channels.map(cached));
  return rows.filter((row): row is MiniReport => !!row);
}

export async function syncMiniReports() {
  const date = miniReportDay(Date.now());
  await Promise.all(channels.map(async id => {
    const appId = process.env[prefixes[id] + '_APP_ID']?.trim();
    const secret = process.env[prefixes[id] + '_APP_SECRET']?.trim();
    if (!appId || !secret || (await cached(id))?.date === date) return;
    try {
      const row = await query(id, date, appId, secret);
      await mkdir(directory(), { recursive: true, mode: 0o700 });
      const file = join(directory(), randomUUID() + '.tmp');
      await writeFile(file, JSON.stringify(row), { flag: 'wx', mode: 0o600 });
      await rename(file, path(id));
    } catch {
      // Fetch errors can contain access tokens. Only log the provider and requested day.
      console.warn('[mini-reports] report unavailable', id, date);
    }
  }));
}

export function startMiniReports() {
  if (process.env.NODE_ENV === 'test' || process.env.CUBEROOT_LOCAL_DB === '1') return;
  const run = () => void syncMiniReports().catch(() => console.warn('[mini-reports] sync failed'));
  setTimeout(run, 15000).unref();
  setInterval(run, 3600000).unref();
}
