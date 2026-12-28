import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import postgres from 'postgres';
import * as Y from 'yjs';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { searchableDocumentText } from '../src/documents/search.js';
import { documentRoutes } from '../src/routes/documents.js';

const mocks = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock('../src/db/connection.js', () => ({ query: mocks.query }));
vi.mock('../src/documents/realtime.js', () => ({ collaborativeDocuments: { closeConnections() {} } }));
vi.mock('../src/utils/recon_helpers.js', () => ({
  checkRateLimit() {}, ADMIN_WCA_IDS: ['u3'],
  requireAuth(c: { req: { header(name: string): string } }) {
    const uid = Number(c.req.header('Authorization'));
    if (!uid) throw new HTTPException(401);
    return { uid, isAdmin: uid === 3, wcaId: 'u' + uid, name: String(uid) };
  },
}));

function documentState(value: string) {
  const doc = new Y.Doc();
  const paragraph = new Y.XmlElement('paragraph');
  doc.getXmlFragment('default').push([paragraph]);
  const first = new Y.XmlText();
  paragraph.push([first]);
  first.insert(0, value, {bold: true});
  first.insert(value.length, ' 100%', {italic: true});
  doc.getMap('documentComments').set('excluded', '批注私语');
  const state = Y.encodeStateAsUpdate(doc);
  doc.destroy();
  return state;
}

it('indexes visible rich text across format marks without hidden metadata', () => {
  expect(searchableDocumentText('document', documentState('跨界'))).toBe('跨界 100%');
});

