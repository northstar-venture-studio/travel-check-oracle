# curl examples

Base URL: `https://travelcheck.northstarventurestudio.com`

## Health and discovery

```bash
curl -s https://travelcheck.northstarventurestudio.com/health
curl -s https://travelcheck.northstarventurestudio.com/llms.txt
curl -s https://travelcheck.northstarventurestudio.com/v1/tools
curl -s https://travelcheck.northstarventurestudio.com/.well-known/travelcheck-jwks.json
```

## Entry requirements

```bash
curl -s -X POST https://travelcheck.northstarventurestudio.com/v1/check_entry_requirements \
  -H 'content-type: application/json' \
  -d '{"passport":"US","destination":"JP","stay_days":10}'
```

`passport` and `destination` accept ISO 3166-1 alpha-2, alpha-3, or the English country name.

## Layover feasibility

```bash
curl -s -X POST https://travelcheck.northstarventurestudio.com/v1/check_layover_feasibility \
  -H 'content-type: application/json' \
  -d '{"arrival_airport":"JFK","departure_airport":"LGA","connection_minutes":150,"crosses_border":true,"checked_bags":true}'

# Or with UTC timestamps instead of connection_minutes
curl -s -X POST https://travelcheck.northstarventurestudio.com/v1/check_layover_feasibility \
  -H 'content-type: application/json' \
  -d '{"arrival_airport":"LHR","departure_airport":"LHR","arrival_utc":"2027-03-01T10:00:00Z","departure_utc":"2027-03-01T12:30:00Z","crosses_border":true}'
```

## MCP over JSON-RPC

```bash
curl -s https://travelcheck.northstarventurestudio.com/mcp \
  -H 'content-type: application/json' \
  -H 'accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"curl","version":"1.0"}}}'

curl -s https://travelcheck.northstarventurestudio.com/mcp \
  -H 'content-type: application/json' \
  -H 'accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"check_entry_requirements","arguments":{"passport":"US","destination":"JP","stay_days":10}}}'
```

## Paid calls (x402 v2)

Each tool is free for 10 calls/day per IP (shared across both tools), then costs $0.005 USDC on Base. Show the payment requirements without paying:

```bash
curl -s -i -X POST https://travelcheck.northstarventurestudio.com/v1/check_entry_requirements \
  -H 'content-type: application/json' \
  -d '{"passport":"US","destination":"JP"}'
```

Once the free tier is used, the response is HTTP 402 with a `PAYMENT-REQUIRED` header. A paying client retries with a `PAYMENT-SIGNATURE` header, and a settled response includes `PAYMENT-RESPONSE`.
