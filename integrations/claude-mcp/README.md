# Claude MCP setup

Travel Check Oracle is a remote Streamable HTTP MCP server. No API key is needed for the free tier (10 calls/day per IP across both tools, then $0.005 USDC per call via x402 on Base).

Endpoint: `https://travelcheck.northstarventurestudio.com/mcp`

## Claude Code

```bash
claude mcp add --transport http travel-check-oracle https://travelcheck.northstarventurestudio.com/mcp
claude mcp list
```

## Claude Desktop

Add to `claude_desktop_config.json` (Settings, Developer, Edit Config). Claude Desktop connects to remote servers through `mcp-remote`:

```json
{
  "mcpServers": {
    "travel-check-oracle": {
      "command": "npx",
      "args": ["-y", "mcp-remote", "https://travelcheck.northstarventurestudio.com/mcp"]
    }
  }
}
```

Restart Claude Desktop after saving.

## Tools

- `check_entry_requirements` — `{ "passport": "US", "destination": "JP", "stay_days": 10 }`
- `check_layover_feasibility` — `{ "arrival_airport": "JFK", "departure_airport": "LGA", "connection_minutes": 150, "crosses_border": true, "checked_bags": true }`

Ask, for example: "Before booking, check whether a US passport holder needs a visa for Japan for a 10-day stay."

Each result includes an Ed25519-signed receipt. Verify it with [`../verify-receipt`](../verify-receipt/README.md).
