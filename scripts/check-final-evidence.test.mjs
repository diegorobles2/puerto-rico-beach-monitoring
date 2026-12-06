import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const source = fileURLToPath(new URL('../', import.meta.url));
const historicalLock = 'project-site/public/evidence/fidelity/2026-11-29/inputs/backend/package-lock.json';

function fixture(t) {
  const root = mkdtempSync(resolve(tmpdir(), 'capstone-retained-evidence-'));
  assert(root.startsWith(resolve(tmpdir(), 'capstone-retained-evidence-')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(resolve(root, 'scripts'));
  cpSync(resolve(source, 'scripts/check-final-evidence.mjs'), resolve(root, 'scripts/check-final-evidence.mjs'));
  cpSync(resolve(source, 'project-site/public/evidence'), resolve(root, 'project-site/public/evidence'), { recursive: true });
  return { root, run: () => spawnSync(process.execPath, [resolve(root, 'scripts/check-final-evidence.mjs')], { encoding: 'utf8' }) };
}

test('current dependency changes do not invalidate historical measurements', t => {
  const { root, run } = fixture(t);
  mkdirSync(resolve(root, 'backend'));
  writeFileSync(resolve(root, 'backend/package-lock.json'), '{"updatedDependency":"patched"}\n');
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /321 matching fields/);
});

test('tampering with a historical dependency snapshot still fails verification', t => {
  const { root, run } = fixture(t);
  const path = resolve(root, historicalLock);
  writeFileSync(path, readFileSync(path, 'utf8') + '\n');
  const result = run();
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Historical input changed: backend\/package-lock.json/);
});

test('a missing historical input cannot silently bypass verification', t => {
  const { root, run } = fixture(t);
  unlinkSync(resolve(root, historicalLock));
  const result = run();
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /ENOENT/);
});
