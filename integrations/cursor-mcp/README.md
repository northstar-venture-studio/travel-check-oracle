# Cursor MCP setup

Endpoint (Streamable HTTP, no API key for the free tier): `https://travelcheck.northstarventurestudio.com/mcp`

## Add the server

Add to `.cursor/mcp.json` (project) or `~/.cursor/mcp.json` (global). A copy is in [`mcp.snippet.json`](mcp.snippet.json).

```json
{
  "mcpServers": {
    "travel-check-oracle": {
      "url": "https://travelcheck.northstarventurestudio.com/mcp"
    }
  }
}
```

Then open Cursor Settings, MCP, and confirm `travel-check-oracle` shows its two tools.

## Optional rule

Copy [`travelcheck.mdc`](travelcheck.mdc) to `.cursor/rules/travelcheck.mdc` so the agent checks entry requirements and layovers before it recommends or books an itinerary.

## Tools

- `check_entry_requirements` — `passport`, `destination`, optional `stay_days`
- `check_layover_feasibility` — `arrival_airport`, optional `departure_airport`, `connection_minutes` or `arrival_utc` + `departure_utc`, optional `crosses_border`, `separate_tickets`, `checked_bags`

Free tier: 10 calls/day per IP across both tools, then $0.005 USDC per call via x402 on Base.
