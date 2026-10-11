import path from 'node:path';

export const REPO_ROOT = path.resolve(__dirname, '..');

// RENTAL_LOCAL_DIR points state and secrets somewhere other than the repo's
// local/. The container sets it to its mount point; laptop runs leave it unset.
export const LOCAL_DIR = process.env.RENTAL_LOCAL_DIR
  ? path.resolve(process.env.RENTAL_LOCAL_DIR)
  : path.join(REPO_ROOT, 'local');
export const STATE_FILE = path.join(LOCAL_DIR, 'state.json');
export const ENV_FILE = path.join(LOCAL_DIR, '.env');
