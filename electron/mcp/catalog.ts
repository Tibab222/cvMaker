import { describeMcp } from './core/registry';
import { MCP_INSTRUCTIONS } from './instructions';
import { MCP_PROMPTS } from './prompts';
import { MCP_TOOLS } from './tools';

/**
 * Every tool and prompt, whatever the user allows: what the bridge lists before the app has ever run on this computer.
 * Built into the bridge, so it needs nothing but Node's built-in modules.
 */
export const MCP_CATALOG = describeMcp(MCP_INSTRUCTIONS, MCP_TOOLS, MCP_PROMPTS);
