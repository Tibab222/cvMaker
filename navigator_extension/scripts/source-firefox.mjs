// Packs the extension's committed sources for Mozilla's review of a listed version (npm run source:firefox).
// The add-on is bundled by Vite, so reviewers rebuild it from these files (see "Building from source" in FIREFOX.md).
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const SOURCE_ZIP = 'dist/source/cvmaker-extension-source.zip';

export function packSources() {
  // the archive holds the last commit: uncommitted edits would be in the build but not in the sources
  if (execFileSync('git', ['status', '--porcelain', '--', '.'], { encoding: 'utf8' }).trim()) {
    throw new Error('navigator_extension has uncommitted changes: commit them first, so the sources match the build.');
  }
  mkdirSync('dist/source', { recursive: true });
  // from the repository root: in a subfolder, git archive looks for the folder inside itself
  const root = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
  execFileSync('git', ['archive', '--format=zip', `--output=${resolve(SOURCE_ZIP)}`, 'HEAD:navigator_extension'], { cwd: root });
  return SOURCE_ZIP;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    console.log(packSources());
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
