#!/usr/bin/env node
// @ai-native-solutions/fallboot-mcp
// stdio MCP server wrapping the fallboot-sdk. Server-side only exposes what
// makes sense off the browser: manifest lookup, snapshot, hashing, zip building.
// The bundle / verify / storage-estimate primitives are browser-only in the SDK
// so this server documents them as resources for downstream tooling.
//
// MIT · AI-Native Solutions

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ListResourcesRequestSchema,
  ReadResourceRequestSchema
} from '@modelcontextprotocol/sdk/types.js';
import fb from '@ai-native-solutions/fallboot-sdk';

const server = new Server(
  { name: 'fallboot-mcp', version: '1.0.0' },
  { capabilities: { tools: {}, resources: {} } }
);

// ---------- Tools ----------

const TOOLS = [
  {
    name: 'fallboot_load_manifest',
    description: 'Fetch the FallHarbor tool manifest. Falls back to the bundled snapshot when offline.',
    inputSchema: {
      type: 'object',
      properties: {
        url: { type: 'string', description: 'Optional override for the harbor URL' }
      }
    }
  },
  {
    name: 'fallboot_snapshot',
    description: 'Return the bundled FALLBACK_TOOLS snapshot (offline, no network).',
    inputSchema: { type: 'object', properties: {} }
  },
  {
    name: 'fallboot_categories',
    description: 'List distinct categories across a tool set. Uses the harbor manifest if none provided.',
    inputSchema: {
      type: 'object',
      properties: {
        tools: { type: 'array', description: 'Optional tool array; defaults to manifest.' }
      }
    }
  },
  {
    name: 'fallboot_filter',
    description: 'Filter tools by category.',
    inputSchema: {
      type: 'object',
      properties: {
        category: { type: 'string' },
        tools: { type: 'array' }
      },
      required: ['category']
    }
  },
  {
    name: 'fallboot_sha256',
    description: 'SHA-256 hash a string. Used by the SDK verify() step.',
    inputSchema: {
      type: 'object',
      properties: {
        text: { type: 'string' }
      },
      required: ['text']
    }
  },
  {
    name: 'fallboot_make_zip',
    description: 'Build a STORE-method zip from [{name, data}] entries. Returns base64-encoded bytes.',
    inputSchema: {
      type: 'object',
      properties: {
        files: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              data: { type: 'string', description: 'UTF-8 text or base64 (see encoding flag)' },
              encoding: { type: 'string', enum: ['utf8', 'base64'], description: 'default: utf8' }
            },
            required: ['name', 'data']
          }
        }
      },
      required: ['files']
    }
  }
];

server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: TOOLS }));

server.setRequestHandler(CallToolRequestSchema, async (req) => {
  const { name, arguments: args = {} } = req.params;
  try {
    switch (name) {
      case 'fallboot_load_manifest': {
        const r = await fb.loadManifest(args.url);
        return { content: [{ type: 'text', text: JSON.stringify(r, null, 2) }] };
      }
      case 'fallboot_snapshot': {
        return { content: [{ type: 'text', text: JSON.stringify(fb.FALLBACK_TOOLS, null, 2) }] };
      }
      case 'fallboot_categories': {
        const tools = Array.isArray(args.tools) && args.tools.length
          ? args.tools
          : (await fb.loadManifest()).tools;
        return { content: [{ type: 'text', text: JSON.stringify(fb.categories(tools)) }] };
      }
      case 'fallboot_filter': {
        const tools = Array.isArray(args.tools) && args.tools.length
          ? args.tools
          : (await fb.loadManifest()).tools;
        return { content: [{ type: 'text', text: JSON.stringify(fb.filterByCategory(tools, args.category), null, 2) }] };
      }
      case 'fallboot_sha256': {
        const h = await fb.sha256(args.text);
        return { content: [{ type: 'text', text: h }] };
      }
      case 'fallboot_make_zip': {
        const files = args.files.map(f => {
          if (f.encoding === 'base64') {
            return { name: f.name, data: Buffer.from(f.data, 'base64') };
          }
          return { name: f.name, data: f.data };
        });
        const bytes = fb.makeZip(files);
        const buf = bytes instanceof Uint8Array ? bytes : Buffer.from(await bytes.arrayBuffer());
        return {
          content: [{
            type: 'text',
            text: JSON.stringify({
              bytes: buf.length,
              base64: Buffer.from(buf).toString('base64')
            })
          }]
        };
      }
      default:
        return { content: [{ type: 'text', text: `unknown tool: ${name}` }], isError: true };
    }
  } catch (e) {
    return { content: [{ type: 'text', text: `error: ${e.message}` }], isError: true };
  }
});

// ---------- Resources ----------

const RESOURCES = [
  {
    uri: 'fallboot://manifest',
    name: 'FallHarbor manifest',
    description: 'Live tool manifest (network) or bundled snapshot (offline).',
    mimeType: 'application/json'
  },
  {
    uri: 'fallboot://snapshot',
    name: 'FALLBACK_TOOLS snapshot',
    description: 'Bundled tool snapshot — always available.',
    mimeType: 'application/json'
  },
  {
    uri: 'fallboot://readme',
    name: 'FallBoot README',
    description: 'What FallBoot is and how the portable-estate flow works.',
    mimeType: 'text/markdown'
  },
  {
    uri: 'fallboot://boot-txt',
    name: 'BOOT.txt template',
    description: 'The README shipped inside every exported bundle zip.',
    mimeType: 'text/plain'
  }
];

server.setRequestHandler(ListResourcesRequestSchema, async () => ({ resources: RESOURCES }));

server.setRequestHandler(ReadResourceRequestSchema, async (req) => {
  const { uri } = req.params;
  if (uri === 'fallboot://manifest') {
    const r = await fb.loadManifest();
    return { contents: [{ uri, mimeType: 'application/json', text: JSON.stringify(r, null, 2) }] };
  }
  if (uri === 'fallboot://snapshot') {
    return { contents: [{ uri, mimeType: 'application/json', text: JSON.stringify(fb.FALLBACK_TOOLS, null, 2) }] };
  }
  if (uri === 'fallboot://readme') {
    return {
      contents: [{
        uri, mimeType: 'text/markdown', text:
`# FallBoot

Portable estate. One page caches every AI-Native Solutions tool for USB / microSD travel.

- Bundle · pulls every tool into browser Cache Storage
- Verify · SHA-256 against pinned hashes
- Export · STORE-method zip you can drop on Ventoy
- Boot from USB · portable Chromium + FallBoot payload beside the GrapheneOS installer ISO

MIT · AI-Native Solutions
`
      }]
    };
  }
  if (uri === 'fallboot://boot-txt') {
    return {
      contents: [{
        uri, mimeType: 'text/plain', text:
`FallBoot portable estate

Open index.html in a browser (Chromium/Firefox).
First load registers the service worker · then everything runs offline.

For USB-bootable setup see the "Boot from USB" tab in FallBoot.

MIT · AI-Native Solutions
`
      }]
    };
  }
  throw new Error(`unknown resource: ${uri}`);
});

const transport = new StdioServerTransport();
await server.connect(transport);
