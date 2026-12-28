// Intent (ADR-0011): RENTAL_LOCAL_DIR moves state and secrets out of the repo,
// and laptop runs that leave it unset keep using local/.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';

// src/paths reads the variable once, at import, so each case loads it afresh.
function loadPaths(localDir?: string): typeof import('../src/paths') {
  if (localDir === undefined) delete process.env.RENTAL_LOCAL_DIR;
  else process.env.RENTAL_LOCAL_DIR = localDir;
  delete require.cache[require.resolve('../src/paths')];
  return require('../src/paths');
}

test('RENTAL_LOCAL_DIR holds the state file and the secrets file', () => {
  const paths = loadPaths('/data');

  assert.equal(paths.STATE_FILE, path.resolve('/data/state.json'));
  assert.equal(paths.ENV_FILE, path.resolve('/data/.env'));
});

test('without RENTAL_LOCAL_DIR, state and secrets stay in the repo local/', () => {
  const paths = loadPaths();

  assert.equal(paths.STATE_FILE, path.join(__dirname, '..', 'local', 'state.json'));
  assert.equal(paths.ENV_FILE, path.join(__dirname, '..', 'local', '.env'));
});
