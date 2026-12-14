import { z } from 'zod';
import { payoutFields, type ProfileRecord } from '@cuberoot/shared/workspace-contracts';
import type { QueryRunner } from '../db/connection.js';
import { decryptPrivateData, encryptPrivateData, parsePrivateDataKey } from '../utils/private_data_encryption.js';

const line = z.string().trim().max(220).regex(/^[^\x00-\x1f\x7f]*$/);
const required = line.min(1);
const payout = z.strictObject({bank: required, accountName: required, accountNumber: required});
const version = z.number().int().nonnegative();
const edit = z.strictObject({
  version, employeeName: required, school: line, major: line, year: line, studentId: line,
  identity: line, phone: line, email: z.union([z.literal(''), line.email()]), emergencyContact: line,
  payout: payout.optional(), cancelPending: z.boolean().optional(),
});
const review = z.strictObject({userId:z.number().int().positive().safe(), version, approve:z.boolean()});
const emptyPayout = {bank:'', accountName:'', accountNumber:''};
type Row = {payload: Buffer; version: number};
type Fail = (message: string, status: number) => never;

export function employeeProfiles(q: QueryRunner, uid: number, fail: Fail) {
  const stale = () => fail('资料已更新，请重新打开 / Reopen the updated profile', 409);
  const key = () => {
    try { return parsePrivateDataKey(process.env.PLATFORM_DATA_ENCRYPTION_KEY_V1?.trim() ?? ''); }
    catch { return fail('员工资料加密暂不可用 / Profile encryption unavailable', 503); }
  };
  const aad = (id: number) => Buffer.from('workspace:employee-profile:v1:' + id);
  async function read(id: number, lock = false): Promise<ProfileRecord | null> {
    const [row] = await q<Row>('SELECT payload,version FROM workspace_employee_profiles WHERE user_id=?' + (lock ? ' FOR UPDATE' : ''), [id]);
    if (!row) return null;
    const data = decryptPrivateData(row.payload, key(), aad(id)) as Omit<ProfileRecord,'version'>;
    return {...data, version: row.version};
  }
  async function store(id: number, {version, ...data}: ProfileRecord, action: string) {
    const bytes = encryptPrivateData(data, key(), aad(id));
    const result = await q(`INSERT INTO workspace_employee_profiles(user_id,payload,pending) VALUES (?,?,?)
      ON CONFLICT (user_id) DO UPDATE SET payload=EXCLUDED.payload,pending=EXCLUDED.pending,
      version=workspace_employee_profiles.version+1 WHERE workspace_employee_profiles.version=? RETURNING version`,
      [id,bytes,!!data.pending,version]);
    if (!result.length) return stale();
    await q('INSERT INTO workspace_audit(actor,action,target,created_at) VALUES (?,?,?,?)',
      ['user:'+uid, 'profile.'+action, id+':'+(version+1), Math.floor(Date.now()/1000)]);
    return {version:version+1, pending:!!data.pending};
  }
  return {
    read,
    async mine(): Promise<ProfileRecord> {
      const saved = await read(uid);
      if (saved) return saved;
      const [match] = await q<{employeeName:string;phone:string;email:string}>(`SELECT c.applicant_name AS "employeeName",c.phone,c.email
        FROM workspace_application_links l JOIN career_applications c ON c.id=l.application_id
        WHERE l.user_id=?`, [uid]);
      return {version:0,pending:null,rejected:false,fields:{
        employeeName:match?.employeeName ?? '',school:'',major:'',year:'',studentId:'',identity:'',phone:match?.phone ?? '',email:match?.email ?? '',emergencyContact:'',
        ...emptyPayout,
      }};
    },
    async save(input: unknown) {
      const {version,payout,cancelPending,...details} = edit.parse(input);
      const old = await read(uid,true);
      if ((old?.version ?? 0) !== version) return stale();
      const fields = {...emptyPayout,...old?.fields,...details};
      const changed = payout && payoutFields.some(k => payout[k] !== fields[k]);
      const pending = cancelPending ? null : payout ? (changed ? payout : null) : old?.pending ?? null;
      return store(uid,{fields,pending,version,rejected:!payout && !!old?.rejected},'save');
    },
    async applications(search: URLSearchParams) {
      const userId = z.number().int().positive().safe().parse(Number(search.get('userId')));
      const term = z.string().trim().max(120).parse(search.get('q') ?? '');
      return q(`SELECT c.id,c.applicant_name AS name,c.position_id AS position,c.created_at AS date,
        right(c.phone,4) AS suffix,c.email,l.user_id IS NOT NULL AS linked
        FROM career_applications c LEFT JOIN workspace_application_links l ON l.application_id=c.id
        WHERE l.user_id=? OR (l.user_id IS NULL AND strpos(lower(concat_ws(' ',c.applicant_name,c.phone,c.email)),lower(?))>0)
        ORDER BY linked DESC,c.created_at DESC,c.id LIMIT 51`,[userId,term]);
    },
    async bind(input: unknown) {
      const {userId,applicationId,previous} = z.strictObject({
        userId:z.number().int().positive().safe(),applicationId:z.uuid().nullable(),previous:z.uuid().nullable(),
      }).parse(input);
      const [member] = await q('SELECT 1 FROM workspace_members WHERE user_id=? AND (active OR admin_access)',[userId]);
      if (!member) return fail('员工不可用 / Employee unavailable',404);
      const [link] = await q<{id:string}>('SELECT application_id AS id FROM workspace_application_links WHERE user_id=? FOR UPDATE',[userId]);
      if ((link?.id ?? null) !== previous) return stale();
      if (previous) await q('DELETE FROM workspace_application_links WHERE user_id=?',[userId]);
      if (applicationId) {
        const result = await q(`INSERT INTO workspace_application_links(user_id,application_id)
          SELECT ?,id FROM career_applications WHERE id=? ON CONFLICT DO NOTHING RETURNING user_id`,[userId,applicationId]);
        if (!result.length) return fail('记录已绑定或已删除 / Already linked or deleted',409);
      }
      await q('INSERT INTO workspace_audit(actor,action,target,created_at) VALUES (?,?,?,?)',
        ['admin:'+uid, applicationId ? 'application.bind' : 'application.unlink',userId+':'+(applicationId ?? previous),Math.floor(Date.now()/1000)]);
      return {ok:true};
    },
    async queue() {
      return q<{userId:number;name:string}>(`SELECT p.user_id::int AS "userId",m.name FROM workspace_employee_profiles p
        JOIN workspace_members m ON m.user_id=p.user_id WHERE p.pending AND (m.active OR m.admin_access) ORDER BY m.name`);
    },
    async decide(input: unknown) {
      const {userId,version,approve} = review.parse(input);
      if (userId === uid) return fail('不能审核本人的收款资料 / Cannot review your own payout',403);
      const old = await read(userId,true);
      if (!old?.pending || old.version !== version) return stale();
      const fields = approve ? {...old.fields,...old.pending} : old.fields;
      return store(userId,{fields,version,pending:null,rejected:!approve},approve ? 'approve' : 'reject');
    },
  };
}
