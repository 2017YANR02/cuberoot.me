import { changePublication, type SharePage, type ShareRevision } from '@app-foundation/employee-workspace/share-contract';
import type { QueryRunner } from '../db/connection.js';

export function sharePages(q: QueryRunner, owner: number) {
  const columns = 'id, title, version, updated_at::double precision AS "updatedAt"';
  return {
    list: async () => ({
      pages: await q<SharePage>(`SELECT ${columns} FROM workspace_shared_html WHERE owner=? AND html IS NOT NULL ORDER BY updated_at DESC,id`, [owner]),
    }),
    change: (input: unknown) => changePublication({
      async load(id) {
        return (await q<ShareRevision>(`SELECT ${columns}, html FROM workspace_shared_html WHERE owner=? AND id=?`, [owner, id]))[0] ?? null;
      },
      async write(row, version) {
        if (!version) {
          return (await q('INSERT INTO workspace_shared_html(id,owner,title,html,version,updated_at) VALUES(?,?,?,?,?,?) ON CONFLICT DO NOTHING RETURNING id',
            [row.id, owner, row.title, row.html, row.version, row.updatedAt])).length === 1;
        }
        return (await q('UPDATE workspace_shared_html SET title=?,html=?,version=?,updated_at=? WHERE id=? AND owner=? AND version=? AND html IS NOT NULL RETURNING id',
          [row.title, row.html, row.version, row.updatedAt, row.id, owner, version])).length === 1;
      },
    }, input, Date.now()),
  };
}
