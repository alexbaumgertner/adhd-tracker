// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const CORE = fileURLToPath(new URL('../../src/core/', import.meta.url));
const files = readdirSync(CORE, { recursive: true, encoding: 'utf8' }).filter((f) => /\.[cm]?[jt]sx?$/.test(f));

describe('the folder app/src/core/', () => {
  it('has files', () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it.each(files)('%s uses no document, window or localStorage', (file) => {
    const code = readFileSync(join(CORE, file), 'utf8');
    expect(code).not.toMatch(/\b(document|window|localStorage)\b/);
  });

  it.each(files)('%s imports no React', (file) => {
    const code = readFileSync(join(CORE, file), 'utf8');
    expect(code).not.toMatch(/from\s+['"]react/);
  });
});
