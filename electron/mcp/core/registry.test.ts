import { describe, expect, it } from 'vitest';
import { allMcpPermissions, type McpPermissions } from '../../../shared/mcp.types';
import type { McpDeps } from './deps';
import { McpRegistry } from './registry';
import { ToolError, type ToolDef } from './types';

const echo: ToolDef = {
  name: 'echo',
  title: 'Echo',
  description: 'Returns its text.',
  inputSchema: { type: 'object', properties: { text: { type: 'string' } } },
  annotations: { readOnlyHint: true, openWorldHint: false },
  permissions: ['profile_read'],
  run: async (args) => {
    const text = args.string('text');
    if (!text) throw new ToolError('text is required');
    return text;
  },
};

// Tools only reach the app through McpDeps, so a test passes just what the code under test uses.
function registryWith(permissions: Partial<McpPermissions> = {}): McpRegistry {
  const deps = { permissions: () => ({ ...allMcpPermissions(true), ...permissions }) } as unknown as McpDeps;
  return new McpRegistry(deps, 'Test instructions', [echo]);
}

describe('McpRegistry', () => {
  it('lists and runs an allowed tool', async () => {
    const registry = registryWith();

    expect(registry.manifest().tools.map((tool) => tool.name)).toEqual(['echo']);
    expect(await registry.call('echo', { text: 'hello' })).toEqual({ text: 'hello', isError: false });
  });

  it('turns a ToolError into an error the model can read', async () => {
    expect(await registryWith().call('echo', {})).toEqual({ text: 'text is required', isError: true });
  });

  it('answers an error for an unknown tool', async () => {
    const result = await registryWith().call('nope', {});

    expect(result.isError).toBe(true);
    expect(result.text).toContain('Unknown tool');
  });

  describe('when the user turned a permission off', () => {
    it('hides the tool from the manifest', () => {
      expect(registryWith({ profile_read: false }).manifest().tools).toEqual([]);
    });

    it('refuses a call anyway', async () => {
      const result = await registryWith({ profile_read: false }).call('echo', { text: 'hello' });

      expect(result.isError).toBe(true);
      expect(result.text).toContain('Profile · read');
    });
  });
});
