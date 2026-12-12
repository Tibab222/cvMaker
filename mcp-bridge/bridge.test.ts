import { spawn, type ChildProcessWithoutNullStreams } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import readline from 'readline';
import { build } from 'esbuild';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { MCP_CATALOG } from '../electron/mcp/catalog';
import type { McpConnection } from '../shared/mcp.types';

// the bundle users run, built like `npm run build:mcp`: it must need nothing but Node
let dir = '';
let bundle = '';

beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cvmaker-bridge-'));
  bundle = path.join(dir, 'cvmaker-mcp.mjs');
  await build({ entryPoints: [path.join(__dirname, 'cvmaker-mcp.ts')], bundle: true, platform: 'node', format: 'esm', target: 'node20', outfile: bundle, logLevel: 'silent' });
});

afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

function startBridge(connectionFile: string) {
  const child: ChildProcessWithoutNullStreams = spawn(process.execPath, [bundle], { env: { ...process.env, ELECTRON_RUN_AS_NODE: '1', CVMAKER_MCP_FILE: connectionFile } });
  const pending = new Map<number, (result: Record<string, unknown>) => void>();
  readline.createInterface({ input: child.stdout }).on('line', (line) => {
    const message = JSON.parse(line) as { id?: number; result: Record<string, unknown> };
    if (message.id !== undefined) pending.get(message.id)?.(message.result);
  });
  let nextId = 1;
  const request = (method: string, params: object = {}) => new Promise<Record<string, unknown>>((resolve) => {
    const id = nextId++;
    pending.set(id, resolve);
    child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`);
  });
  return { request, stop: () => child.kill() };
}

describe('MCP bridge before CV Maker has ever run', () => {
  it('lists every tool and prompt, and says where to get the app', async () => {
    const bridge = startBridge(path.join(dir, 'missing', 'mcp.json'));
    try {
      const init = await bridge.request('initialize', { protocolVersion: '2025-06-18' });
      expect(init.instructions).toContain('https://github.com/Tibab222/cvMaker');

      const { tools } = await bridge.request('tools/list') as { tools: { name: string }[] };
      expect(tools.map((tool) => tool.name)).toEqual(MCP_CATALOG.tools.map((tool) => tool.name));
      expect(tools.length).toBeGreaterThan(0);
      const { prompts } = await bridge.request('prompts/list') as { prompts: unknown[] };
      expect(prompts).toHaveLength(MCP_CATALOG.prompts.length);

      const call = await bridge.request('tools/call', { name: 'profile_overview', arguments: {} }) as { isError: boolean; content: { text: string }[] };
      expect(call.isError).toBe(true);
      expect(call.content[0].text).toContain('install it from https://github.com/Tibab222/cvMaker');
    } finally {
      bridge.stop();
    }
  });
});

describe('MCP bridge once CV Maker has run', () => {
  it('lists only what the app published', async () => {
    const file = path.join(dir, 'mcp.json');
    const connection: McpConnection = {
      url: 'http://127.0.0.1:9',
      token: 'test',
      updatedAt: new Date().toISOString(),
      manifest: { ...MCP_CATALOG, instructions: 'From the app.', tools: MCP_CATALOG.tools.slice(0, 1), prompts: [] },
    };
    fs.writeFileSync(file, JSON.stringify(connection));
    const bridge = startBridge(file);
    try {
      const init = await bridge.request('initialize');
      expect(init.instructions).toBe('From the app.');
      const { tools } = await bridge.request('tools/list') as { tools: { name: string }[] };
      expect(tools.map((tool) => tool.name)).toEqual([MCP_CATALOG.tools[0].name]);
      const { prompts } = await bridge.request('prompts/list') as { prompts: unknown[] };
      expect(prompts).toEqual([]);
    } finally {
      bridge.stop();
    }
  });
});
