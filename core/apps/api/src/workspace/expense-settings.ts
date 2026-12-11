import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { validateExpense, type ExpenseConfig } from '@app-foundation/employee-workspace/expense';
import { z } from 'zod';
import type { QueryRunner } from '../db/connection.js';
import { WorkspaceError } from './service.js';

async function defaults(): Promise<ExpenseConfig> {
  if (process.env.CUBEROOT_EXPENSE_CONFIG) return validateExpense(JSON.parse(process.env.CUBEROOT_EXPENSE_CONFIG));
  if (process.env.NODE_ENV === 'production' || process.env.NODE_ENV === 'test') return {};
  const cwd = process.cwd();
  const root = cwd.endsWith('/core/apps/api') ? resolve(cwd, '../../..') : cwd.endsWith('/core') ? resolve(cwd, '..') : cwd;
  try {
    const source = await readFile(resolve(root, '.password.md'), 'utf8');
    const section = source.split(/^## 员工报销 · 普票\s*$/mu)[1]?.split(/^## /mu)[0];
    const block = section?.match(/^`{3}json\s*\n([\s\S]*?)\n`{3}/mu)?.[1];
    return block ? validateExpense(JSON.parse(block)) : {};
  } catch { return {}; }
}

export async function getExpense(q: QueryRunner) {
  const [row] = await q<{ config: ExpenseConfig; version: number }>('SELECT config, version FROM workspace_expense_settings WHERE singleton');
  return row ?? { config: await defaults(), version: 0 };
}

export async function saveExpense(q: QueryRunner, input: unknown) {
  const { version, config } = z.object({ version: z.number().int().nonnegative(), config: z.unknown() }).parse(input);
  let value: ExpenseConfig;
  try { value = validateExpense(config); }
  catch { throw new WorkspaceError('请核对开票资料和飞书链接 / Invalid expense settings'); }
  const payload = JSON.stringify(value);
  const rows = version === 0
    ? await q('INSERT INTO workspace_expense_settings(singleton,config,version) VALUES(TRUE,?::text::jsonb,1) ON CONFLICT DO NOTHING RETURNING version', [payload])
    : await q('UPDATE workspace_expense_settings SET config=?::text::jsonb,version=version+1 WHERE singleton AND version=? RETURNING version', [payload,version]);
  if (!rows.length) throw new WorkspaceError('资料已更新，请刷新后再编辑 / Reload before editing', 409);
  return { config: value, version: version + 1 };
}
