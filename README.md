# Pluck MCP + x402 Starter

A minimal, runnable starter for building on [Pluck](https://plucklive.com) —
interactive 9:16 AI shopping hosts for Shopify / TikTok Shop sellers, exposed as
16 pay-per-call APIs ([x402 v2](https://plucklive.com/agents) on Base USDC,
$0.002–$0.05/call) plus an official Streamable HTTP MCP server.

Built as an open-source example for a Pluck Taskmarket bounty.

## What Pluck exposes

| Surface | URL | Notes |
|---|---|---|
| MCP server | `https://plucklive.com/api/mcp` | Official server (`com.plucklive/pluck`), Streamable HTTP. GET returns `405` (POST-only) — verified live 2026-12-09. |
| Free preview mirrors | `https://plucklive.com/api/v1/*` | Same shapes as the paid endpoints, free quota (header `X-Pluck-Free-Remaining`). No key needed. |
| Paid x402 endpoints | `https://plucklive.com/api/x402/*` | Return HTTP `402 Payment Required` with an x402 v2 challenge unless paid (Base USDC) or a `x-pluck-key` header is sent. |
| Product / agents pages | https://plucklive.com · https://plucklive.com/agents | Pricing: $0 Free, $5 Single Drop Pro (one-time), $19 Creator Pack, $29/mo Starter. |

## Quickstart — MCP (Claude Code / Cursor)

```bash
claude mcp add --transport http pluck https://plucklive.com/api/mcp
```

Or add to your MCP client config (see [`mcp.json`](./mcp.json)):

```json
{
  "mcpServers": {
    "pluck": { "url": "https://plucklive.com/api/mcp", "transport": "http" }
  }
}
```

## Quickstart — free preview APIs (no key)

```bash
node scripts/pluck-preview.mjs
```

This calls the free `/api/v1/*` preview mirrors (domain intel, email verify,
GitHub repo) and prints the JSON it gets back. Real outputs captured live on
2026-12-09 are in [`samples/`](./samples/).

Sample output (domain intel, live):

```json
{"domain":"plucklive.com","httpsReachable":true,"httpStatus":200,"finalUrl":"https://plucklive.com/","serverHeader":"Vercel","dnsProvider":"1-you.njalla.no","aRecords":["76.76.21.21"],"mxRecords":["mail.plucklive.com"],"securityScore":50,"latencyMs":76}
```

## The x402 paywall, live

Calling a paid endpoint without payment returns `402` with a machine-readable
challenge (`Payment-Required` header, x402 v2). Decode it:

```bash
curl -si "https://plucklive.com/api/x402/domain-intel?domain=plucklive.com" | head -20
```

Decoded challenge (full JSON in
[`samples/x402-402-challenge-domain-intel.json`](./samples/x402-402-challenge-domain-intel.json)):

- `accepts[0].amount`: `"2000"` (= $0.002 USDC, 6 decimals)
- `accepts[0].network`: `"eip155:8453"` (Base)
- `accepts[0].asset`: USDC on Base (`0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913`)
- `resource.description`: "Deterministic domain intelligence: DNS A/MX/NS, SPF/DMARC records, DNS provider & live HTTPS headers ($0.002 Base USDC)"

Pay it with any x402 client (e.g. `x402-fetch` + viem) and retry with the
`X-Payment-Response` header; or send a `$5 Pro` key via `x-pluck-key`.

## Honest notes (tested 2026-12-09)

- **What works well:** the free `/api/v1/*` previews return real, useful JSON
  with no signup; the 402 challenge is standards-compliant x402 v2 and
  self-describing; the hook scorer and AI host are genuinely free to try on
  the site.
- **Rough edges:** the `/api/v1/*` free quota is small (a handful of calls per
  window — the `X-Pluck-Free-Remaining` header counted down); the MCP
  handshake is a stateful SSE stream, so a plain `curl` POST hangs waiting for
  the stream — use a real MCP client, not curl; some `/api/v1/*` paths that
  don't exist return the site HTML instead of a JSON 404, so check
  `Content-Type` before parsing.
- **Where Arcads / Creatify still win:** multi-avatar ad variations and
  bulk static UGC rendering. Where Pluck wins: 24/7 live buyer Q&A against
  grounded Shopify specs, and the $5 one-time price.

## Files

- `scripts/pluck-preview.mjs` — dependency-free Node script (Node ≥ 18) hitting the free previews + the 402 challenge.
- `samples/` — real JSON captured live from plucklive.com on 2026-12-09.
- `mcp.json` — MCP client config snippet.

## License

MIT — see [LICENSE](./LICENSE).
