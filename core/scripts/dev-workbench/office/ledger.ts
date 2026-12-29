import { chmodSync, lstatSync, mkdirSync, realpathSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, isAbsolute, join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { Employee, Job, Pin, Project, Workflow } from './contract.ts';
import type { Identity } from './identity.ts';

export interface Workspace extends Project {
  root: string;
}

// Never accept an arbitrary path, shell fragment or Codex home from a browser.
export function workspaces(checkout: string): Workspace[] {
  const offices: Workspace[] = [{ id: 'local', name: basename(checkout), root: checkout }];
  const home = process.env.CODEX_HOME || join(homedir(), '.codex');
  const state = new DatabaseSync(join(home, 'state_5.sqlite'), { readOnly: true, timeout: 100 });
  try {
    const roots = state
      .prepare(
        `SELECT project_id as id, path FROM project_roots
      WHERE position = 0 ORDER BY project_id LIMIT 100`
      )
      .all() as { id: string; path: string }[];
    for (const { id, path } of roots) {
      if (!isAbsolute(path) || !/^[\w-]{1,72}$/.test(id) || id === 'local') continue;
      try {
        const root = realpathSync(path);
        if (root === homedir() || root === resolve(root, '..') || root !== path || !lstatSync(root).isDirectory())
          continue;
        if (!offices.some((p) => p.root === root)) offices.push({ id, root, name: basename(root) });
      } catch {
        /* Offline or removed checkout. */
      }
    }
  } finally {
    state.close();
  }
  return offices;
}

export function officeDatabase(directory: string, name: 'dispatch' | 'channels') {
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  if (realpathSync(directory) !== directory || !lstatSync(directory).isDirectory()) throw Error('invalid_store');
  const file = join(directory, name + '.sqlite');
  const stat = lstatSync(file, { throwIfNoEntry: false });
  if (stat && (!stat.isFile() || stat.nlink !== 1)) throw Error('invalid_store');
  const db = new DatabaseSync(file, { timeout: 1500 });
  if (!stat || (stat.mode & 0o777) !== 0o600) chmodSync(file, 0o600);
  return db;
}

export type Journal = ReturnType<typeof journal>;
export function journal(directory: string, root: string) {
  // The absolute project identity is part of every key, so an edited name
  // or changed path cannot retarget old work.
  const db = officeDatabase(directory, 'dispatch');
  db.exec(`CREATE TABLE IF NOT EXISTS office_records (
    root TEXT NOT NULL, kind TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL,
    PRIMARY KEY(root,kind,id)
  )`);
  const read = db.prepare('SELECT data FROM office_records WHERE root=? AND kind=? ORDER BY rowid');
  const put = db.prepare(
    'INSERT INTO office_records(root,kind,id,data) VALUES(?,?,?,?) ON CONFLICT(root,kind,id) DO UPDATE SET data=excluded.data'
  );
  const remove = db.prepare("DELETE FROM office_records WHERE root=? AND kind IN ('employee','badge') AND id=?");
  const list = <T>(kind: string): T[] => read.all(root, kind).map((r) => JSON.parse(String(r.data)) as T);
  function transaction(write: () => void) {
    db.exec('BEGIN IMMEDIATE');
    try {
      write();
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }
  function commit(jobs: Job[], employees: Employee[] = [], workflow?: Workflow) {
    transaction(() => {
      for (const e of employees) put.run(root, 'employee', e.id, JSON.stringify(e));
      if (workflow) put.run(root, 'workflow', workflow.id, JSON.stringify(workflow));
      for (const j of jobs) put.run(root, 'job', j.id, JSON.stringify(j));
    });
  }
  return {
    employees: list<Employee>('employee'),
    jobs: list<Job>('job'),
    workflows: list<Workflow>('workflow'),
    forget(id: string) {
      db.prepare("DELETE FROM office_records WHERE root=? AND kind='workflow' AND id=?").run(root, id);
    },
    pins: list<Pin[]>('pins')[0] ?? [],
    setPins(value: Pin[]) {
      put.run(root, 'pins', 'pins', JSON.stringify(value));
    },
    badges() {
      return new Map(list<Identity>('badge').map((row) => [row.id, row]));
    },
    setBadges(rows: Identity[]) {
      if (!rows.length) return;
      transaction(() => {
        for (const row of rows) put.run(root, 'badge', row.id, JSON.stringify(row));
      });
    },
    paused: list<boolean>('paused')[0] ?? false,
    pause(value: boolean) {
      put.run(root, 'paused', 'pause', JSON.stringify(value));
    },
    retire(id: string) {
      remove.run(root, id);
    },
    commit,
    close() {
      db.close();
    },
  };
}
