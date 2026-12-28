# Receipt verifier

Zero-dependency Node.js (>= 18.4) helper that checks the Ed25519 signature on a Travel Check Oracle result against the public JWKS (kid `travelcheck-ed25519-2026-12`).

```bash
curl -s -X POST https://travelcheck.northstarventurestudio.com/v1/check_layover_feasibility \
  -H 'content-type: application/json' \
  -d '{"arrival_airport":"JFK","departure_airport":"LGA","connection_minutes":150,"crosses_border":true}' > result.json

node verify-receipt.mjs result.json
```

If no JWKS is given, the verifier fetches `https://travelcheck.northstarventurestudio.com/.well-known/travelcheck-jwks.json`. You can pass a JWKS file or URL as the second argument.

Output is JSON, for example `{"valid":true,"kid":"travelcheck-ed25519-2026-12"}`. Exit code 0 means valid, 1 means invalid or unverifiable, and 2 means a usage or input error.

The signature covers the canonical, key-sorted JSON of the result without its `receipt`, plus `receipt_id`, `receipt_kid`, and `issued_at` taken from the receipt.
