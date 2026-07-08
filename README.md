# @ai-native-solutions/fallboot-mcp

Model Context Protocol server for [FallBoot](https://sjgant80-hub.github.io/fallboot/) — expose the portable-estate primitives to any MCP host (Claude Code, Claude Desktop, custom agents).

MIT · stdio transport · wraps `@ai-native-solutions/fallboot-sdk`.

## Install

```bash
npm install -g @ai-native-solutions/fallboot-mcp
```

## Add to Claude Code

```bash
claude mcp add fallboot -- npx -y @ai-native-solutions/fallboot-mcp
```

Or manually, in your MCP config:

```json
{
  "mcpServers": {
    "fallboot": {
      "command": "npx",
      "args": ["-y", "@ai-native-solutions/fallboot-mcp"]
    }
  }
}
```

Restart the MCP host so it re-reads the config.

## Tools

| Tool | Purpose |
| --- | --- |
| `fallboot_load_manifest` | Fetch the FallHarbor manifest (falls back to snapshot offline). |
| `fallboot_snapshot` | Return the bundled `FALLBACK_TOOLS` snapshot. |
| `fallboot_categories` | List distinct categories across a tool set. |
| `fallboot_filter` | Filter tools by category. |
| `fallboot_sha256` | SHA-256 hash a string (used by verify). |
| `fallboot_make_zip` | Build a STORE-method zip from `[{name, data, encoding?}]`; returns bytes as base64. |

The browser-only primitives from the SDK (`bundle`, `verify`, `storageEstimate`, `purgeCache`) aren't exposed as tools — they need `window.caches` and `navigator.storage`. Point browser hosts at the SDK directly. Documented here as `fallboot://readme` for context.

## Resources

| URI | What it is |
| --- | --- |
| `fallboot://manifest` | Live FallHarbor manifest (network or snapshot). |
| `fallboot://snapshot` | Bundled tool snapshot. |
| `fallboot://readme` | FallBoot README. |
| `fallboot://boot-txt` | The BOOT.txt shipped inside every exported bundle. |

## Local run

```bash
npx @ai-native-solutions/fallboot-mcp
# stdio server on stdin/stdout · pipe MCP-protocol JSON-RPC frames in
```

## License

MIT · AI-Native Solutions.
