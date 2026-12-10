// Runs the database tests (*.db.test.ts) with Electron's Node: native modules (better-sqlite3) are built for it, not for Node.
import { spawnSync } from 'child_process';
import electron from 'electron';

const result = spawnSync(electron, ['node_modules/vitest/vitest.mjs', 'run', '--project', 'database', '--passWithNoTests', ...process.argv.slice(2)], {
  stdio: 'inherit',
  env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' },
});
process.exit(result.status ?? 1);
