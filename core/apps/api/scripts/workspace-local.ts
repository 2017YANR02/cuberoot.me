// Local employee workspace HTTP entrypoint. It mounts the production route objects,
// without starting the public site's integrations, polling jobs or payment workers.
import { serve } from '@hono/node-server';
import { createNodeWebSocket } from '@hono/node-ws';
import { Hono } from 'hono';
import jwt from 'jsonwebtoken';
import { cors } from 'hono/cors';
import { collaborativeDocuments } from '../src/documents/realtime.js';
import { query, sql } from '../src/db/connection.js';
import { navSitesRoutes } from '../src/routes/nav_sites.js';
import { pageNoticesRoutes } from '../src/routes/page_notices.js';
import { feedbackRoutes } from '../src/routes/feedback.js';
import { membershipRoutes } from '../src/routes/membership.js';
import { algRoutes } from '../src/routes/alg.js';
import { authRoutes, browserSessionGuard, rolePreviewGuard } from '../src/routes/auth.js';
import { accountAuthRoutes } from '../src/routes/account_auth.js';
import { chatRoutes } from '../src/routes/chat.js';
import { documentRoutes } from '../src/routes/documents.js';
import { friendRoutes } from '../src/routes/friends.js';
import { notificationRoutes } from '../src/routes/notifications.js';
import { privateVaultRoutes } from '../src/routes/private_vault.js';
import { workspaceRoutes } from '../src/routes/workspace.js';
import { hashPassword, loginWithIdentity } from '../src/utils/account.js';

if (process.env.CUBEROOT_LOCAL_WORKSPACE !== '1' || process.env.NODE_ENV !== 'development'
  || process.env.DB_NAME !== 'employee_workspace_local' || !process.env.DB_HOST?.startsWith('/')
  || !process.env.JWT_SECRET || !process.env.LOCAL_EMPLOYEE_PASSWORD || !process.env.LOCAL_OWNER_PASSWORD) {
  throw Error('Use the local workspace launcher.');
}
for (const [email,name,password,manager] of [
  ['owner@workspace.test','本地工作台管理员',process.env.LOCAL_OWNER_PASSWORD,true],
  ['employee@workspace.test','本地员工',process.env.LOCAL_EMPLOYEE_PASSWORD,false],
] as const) {
  await sql.begin(async tx => {
    const {user,isNew} = await loginWithIdentity('email',email,{name},undefined,{transaction:tx});
    if (isNew) {
      const hash=await hashPassword(password);
      await tx`UPDATE app_users SET password_hash=${hash},password_updated_at=NOW(),is_admin=${manager},
        display_name=${name},home_onboarding_seen=TRUE WHERE id=${user.id}`;
    }
    await tx`INSERT INTO workspace_members(user_id,name,role,active,admin_access)
      VALUES(${user.id},${name},'member',TRUE,${manager}) ON CONFLICT(user_id) DO NOTHING`;
  });
}
delete process.env.LOCAL_OWNER_PASSWORD;
delete process.env.LOCAL_EMPLOYEE_PASSWORD;

const app=new Hono();
const {injectWebSocket,upgradeWebSocket}=createNodeWebSocket({app});
const web='http://127.0.0.1:3040';
app.use('*',async(c,next)=>{
  const host=c.req.header('host');
  const origin=c.req.header('origin');
  if (host!=='127.0.0.1:3041' || (origin && origin!==web) || c.req.header('x-forwarded-for')
    || c.req.header('forwarded') || c.req.header('x-forwarded-host')) return c.body(null,403);
  const authorization = c.req.header('authorization');
  if (authorization) {
    try {
      if (!authorization.startsWith('Bearer ')) return c.body(null,401);
      jwt.verify(authorization.slice(7),process.env.JWT_SECRET!,{algorithms:['HS256']});
    } catch { return c.json({error:'请登录本机工作台 / Local sign-in required'},401); }
  }
  await next();
});
app.use('*',cors({origin:web,allowMethods:['GET','POST','PATCH','PUT','DELETE','OPTIONS'],maxAge:60}));
app.use('/v1/*',browserSessionGuard);
app.use('/v1/*',rolePreviewGuard);
app.use('/v1/auth/*',async(c,next)=>{
  // Provider callbacks, real verification codes and external-account linking are outside this local identity.
  const allowed=['/v1/auth/email/password','/v1/auth/browser-access','/v1/auth/me','/v1/auth/refresh','/v1/auth/profile','/v1/auth/providers','/v1/auth/identities','/v1/auth/password/set','/v1/auth/site-settings'];
  if (!allowed.includes(c.req.path)) return c.json({error:'仅支持本机账号 / Local accounts only'},404);
  await next();
});
app.get('/health/workspace-local',async c=>{await query('SELECT 1');return c.json({workspace:'local',database:'connected'});});
// The surrounding website reads these counters and preferences when it starts.
const shell = new Hono();
for (const routes of [navSitesRoutes,pageNoticesRoutes,membershipRoutes,feedbackRoutes,algRoutes]) shell.route('/v1',routes);
for (const path of ['/v1/nav/deskpet-catalog','/v1/page-notices','/v1/membership/me','/v1/feedback/mine/unread','/v1/alg/submissions/admin/unread']) {
  app.get(path,c=>shell.fetch(c.req.raw));
}
app.route('/v1',accountAuthRoutes);
app.route('/v1',authRoutes);
app.route('/v1',workspaceRoutes);
app.route('/v1',documentRoutes);
app.route('/v1',chatRoutes);
app.route('/v1',friendRoutes);
app.route('/v1',privateVaultRoutes);
app.route('/v1',notificationRoutes);
app.get('/v1/documents/realtime',upgradeWebSocket(c=>{
  let connection:ReturnType<typeof collaborativeDocuments.handleConnection>|undefined;
  return {
    onOpen(_event,ws){if (ws.raw) {ws.raw.binaryType='arraybuffer';connection=collaborativeDocuments.handleConnection(ws.raw,c.req.raw,{} as never);}},
    onMessage(event){if(typeof event.data !== 'string') connection?.handleMessage(new Uint8Array(event.data as ArrayBuffer));},
    onClose(){connection?.handleClose();},
  };
}));
app.onError((e,c)=>{
  const status=/authentication required|token/i.test(e.message)?401:/required|denied|suspended/i.test(e.message)?403:500;
  return c.json({error:status===500?'本地服务暂不可用 / Local service unavailable':e.message},status);
});
const server=serve({fetch:app.fetch,port:3041,hostname:'127.0.0.1'});
injectWebSocket(server);
