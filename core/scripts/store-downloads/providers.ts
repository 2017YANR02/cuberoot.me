import { sign } from 'node:crypto';
import { appleInstance, app, packageName, playMonth, ReportError } from './reports.ts';
import { storeDate, type StoreDays, type StoreState } from '../../packages/shared/src/store-sync.ts';

function setting(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new ReportError('credentials');
  return value;
}

function jwt(header: Record<string, string>, claims: Record<string, string>, key: string) {
  const encode = (obj: object) => Buffer.from(JSON.stringify(obj)).toString('base64url');
  const iat = Math.floor(Date.now() / 1000);
  const body = encode({ ...header, typ: 'JWT' }) + '.' + encode({ ...claims, iat, exp: iat + 900 });
  try {
    const signature = sign('sha256', Buffer.from(body), { key, dsaEncoding: 'ieee-p1363' });
    return body + '.' + signature.toString('base64url');
  } catch { throw new ReportError('credentials'); }
}

async function request(url: string, init: RequestInit, optional = false) {
  const response = await fetch(url, { ...init, redirect: 'error', signal: AbortSignal.timeout(45000) });
  if (optional && response.status === 404) return null;
  if ([400, 401, 403].includes(response.status)) throw new ReportError('permission');
  if (!response.ok) throw new ReportError('unavailable');
  return response;
}

async function googleToken() {
  let account;
  try { account = JSON.parse(setting('PLAY_REPORTS_SERVICE_ACCOUNT_JSON')); }
  catch { throw new ReportError('credentials'); }
  if (!account?.client_email || !account.private_key) throw new ReportError('credentials');
  const aud = 'https://oauth2.googleapis.com/token';
  const assertion = jwt({ alg: 'RS256' }, {
    iss: account.client_email, scope: 'https://www.googleapis.com/auth/devstorage.read_only', aud,
  }, account.private_key);
  const response = await request(aud, { method: 'POST', body: new URLSearchParams({
    grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion,
  }) });
  const { access_token } = await response!.json() as { access_token: string };
  if (!access_token) throw new ReportError('permission');
  return access_token;
}

// Re-read the overview files, including closed months, to pick up retrospective revisions.
export async function play(previous?: StoreState) {
  const token = await googleToken();
  const days: StoreDays = {};
  const now = new Date().toISOString().slice(0,7);
  // The newest month may not exist yet.
  const cursor = new Date('2026-10-01T00:00:00Z');
  while (cursor.toISOString().slice(0,7) <= now) {
    const month = cursor.toISOString().slice(0,7);
    cursor.setUTCMonth(cursor.getUTCMonth() + 1);
    const object = 'stats/installs/installs_' + packageName + '_' + month.replace('-', '') + '_overview.csv';
    const url = 'https://storage.googleapis.com/storage/v1/b/pubsite_prod_6323828446405834634/o/';
    const response = await request(url + encodeURIComponent(object) + '?alt=media',
      { headers: { Authorization: 'Bearer ' + token } }, month === now);
    if (response) Object.assign(days, playMonth(Buffer.from(await response.arrayBuffer()), month));
  }
  if (!Object.keys(days).length || Object.keys(previous?.days ?? {}).some(date => !days[date])) {
    throw new ReportError('waiting');
  }
  return { days };
}

const origin = 'https://api.appstoreconnect.apple.com';
type Resource = { id: string; attributes: {
  accessType: string; stoppedDueToInactivity: boolean; name: string; processingDate: string; url: string;
} };
type Page = { data: Resource[]; links?: { next?: string } };

async function list(path: string, token: string) {
  const items: Resource[] = [];
  const seen = new Set<string>();
  let url: string | undefined = origin + '/v1/' + path;
  while (url) {
    if (new URL(url).origin !== origin || seen.has(url)) throw new ReportError('invalid');
    seen.add(url);
    const response = await request(url, { headers: { Authorization: 'Bearer ' + token } });
    const page = await response!.json() as Page;
    items.push(...page.data);
    url = page.links?.next;
  }
  return items;
}

