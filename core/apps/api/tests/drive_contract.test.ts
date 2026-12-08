import { DEV_PREVIEW_HOSTS } from '@cuberoot/shared/dev-preview';
import { readFile } from 'node:fs/promises';
import {
  DRIVE_CHUNK_BYTES,
  DRIVE_TOTAL_BYTES,
  DRIVE_UPLOAD_TTL_MS,
  isDrivePreviewableMime,
  normalizeDriveName,
} from '@cuberoot/shared/drive';
import { describe, expect, it } from 'vitest';
import { Hono } from 'hono';
import { apiCors } from '../src/api_cors.js';
import { parseByteRange } from '../src/utils/byte_range.js';

const read = (relative: string) => readFile(new URL(relative, import.meta.url), 'utf8');
const normalizeSql = (sql: string) => sql.replace(/\s+/g, ' ').trim();

describe('Drive contract', () => {
  it('allows browser upload preflights only from trusted origins', async () => {
    const app = new Hono().use('*', apiCors);
    const headers = ['authorization', 'content-type', 'idempotency-key', 'upload-offset', 'upload-checksum'];
    for (const origin of [
      'https://cuberoot.me', 'https://next.cuberoot.me',
      ...DEV_PREVIEW_HOSTS.map(host => `https://${host}`), 'https://dev-other.cuberoot.me',
      'https://evil.example',
    ]) {
      const response = await app.request('/v1/drive/uploads/00000000-0000-4000-8000-000000000000', {
        method: 'OPTIONS',
        headers: {
          Origin: origin,
          'Access-Control-Request-Method': 'PATCH',
          'Access-Control-Request-Headers': headers.join(','),
        },
      });
      if (origin === 'https://evil.example' || origin === 'https://dev-other.cuberoot.me') {
        expect(response.headers.get('Access-Control-Allow-Origin')).toBeNull();
        continue;
      }
      expect(response.status).toBe(204);
      expect(response.headers.get('Access-Control-Allow-Origin')).toBe(origin);
      expect(response.headers.get('Access-Control-Allow-Methods')?.split(',')).toContain('PATCH');
      const allowed = response.headers.get('Access-Control-Allow-Headers')?.toLowerCase().split(',').map((value) => value.trim());
      for (const header of headers) expect(allowed).toContain(header);
    }
  });

  it('keeps its migration and schema snapshot aligned', async () => {
    const [migration, shareMigration, schema] = await Promise.all([
      read('../migrations/0184_drive.sql'),
      read('../migrations/0189_drive_shares.sql'),
      read('../src/db/schema.pg.sql'),
    ]);

    expect(migration).toContain('CREATE TABLE drive_members');
    expect(migration).toContain('CREATE TABLE drive_nodes');
    expect(migration).toContain('CREATE TABLE drive_uploads');
    expect(migration).toContain('expected_bytes <= 21474836480');
    expect(shareMigration).toContain('CREATE TABLE drive_shares');
    expect(shareMigration).toContain('node_id    UUID NOT NULL UNIQUE REFERENCES drive_nodes(id) ON DELETE CASCADE');
    expect(normalizeSql(schema.replace(/^  (?:member_shared|membership_shared) .*\n/gm, ''))).toContain(normalizeSql(migration));
    const foldersMigration = await read('../migrations/0216_drive_member_folders.sql');
    expect(foldersMigration).toContain('ADD COLUMN member_shared BOOLEAN NOT NULL DEFAULT FALSE');
    expect(schema).toContain("CONSTRAINT drive_member_shared_folder CHECK (NOT member_shared OR kind = 'folder')");
    expect(normalizeSql(schema)).toContain(normalizeSql(shareMigration));
    expect(normalizeSql(schema)).toContain(normalizeSql(await read('../migrations/0218_drive_compressions.sql')));
    const membershipMigration = await read('../migrations/0391_drive_membership_sharing.sql');
    expect(membershipMigration).toContain('ADD COLUMN membership_shared BOOLEAN NOT NULL DEFAULT FALSE');
    expect(schema).toContain('membership_shared BOOLEAN NOT NULL DEFAULT FALSE');
    for (const source of [membershipMigration, schema]) {
      expect(source).toContain('CONSTRAINT drive_membership_shared_folder CHECK (NOT membership_shared OR member_shared)');
    }
  });

  it('locks the 20 GB shared quota and resumable-upload boundaries', () => {
    expect(DRIVE_TOTAL_BYTES).toBe(20 * 1024 * 1024 * 1024);
    expect(DRIVE_CHUNK_BYTES).toBe(8 * 1024 * 1024);
    expect(DRIVE_UPLOAD_TTL_MS).toBe(7 * 24 * 60 * 60 * 1000);
  });

  it('rejects unsafe names and limits inline preview types', () => {
    expect(normalizeDriveName('  report.pdf  ')).toBe('report.pdf');
    expect(normalizeDriveName('../report.pdf')).toBeNull();
    expect(normalizeDriveName('folder/name')).toBeNull();
    expect(normalizeDriveName('line\nbreak')).toBeNull();
    expect(isDrivePreviewableMime('video/mp4')).toBe(true);
    expect(isDrivePreviewableMime('application/pdf')).toBe(true);
    expect(isDrivePreviewableMime('application/zip')).toBe(false);
  });

  it('parses bounded, open-ended, and suffix download ranges', () => {
    expect(parseByteRange('bytes=10-19', 100)).toEqual({ start: 10, end: 19 });
    expect(parseByteRange('bytes=90-', 100)).toEqual({ start: 90, end: 99 });
    expect(parseByteRange('bytes=-8', 100)).toEqual({ start: 92, end: 99 });
    expect(parseByteRange('bytes=100-', 100)).toBeNull();
    expect(parseByteRange('bytes=0-1,4-5', 100)).toBeNull();
  });

  it('streams chunks and downloads through dedicated proxy locations', async () => {
    const nginx = await read('../../../../ops/nginx/www.cuberoot.me.conf');
    const route = await read('../src/routes/drive.ts');

    const uploadLocations = Array.from(nginx.matchAll(/location ~ (\S+) \{([^}]+)\}/g)).filter(([, pattern]) => pattern.includes('drive/uploads/') || pattern.includes('lesson-uploads/'));
    const uploadId = '00000000-0000-4000-8000-000000000000';
    for (const uploadPath of [`/v1/drive/uploads/${uploadId}`, `/v1/platform/instructor/courses/course/lesson-uploads/${uploadId}`]) {
      const location = uploadLocations.find(([, pattern]) => new RegExp(pattern).test(uploadPath));
      expect(location, uploadPath).toBeDefined();
      expect(location?.[2]).toContain('client_max_body_size 9m');
      expect(location?.[2]).toContain('proxy_request_buffering off');
      expect(location?.[2]).toContain('proxy_cache off');
    }
    expect(nginx).toContain('location ^~ /v1/drive/content/');
    expect(nginx).toContain('location ^~ /v1/drive/shared/');
    expect(route).toContain("c.req.header('Upload-Checksum')");
    expect(route).toContain("createHash('sha256')");
    expect(route).toContain('pg_advisory_xact_lock');
    expect(route).toContain('cancel active uploads before trashing this item');
    expect(route).toContain("driveRoutes.on(['GET', 'HEAD'], '/drive/uploads/:id'");
    expect(route).toContain("driveRoutes.on('HEAD', '/drive/content/:id'");
    expect(route).toContain("driveRoutes.on('HEAD', '/drive/shared/:id'");
    expect(route).toContain('DELETE FROM drive_shares WHERE node_id IN (SELECT id FROM subtree)');
  });
});
