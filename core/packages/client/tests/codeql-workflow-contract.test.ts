import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');

function readWorkflow(name: string): string {
  return readFileSync(resolve(REPO_ROOT, '.github', 'workflows', name), 'utf8');
}

describe('CodeQL workflow performance and scope guard', () => {
  it('keeps ample timeout headroom and excludes vendored/generated/test/data noise without breaking TS config resolution', () => {
    const workflow = readWorkflow('codeql.yml');
    const timeoutMatch = workflow.match(/^\s*timeout-minutes:\s*(\d+)/m);
    expect(timeoutMatch).not.toBeNull();
    expect(Number(timeoutMatch?.[1])).toBeGreaterThanOrEqual(60);

    // Must not use [lang] character-class globs in YAML paths or CodeQL paths-ignore.
    expect(workflow).not.toContain('[lang]');

    // Must never globally ignore JSON so package.json and tsconfig.json remain visible.
    expect(workflow).not.toMatch(/['"]?\*\*\/\*\.json['"]?/);

    for (const requiredIgnore of [
      'core/packages/client/public/yubi-gui',
      'core/packages/client/public/ffmpeg',
      'core/packages/client/public/analyze-worker',
      'core/packages/client/public/cubeopt',
      'core/packages/client/public/assets',
      'core/packages/client/public/scramble_module.js',
      'core/apps/mobile/ios',
      'core/apps/mobile/android',
      '**/tests/**',
      '**/generated/**',
      '**/_data/**',
    ]) {
      expect(workflow, `missing paths-ignore entry: ${requiredIgnore}`).toContain(requiredIgnore);
    }

    // Automated history.json commits should not trigger a full push scan.
    expect(workflow).toContain(
      "'!core/packages/client/app/*/dev/architecture/_components/code-history/history.json'",
    );
  });
});

describe('Update Upcoming Comps city-translation notification contract', () => {
  it('uses deduplicated drift-issue alerts instead of failing unrelated main commits', () => {
    const workflow = readWorkflow('update_upcoming.yml');
    expect(workflow).toMatch(/issues:\s*write/);
    expect(workflow).toContain('node --test core/scripts/drift-issue.test.mts');
    expect(workflow).toContain('scripts/city-localize-check.mts');
    expect(workflow).toContain('node scripts/drift-issue.mts city-localize-drift');
    expect(workflow).not.toContain('gh issue create');
    expect(workflow).not.toContain('gh issue comment');
  });
});
