import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseEnv } from 'node:util';
import type { MiddlewareHandler } from 'hono';
import { decodeWebSessionUserEnvelope } from '@cuberoot/shared/auth/web-session';

// Opt-in, per checkout. Never load production database or signing credentials.
export function prepareDailyAssistant() {
  const dir = resolve(import.meta.dirname, '../../../../.local-data/assistant-daily');
  const read = (file:string) => readFileSync(join(dir,file),'utf8').trim();
  const owner = read('owner');
  if (!/^\d{4}[A-Z]{4}\d{2}$/.test(owner) || process.env.NODE_ENV === 'production') throw Error('Invalid local assistant configuration');
  const keys = parseEnv(readFileSync(resolve(import.meta.dirname,'../.env'),'utf8'));
  if (keys.SITE_ASSISTANT_PROVIDER === 'deepseek' && !keys.DEEPSEEK_API_KEY?.trim()) {
    throw Error('The daily DeepSeek test requires DEEPSEEK_API_KEY in the local API .env');
  }
  for (const key of ['SITE_ASSISTANT_API_KEY','SITE_ASSISTANT_BASE_URL','SITE_ASSISTANT_MODEL','DEEPSEEK_API_KEY','DEEPSEEK_MODEL']) {
    if (keys[key]) process.env[key] = keys[key];
  }
  Object.assign(process.env, {
    SITE_ASSISTANT_PROVIDER:keys.SITE_ASSISTANT_PROVIDER || 'bailian',
    SITE_ASSISTANT_DAILY_DEEPSEEK:keys.SITE_ASSISTANT_PROVIDER === 'deepseek' ? '1' : '0',
    DB_HOST:'127.0.0.1', DB_PORT:'55582', DB_NAME:'assistant_dev', DB_USER:'daily_assistant',
    DB_PASS:read('app-pass'), JWT_SECRET:read('jwt'), PORT:'3002',
    SITE_ASSISTANT_PUBLIC_API_PORT:'3000', SITE_ASSISTANT_OUTBOX_DIR:join(dir,'outbox'),
    SITE_ASSISTANT_KNOWLEDGE_ENABLED:'0',
  });
  const pg = join(dir,'pg');
  try { execFileSync('pg_ctl',['-D',pg,'status'],{stdio:'ignore'}); }
  catch (error) {
    if ((error as {status?:number}).status !== 3) throw error;
    execFileSync('pg_ctl',['-D',pg,'-l',join(dir,'db.log'),'-o','-h 127.0.0.1 -p 55582 -k '+dir,'-w','start']);
  }
  return owner;
}

// The preview keeps the site's normal browser session. Only the canonical
// account service can identify it. No remote token or role is stored locally.
export async function dailySession(owner:string):Promise<MiddlewareHandler> {
  const { sql } = await import('../src/db/connection.js');
  const { signBrowserAccessSession } = await import('../src/utils/session.js');
  // A chat-only database need not contain the multi-million-row WCA import.
  const [projection] = await sql`SELECT to_regclass('assistant_public.competitions') IS NOT NULL AS ready`;
  if (!projection.ready) process.env.SITE_ASSISTANT_PUBLISHED_CALENDAR = '1';
  return async (c,next) => {
    if (c.req.method === 'OPTIONS' || c.req.path === '/v1/site-assistant/providers') return next();
    const authorization = c.req.header('Authorization');
    if (!authorization?.startsWith('Bearer ')) return c.json({error:'login_required'},401);
    const response = await fetch('https://api.cuberoot.me/v1/auth/me',{
      headers:{'User-Agent':'CubeRoot/1.0 (dev-assistant)',authorization}, redirect:'error', signal:AbortSignal.timeout(6000),
    }).catch(()=>null);
    if (!response || response.status>=500) return c.json({error:'unavailable'},503);
    const user = response.ok && decodeWebSessionUserEnvelope(await response.json())?.user;
    if (!user) return c.json({error:'login_required'},401);
    if (user.wcaId!==owner) return c.json({error:'account_forbidden'},403);
    const {uid,wcaId}=user;
    const mapped = async () => (await sql`SELECT id FROM app_users WHERE id=${uid} AND wca_id=${wcaId}`).length>0;
    if (!await mapped()) {
      await sql`INSERT INTO app_users(id,wca_id) VALUES (${uid},${wcaId}) ON CONFLICT DO NOTHING`;
      if (!await mapped()) return c.json({error:'account_forbidden'},403);
    }
    const iat = Math.floor(Date.now()/1000);
    const access = signBrowserAccessSession({uid,wcaId,iat,exp:iat+60});
    c.req.raw.headers.set('Authorization','Bearer '+access);
    return next();
  };
}
