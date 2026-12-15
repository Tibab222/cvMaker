// Signs dist/firefox with Mozilla. The keys come from .env or the shell: WEB_EXT_API_KEY and WEB_EXT_API_SECRET
// (see FIREFOX.md). Unlisted by default; --listed sends the version to addons.mozilla.org for review, with its sources.
import { spawnSync } from 'node:child_process';
import { packSources } from './source-firefox.mjs';

if (!process.env.WEB_EXT_API_KEY || !process.env.WEB_EXT_API_SECRET) {
  console.error('Missing WEB_EXT_API_KEY or WEB_EXT_API_SECRET: put them in navigator_extension/.env (see FIREFOX.md).');
  process.exit(1);
}

const listed = process.argv.includes('--listed');
const args = ['web-ext@10', 'sign', '--source-dir', 'dist/firefox', '--artifacts-dir', 'dist/signed', '--channel', listed ? 'listed' : 'unlisted'];
if (listed) {
  try {
    // a listed version is signed once Mozilla approves it: nothing to wait for here
    args.push('--upload-source-code', packSources(), '--approval-timeout', '0');
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}

const run = spawnSync('npx', args, { stdio: 'inherit', shell: process.platform === 'win32' });
process.exit(run.status ?? 1);