async function instances(requestId: string, token: string) {
  const reports = await list('analyticsReportRequests/' + requestId + '/reports', token);
  const report = reports.find(r => /^App (Store )?Downloads( Standard)?$/i.test(r.attributes.name));
  if (!report) throw new ReportError('waiting');
  const rows = await list('analyticsReports/' + report.id + '/instances?filter[granularity]=DAILY', token);
  if (!rows.length) throw new ReportError('waiting');
  if (rows.some(row => !storeDate(row.attributes.processingDate))) throw new ReportError('invalid');
  return rows.sort((a,b) => a.attributes.processingDate.localeCompare(b.attributes.processingDate));
}

export async function apple(previous?: StoreState) {
  const token = jwt({ alg: 'ES256', kid: setting('ASC_REPORTS_KEY_ID') }, {
    iss: setting('ASC_REPORTS_ISSUER_ID'), aud: 'appstoreconnect-v1',
  }, setting('ASC_REPORTS_PRIVATE_KEY').replaceAll('\\n', '\n'));
  const requests = await list('apps/' + app + '/analyticsReportRequests', token);
  const ongoing = requests.find(r => r.attributes.accessType === 'ONGOING' && !r.attributes.stoppedDueToInactivity);
  if (!ongoing) throw new ReportError('requests');
  const daily = await instances(ongoing.id, token);
  const latest = daily.at(-1)!.attributes.processingDate;
  const last = previous?.processedThrough;
  if (last && latest < last) throw new ReportError('waiting');
  // Recover from a lengthy interruption with a fresh historical export. A rolling window alone
  // cannot establish lifetime totals. Replay the boundary instance in case it was republished.
  const reset = !last || Date.parse(latest) - Date.parse(last) > 30 * 86400000
    || Date.parse(daily[0].attributes.processingDate) - Date.parse(last) > 86400000;
  const days: StoreDays = reset ? {} : { ...previous!.days };
  const queue: Resource[] = [];
  if (reset) {
    const snapshots = requests.filter(r => r.attributes.accessType === 'ONE_TIME_SNAPSHOT');
    if (!snapshots.length) throw new ReportError('history');
    for (const snapshot of snapshots) {
      try { queue.push(...await instances(snapshot.id, token)); }
      catch (error) {
        if (!(error instanceof ReportError && error.message === 'waiting')) throw error;
      }
    }
    if (!queue.length) throw new ReportError('history');
    queue.sort((a,b) => a.attributes.processingDate.localeCompare(b.attributes.processingDate));
    const snapshotDate = queue.at(-1)!.attributes.processingDate;
    if (Date.parse(daily[0].attributes.processingDate) - Date.parse(snapshotDate) > 86400000) throw new ReportError('history');
    if (snapshotDate > latest) throw new ReportError('waiting');
    queue.push(...daily.filter(r => r.attributes.processingDate >= snapshotDate));
  } else {
    queue.push(...daily.filter(r => r.attributes.processingDate >= last));
  }
  for (const instance of queue) {
    const parts = await list('analyticsReportInstances/' + instance.id + '/segments', token);
    const segments: Buffer[] = [];
    for (const { attributes: { url } } of parts) {
      if (new URL(url).protocol !== 'https:') throw new ReportError('invalid');
      // Signed segment URLs must never receive the App Store Connect bearer token.
      const response = await request(url, {});
      segments.push(Buffer.from(await response!.arrayBuffer()));
    }
    // Sum all segments within an instance. A later instance replaces whole event days.
    Object.assign(days, appleInstance(segments));
  }
  // A rolling export missing the launch month would silently undercount lifetime downloads.
  if (!Object.keys(days).some(date => date.startsWith('2026-11-')) || Object.keys(previous?.days ?? {}).some(date => !days[date])) throw new ReportError('history');
  return { days, processedThrough: latest };
}