const database = process.env.WORKSPACE_TEST_DATABASE_URL;
describe.skipIf(!database)('employee document creation and search against PostgreSQL', () => {
  const sql = postgres(database!, { max: 1 });
  const schema = 'docs_test_' + randomUUID().replaceAll('-', '');
  const app = new Hono();
  app.onError((error, c) => c.json({error: error.message}, error instanceof HTTPException ? error.status : 500));
  app.route('/v1', documentRoutes);
  const migration = (file: string) => readFileSync(fileURLToPath(new URL('../migrations/' + file + '.sql',import.meta.url)), 'utf8');

  beforeAll(async () => {
    await sql.unsafe('CREATE SCHEMA ' + schema);
    await sql.unsafe('SET search_path TO ' + schema);
    await sql.unsafe(`CREATE FUNCTION trg_set_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN NEW.updated_at=now(); RETURN NEW; END $$;
      CREATE TABLE app_users (id int PRIMARY KEY,forum_banned boolean DEFAULT false,merged_into_user_id int,
        display_name text,wca_id text,avatar_url text);
      CREATE TABLE user_blocks(blocker_user_id int, blocked_user_id int);
      CREATE TABLE workspace_members(user_id int,active boolean,admin_access boolean);
      CREATE TABLE role_preview_profiles(user_id int);
      INSERT INTO app_users(id) VALUES (1),(2),(3),(4);
      INSERT INTO app_users(id,display_name,merged_into_user_id) VALUES
        (5,'CubeOne',null),(6,'CubeTwo',null),(7,'CubeOld',5),(8,'Cube!_%',null);
      INSERT INTO user_blocks VALUES(1,5),(6,1);
      INSERT INTO workspace_members VALUES(1,true,false),(2,false,true),(4,true,false);
      INSERT INTO role_preview_profiles VALUES(4);`);
    for (const name of ['0122_collaborative_documents','0123_collaborative_resource_kinds','0315_document_sharing','0402_collaborative_document_search'])
      await sql.unsafe(migration(name));
    mocks.query.mockImplementation(async (text: string, params: unknown[] = []) => {
      let i = 0;
      return sql.unsafe(text.replace(/\?/g, () => '$' + (++i)), params as never[]);
    });
  });
  afterAll(async () => { await sql.unsafe('DROP SCHEMA ' + schema + ' CASCADE'); await sql.end(); });
  const call = (uid: number, q: string) => app.request('/v1/documents?q=' + encodeURIComponent(q), {headers:{Authorization:String(uid)}});
  const create = (uid: number, input: object) => app.request('/v1/documents', {method:'POST',headers:{Authorization:String(uid),'Content-Type':'application/json'},body:JSON.stringify(input)});

  it('maintains searchable revisions and preserves private, member and link-only discovery rules', async () => {
    const response = await create(1,{title:'预算',kind:'spreadsheet',ownerKey:'u3',spreadsheet:{sheets:[{name:'首周',cells:{A1:'内部尾款'}}]}});
    expect(response.status).toBe(201);
    const {id} = await response.json() as {id: string};
    for (const term of ['预算','尾款','首周']) expect(await (await call(1,term)).json(), term).toMatchObject({canCreate:true,documents:[{id,ownerKey:'u1',role:'owner'}]});
    expect(await (await call(3,'尾款')).json()).toEqual({canCreate:true,documents:[]});
    await sql`UPDATE collaborative_documents SET general_access='anyone' WHERE id=${id}`;
    expect(await (await call(2,'尾款')).json()).toEqual({canCreate:false,documents:[]});
    await sql`INSERT INTO collaborative_document_members(document_id,user_key,role,added_by) VALUES(${id},'u2','viewer','u1')`;
    expect(await (await call(2,'尾款')).json()).toMatchObject({canCreate:false,documents:[{id,role:'viewer'}]});
    await sql`DELETE FROM collaborative_document_members WHERE document_id=${id} AND user_key='u2'`;
    expect(await (await call(2,'尾款')).json()).toMatchObject({documents:[]});
    expect((await create(2,{title:'denied'})).status).toBe(403);
    expect((await create(4,{title:'preview'})).status).toBe(403);

    const doc = await create(3,{title:'旧文档'});
    const {id: richId} = await doc.json() as {id: string};
    await sql`UPDATE collaborative_documents SET ydoc_state=${Buffer.from(documentState('跨界'))} WHERE id=${richId}`;
    expect(await (await call(3,'界 100%')).json()).toMatchObject({documents:[{id:richId}]});
    expect(await (await call(3,'批注私语')).json()).toMatchObject({documents:[]});
    await sql`UPDATE collaborative_documents SET ydoc_state=${Buffer.from(documentState('新字段'))} WHERE id=${richId}`;
    expect(await (await call(3,'跨界')).json()).toMatchObject({documents:[]});
    expect(await (await call(3,'新字段')).json()).toMatchObject({documents:[{id:richId}]});
  });

  const search = (uid: number, q: string, documentId?: string) => {
    const params = new URLSearchParams({q});
    if (documentId) params.set('documentId', documentId);
    return app.request('/v1/documents/people?' + params, {headers:{Authorization:String(uid)}});
  };

  it('requires creation rights or a specific file with delegated sharing', async () => {
    const {id} = await (await create(1,{title:'Shared'})).json() as {id: string};
    expect((await search(0,'Cube')).status).toBe(401);
    expect((await search(2,'Cube')).status).toBe(403);
    expect((await search(2,'Cube','broken')).status).toBe(404);
    await sql`INSERT INTO collaborative_document_members(document_id,user_key,role,added_by) VALUES(${id},'u2','viewer','u1')`;
    expect((await search(2,'Cube',id)).status).toBe(403);
    await sql`UPDATE collaborative_document_members SET role='editor' WHERE document_id=${id} AND user_key='u2'`;
    expect((await search(2,'Cube',id)).status).toBe(403);
    await sql`UPDATE collaborative_documents SET editors_can_share=TRUE WHERE id=${id}`;
    expect((await search(2,'Cube',id)).status).toBe(200);
  });

  it('uses literal text and removes merged accounts and blocks in either direction', async () => {
    for (const term of ['%%','__']) expect(await (await search(1,term)).json()).toEqual({people:[]});
    for (const term of ['Cube','!_%']) {
      expect(await (await search(1,term)).json()).toMatchObject({people:[{key:'u8'}]});
    }
  });

  it('enforces the same restrictions for direct grants and role changes', async () => {
    const {id} = await (await create(1,{title:'Access'})).json() as {id: string};
    const grant = (userKey: string, edit = false) => app.request(`/v1/documents/${id}/members` + (edit ? '/' + userKey : ''), {
      method: edit ? 'PATCH' : 'POST', headers:{Authorization:'1','Content-Type':'application/json'},
      body: JSON.stringify({userKey,role:edit ? 'editor' : 'viewer'}),
    });
    for (const key of ['u5','u6','u7']) expect((await grant(key)).status).toBe(404);
    expect((await grant('u8')).status).toBe(200);
    expect((await grant('u8',true)).status).toBe(200);
    await sql`INSERT INTO collaborative_document_members(document_id,user_key,role,added_by) VALUES(${id},'u7','viewer','u1')`;
    expect((await grant('u7',true)).status).toBe(404);
    const rows = await sql`SELECT user_key,role FROM collaborative_document_members WHERE document_id=${id} ORDER BY user_key`;
    expect([...rows]).toEqual([{user_key:'u1',role:'owner'},{user_key:'u7',role:'viewer'},{user_key:'u8',role:'editor'}]);
  });
});
