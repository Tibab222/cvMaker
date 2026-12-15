// Stages the MCP bridge as an MCP Bundle in dist-mcp/mcpb, for `mcpb pack` (npm run build:mcpb).
// Claude Desktop installs the .mcpb with a double click and runs it with the Node it ships with.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
const dir = 'dist-mcp/mcpb';

const manifest = {
  manifest_version: '0.3',
  name: 'cvmaker',
  display_name: 'CV Maker',
  version,
  description: 'Your local job search in Claude: profile, applications, job offers and tailored resumes.',
  long_description:
    'Connects Claude to CV Maker, a free desktop app that keeps your job search on your computer. ' +
    'Claude reads your profile and application pipeline, ranks saved offers against your experience, ' +
    'records applications and drafts tailored resumes for you to review. ' +
    'The tools work while CV Maker is open with a profile loaded: get it at https://github.com/Tibab222/cvMaker#get-started.',
  author: { name: 'Tibab222', url: 'https://github.com/Tibab222' },
  homepage: 'https://github.com/Tibab222/cvMaker',
  documentation: 'https://github.com/Tibab222/cvMaker/blob/main/docs/mcp.md',
  support: 'https://github.com/Tibab222/cvMaker/issues',
  repository: { type: 'git', url: 'https://github.com/Tibab222/cvMaker' },
  license: 'MIT',
  icon: 'icon.png',
  keywords: ['job search', 'resume', 'cv', 'job applications', 'career', 'local-first'],
  server: {
    type: 'node',
    entry_point: 'server/cvmaker-mcp.mjs',
    mcp_config: { command: 'node', args: ['${__dirname}/server/cvmaker-mcp.mjs'] },
  },
  // the tools follow what the app publishes and the permissions set in it
  tools_generated: true,
  prompts_generated: true,
  compatibility: { platforms: ['darwin', 'win32', 'linux'], runtimes: { node: '>=20.0.0' } },
};

rmSync(dir, { recursive: true, force: true });
mkdirSync(`${dir}/server`, { recursive: true });
cpSync('dist-mcp/cvmaker-mcp.mjs', `${dir}/server/cvmaker-mcp.mjs`);
cpSync('assets/logo.png', `${dir}/icon.png`);
writeFileSync(`${dir}/manifest.json`, `${JSON.stringify(manifest, null, 2)}\n`);
