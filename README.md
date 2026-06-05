# Feed Hub

A multi-tenant Bluesky feed server that consolidates multiple bot feed generators into a single HTTP server. Built on [propter-bsky-kit](https://github.com/PropterMalone/propter-bsky-kit)'s `createFeedHub`.

## Concept

Each Bluesky bot that publishes a custom feed needs a feed generator server. Running a separate server per bot wastes resources. Feed Hub hosts all of them behind one port, routing requests by feed rkey prefix.

This is a reference implementation — it runs my own bots. If you want help setting up something similar, feel free to reach out.

## Current Tenants

| Tenant | Game | Type |
|--------|------|------|
| [Skeetwolf](https://bsky.app/profile/skeetwolf.bsky.social) | Werewolf | Feed (SQLite-backed) |
| [YourStalwartAlly](https://bsky.app/profile/yourstalwartally.bsky.social) | Diplomacy | Feed (SQLite-backed) |
| [Autogolpe](https://bsky.app/profile/autogulp.bsky.social) | Coup | FAQ-only |
| [3CBlue](https://bsky.app/profile/3cblue.bsky.social) | Three Card Blind | FAQ-only |

Feed tenants have a SQLite database (populated by their respective bots) that the hub reads from. FAQ-only tenants just serve a static FAQ page and participate in the `did.json` / `describeFeedGenerator` responses.

## Architecture

```
src/
  main.ts              — Entry point, wires tenants + starts hub
  tenants/
    skeetwolf.ts       — Opens skeetwolf.db, creates feed handler
    ysa.ts             — Opens yourstaunchally.db, creates feed handler
    autogolpe.ts       — FAQ-only
    3cb.ts             — FAQ-only
faq/                   — Static HTML for each tenant's FAQ page
```

## Endpoints

| Route | Behavior |
|-------|----------|
| `GET /` | Health check |
| `GET /faq` | Index linking all tenant FAQs |
| `GET /{tenant}/faq` | Tenant-specific FAQ |
| `GET /.well-known/did.json` | did:web document |
| `GET /xrpc/app.bsky.feed.getFeedSkeleton` | Routes to tenant by rkey prefix |
| `GET /xrpc/app.bsky.feed.describeFeedGenerator` | Aggregates all tenant feeds |

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `HUB_PORT` | HTTP port | `3010` |
| `HUB_HOSTNAME` | Hostname for did:web | `malone.taildf301e.ts.net` |
| `SKEETWOLF_DB` | Path to skeetwolf SQLite DB | — |
| `SKEETWOLF_PUBLISHER_DID` | did:plc for skeetwolf feed URIs | — |
| `YSA_DB` | Path to YSA SQLite DB | — |
| `YSA_PUBLISHER_DID` | did:plc for YSA feed URIs | — |

Copy `.env.systemd.example` to `.env.systemd` and fill in your values.

## Setup

```bash
npm install
npm run build
npm run start
```

Deployed as a systemd user unit behind [Tailscale Funnel](https://tailscale.com/kb/1223/funnel).

## License

MIT
