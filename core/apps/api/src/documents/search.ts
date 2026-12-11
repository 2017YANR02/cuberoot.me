import * as Y from 'yjs';
import type { QueryRunner } from '../db/connection.js';
import type { WcaUser } from '../utils/recon_helpers.js';
import { DOCUMENT_ACCESS_COLUMNS, resolveDocumentAccess, type DocumentAccess } from './access.js';

type DocumentKind = DocumentAccess['kind'];
// Link-only resources stay undiscoverable unless the user was explicitly added, as in the library.
const libraryFrom = `FROM collaborative_documents d
  LEFT JOIN collaborative_document_members m ON m.document_id=d.id AND m.user_key=?`;
const libraryScope = `(m.user_key IS NOT NULL OR (d.general_access='admins' AND ?::boolean))
  AND (?::text IS NULL OR d.kind=?)`;

export function searchableDocumentText(kind: DocumentKind, state: Uint8Array): string {
  const doc = new Y.Doc();
  const parts: string[] = [];
  try {
    Y.applyUpdate(doc, state);
    if (kind === 'spreadsheet') {
      for (const sheet of doc.getArray<Y.Map<unknown>>('sheets').toArray()) {
        if (!(sheet instanceof Y.Map)) continue;
        parts.push(String(sheet.get('name') ?? ''));
        const cells = sheet.get('cells');
        if (cells instanceof Y.Map) {
          for (const value of cells.values()) if (typeof value === 'string') parts.push(value);
        }
      }
    } else {
      // Inline format marks are presentation. Only index visible text, including text split across marks.
      function visit(fragment: Y.XmlFragment) {
        const line: string[] = [];
        for (const child of fragment.toArray()) {
          if (child instanceof Y.XmlText) {
            for (const delta of child.toDelta()) if (typeof delta.insert === 'string') line.push(delta.insert);
          } else if (child instanceof Y.XmlElement) {
            if (line.length) parts.push(line.splice(0).join(''));
            visit(child);
          }
        }
        if (line.length) parts.push(line.join(''));
      }
      visit(doc.getXmlFragment('default'));
    }
    // PostgreSQL text does not accept NUL even if it is present in a pasted cell.
    return parts.join('\n').replaceAll('\0', '');
  } finally {
    doc.destroy();
  }
}

async function indexVisibleRevisions(run: QueryRunner, scope: unknown[]) {
  let after: string | null = null;
  let batchSize = 0;
  do {
    const rows: {id: string; kind: DocumentKind; state: Uint8Array; stamp: string}[] = await run(
      `SELECT d.id,d.kind,d.ydoc_state AS state,d.updated_at::text AS stamp ${libraryFrom}
       LEFT JOIN collaborative_document_search s ON s.document_id=d.id
       WHERE ${libraryScope} AND s.source_updated_at IS DISTINCT FROM d.updated_at
         AND (?::uuid IS NULL OR d.id>?::uuid) ORDER BY d.id LIMIT 8`, [...scope, after, after]);
    for (const row of rows) {
      // Save only the version we read. A newer text index wins when searches run concurrently.
      await run(`INSERT INTO collaborative_document_search(document_id,source_updated_at,body)
        SELECT id,updated_at,? FROM collaborative_documents WHERE id=? AND updated_at::text=?
        ON CONFLICT(document_id) DO UPDATE SET source_updated_at=EXCLUDED.source_updated_at, body=EXCLUDED.body
        WHERE collaborative_document_search.source_updated_at < EXCLUDED.source_updated_at`,
        [searchableDocumentText(row.kind, row.state), row.id, row.stamp]);
    }
    batchSize = rows.length;
    after = rows.at(-1)?.id ?? null;
  } while (batchSize === 8);
}

export async function listAccessibleDocuments(run: QueryRunner, user: WcaUser, kind: DocumentKind | null, search = '') {
  const query = search.trim().replaceAll('\0', '').slice(0, 200);
  const scope = [user.wcaId, user.isAdmin, kind, kind];
  if (query) await indexVisibleRevisions(run, scope);
  const searchJoin = query ? 'LEFT JOIN collaborative_document_search s ON s.document_id=d.id AND s.source_updated_at=d.updated_at' : '';
  const searchFilter = query ? 'AND (strpos(lower(d.title),lower(?))>0 OR strpos(lower(s.body),lower(?))>0)' : '';
  const rows = await run<DocumentAccess>(
    `SELECT ${DOCUMENT_ACCESS_COLUMNS} ${libraryFrom} ${searchJoin}
     WHERE ${libraryScope} ${searchFilter} ORDER BY d.updated_at DESC,d.id`,
    query ? [...scope, query, query] : scope);
  return rows.map(row => resolveDocumentAccess(row, user)).filter(row => row !== null);
}
