#!/usr/bin/env node
// fallboot-mcp · MCP stdio server wrapping fallboot-sdk · MIT · AI-Native Solutions
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';

const server = new Server({ name: 'fallboot-mcp', version: '1.0.0' }, { capabilities: { tools: {} } });

const TOOLS = [
  {
    name: 'fallboot_load_manifest',
    description: 'loadManifest · from fallboot-sdk',
    inputSchema: { type: 'object', properties: {} },
    handler: async (args) => {
      const { loadManifest } = await import('@ai-native-solutions/fallboot-sdk');
      return typeof loadManifest === 'function' ? await loadManifest(args) : { error: 'loadManifest not callable' };
    }
  },
  {
    name: 'fallboot_render_tools',
    description: 'renderTools · from fallboot-sdk',
    inputSchema: { type: 'object', properties: {} },
    handler: async (args) => {
      const { renderTools } = await import('@ai-native-solutions/fallboot-sdk');
      return typeof renderTools === 'function' ? await renderTools(args) : { error: 'renderTools not callable' };
    }
  },
  {
    name: 'fallboot_bundle',
    description: 'bundle · from fallboot-sdk',
    inputSchema: { type: 'object', properties: {} },
    handler: async (args) => {
      const { bundle } = await import('@ai-native-solutions/fallboot-sdk');
      return typeof bundle === 'function' ? await bundle(args) : { error: 'bundle not callable' };
    }
  },
  {
    name: 'fallboot_sha256',
    description: 'sha256 · from fallboot-sdk',
    inputSchema: { type: 'object', properties: {} },
    handler: async (args) => {
      const { sha256 } = await import('@ai-native-solutions/fallboot-sdk');
      return typeof sha256 === 'function' ? await sha256(args) : { error: 'sha256 not callable' };
    }
  },
  {
    name: 'fallboot_verify',
    description: 'verify · from fallboot-sdk',
    inputSchema: { type: 'object', properties: {} },
    handler: async (args) => {
      const { verify } = await import('@ai-native-solutions/fallboot-sdk');
      return typeof verify === 'function' ? await verify(args) : { error: 'verify not callable' };
    }
  },
  {
    name: 'fallboot_update_storage',
    description: 'updateStorage · from fallboot-sdk',
    inputSchema: { type: 'object', properties: {} },
    handler: async (args) => {
      const { updateStorage } = await import('@ai-native-solutions/fallboot-sdk');
      return typeof updateStorage === 'function' ? await updateStorage(args) : { error: 'updateStorage not callable' };
    }
  }
];

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: TOOLS.map(({ handler, ...rest }) => rest)
}));

server.setRequestHandler(CallToolRequestSchema, async (req) => {
  const t = TOOLS.find(x => x.name === req.params.name);
  if (!t) throw new Error('unknown tool: ' + req.params.name);
  const result = await t.handler(req.params.arguments || {});
  return { content: [{ type: 'text', text: JSON.stringify(result) }] };
});

await server.connect(new StdioServerTransport());
console.error('fallboot-mcp v1.0.0 · stdio ready');
