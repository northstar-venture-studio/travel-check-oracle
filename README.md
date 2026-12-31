# Travel Check Oracle
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-northstar-venture-studio-travel-check-oracle-b567a54e/badge.svg)](https://www.tensorblock.co/mcp/servers/github-northstar-venture-studio-travel-check-oracle-b567a54e)


**[Also available on Apify](https://apify.com/northstarventurestudio/travel-check-oracle)** — run this tool from Apify Store with a prefilled example, or connect to its MCP server using your Apify account.

Pre-booking checks for travel-booking agents. Travel Check Oracle answers two questions before an agent books:

- **`check_entry_requirements`**: what visa or entry requirement applies for a passport nationality entering a destination (visa-free days, ETA, e-visa, visa on arrival, embassy visa, banned), whether a planned stay exceeds the permitted visit, and the cited official source.
- **`check_layover_feasibility`**: whether a connection is feasible, tight, or infeasible, given the connection length, an airport change, a border crossing, separate tickets, and checked bags. Returns an advisory minimum and recommended connection time.

Every result carries an Ed25519-signed receipt (kid `travelcheck-ed25519-2026-12`).

This repository is the free MIT integration pack: client configuration for Claude and Cursor, a LangChain / x402 example, curl examples, and a receipt verifier. The hosted server is the product; no API key is required for the free tier.

- Live service: https://travelcheck.northstarventurestudio.com
- MCP endpoint (Streamable HTTP): `https://travelcheck.northstarventurestudio.com/mcp`

## Tools and pricing

| Tool | Input | Price |
| --- | --- | --- |
| `check_entry_requirements` | `passport`, `destination`, optional `stay_days` | 10 free calls/day per IP, then $0.005 USDC |
| `check_layover_feasibility` | `arrival_airport`, optional `departure_airport`, `connection_minutes` or `arrival_utc` + `departure_utc`, optional `crosses_border`, `separate_tickets`, `checked_bags` | 10 free calls/day per IP, then $0.005 USDC |

The free tier is shared across both tools and counted per IP per UTC day (IPv6 bucketed by /64). Paid calls settle in USDC on Base via x402 v2.

## Install the MCP server

### Claude Code

```bash
claude mcp add --transport http travel-check-oracle https://travelcheck.northstarventurestudio.com/mcp
```

See [`integrations/claude-mcp`](integrations/claude-mcp/README.md).

### Cursor

Add to `.cursor/mcp.json` (project) or `~/.cursor/mcp.json` (global):

```json
{
  "mcpServers": {
    "travel-check-oracle": {
      "url": "https://travelcheck.northstarventurestudio.com/mcp"
    }
  }
}
```

See [`integrations/cursor-mcp`](integrations/cursor-mcp/README.md).

### VS Code (GitHub Copilot)

Add to `.vscode/mcp.json`:

```json
{
  "servers": {
    "travel-check-oracle": {
      "type": "http",
      "url": "https://travelcheck.northstarventurestudio.com/mcp"
    }
  }
}
```

### Any MCP client

```bash
curl -s https://travelcheck.northstarventurestudio.com/mcp \
  -H 'content-type: application/json' \
  -H 'accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

## HTTP and x402

```bash
# Free tier
curl -s -X POST https://travelcheck.northstarventurestudio.com/v1/check_entry_requirements \
  -H 'content-type: application/json' \
  -d '{"passport":"US","destination":"JP","stay_days":10}'

curl -s -X POST https://travelcheck.northstarventurestudio.com/v1/check_layover_feasibility \
  -H 'content-type: application/json' \
  -d '{"arrival_airport":"JFK","departure_airport":"LGA","connection_minutes":150,"crosses_border":true,"checked_bags":true}'

# After the free tier: HTTP 402 with a PAYMENT-REQUIRED header (x402 v2).
# Retry with a PAYMENT-SIGNATURE header; a settled response includes PAYMENT-RESPONSE.
```

More curl examples: [`integrations/curl`](integrations/curl/README.md). A LangChain tool that reads the x402 payment requirements: [`integrations/langchain-x402`](integrations/langchain-x402/README.md).

## Integration kits

| Kit | Path | What it does |
| --- | --- | --- |
| Claude MCP | [`integrations/claude-mcp`](integrations/claude-mcp/README.md) | Adds the remote MCP server to Claude Code and Claude Desktop. |
| Cursor MCP | [`integrations/cursor-mcp`](integrations/cursor-mcp/README.md) | Adds the remote MCP server to Cursor, with a rule that tells the agent when to call it. |
| LangChain / x402 | [`integrations/langchain-x402`](integrations/langchain-x402/README.md) | LangChain.js tools over the HTTP API that surface x402 payment requirements instead of paying automatically. |
| curl | [`integrations/curl`](integrations/curl/README.md) | Plain HTTP and MCP JSON-RPC examples. |
| Receipt verifier | [`integrations/verify-receipt`](integrations/verify-receipt/README.md) | Verifies Ed25519 receipts against the public JWKS. |

## Verify a receipt

```bash
curl -s -X POST https://travelcheck.northstarventurestudio.com/v1/check_entry_requirements \
  -H 'content-type: application/json' \
  -d '{"passport":"US","destination":"JP"}' > result.json

node integrations/verify-receipt/verify-receipt.mjs result.json https://travelcheck.northstarventurestudio.com/.well-known/travelcheck-jwks.json
```

Exit code 0 means the signature is valid for kid `travelcheck-ed25519-2026-12`.

## Discovery

- Agent discovery: [`/llms.txt`](https://travelcheck.northstarventurestudio.com/llms.txt), [`/.well-known/mcp.json`](https://travelcheck.northstarventurestudio.com/.well-known/mcp.json), [`/.well-known/agent.json`](https://travelcheck.northstarventurestudio.com/.well-known/agent.json), [`/.well-known/agent-card.json`](https://travelcheck.northstarventurestudio.com/.well-known/agent-card.json), [`/openapi.json`](https://travelcheck.northstarventurestudio.com/openapi.json)
- Health: [`/health`](https://travelcheck.northstarventurestudio.com/health)
- Receipt public key: [`/.well-known/travelcheck-jwks.json`](https://travelcheck.northstarventurestudio.com/.well-known/travelcheck-jwks.json)
- Official MCP Registry name: `io.github.northstar-venture-studio/travel-check-oracle`

## Data attribution

- Entry requirements: TravelRequirements.info — Entry Requirements Dataset v1.3.0, AXG Sp. z o.o., https://travelrequirements.info/data/, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The snapshot used by the service was modified on 2026-10-22 (normalized country codes and names, compacted into a lookup matrix).
- Airports: [OurAirports](https://ourairports.com/data/), public domain.
- Layover thresholds are Northstar advisory buffers, not airline, airport, or IATA minimum connection times.

Results are advisory snapshots, not legal advice and not a government determination. Entry rules change without notice; verify with the destination authority before travel.

## License

The integration pack in this repository is MIT licensed. See [LICENSE](LICENSE). The underlying entry-requirements dataset remains CC BY 4.0 as attributed above.
