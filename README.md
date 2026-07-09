# ⚡ swearstr

A Nostr bot that monitors the network for profanity, publicly shames offenders, and demands they zap [OpenSats](https://opensats.org) as penance.

Only targets users who have zapped in the last 5 days — proving they have a Lightning wallet and can pay up.

## Origin

Inspired by [Coinjoined Chris ⚡ (@coinjoined)](https://x.com/coinjoined/status/2075200729317355978)

## How It Works

1. Subscribes to all text notes (kind 1) across Nostr relays
2. Detects profanity using transformer-based matching (handles leetspeak, unicode obfuscation, etc.)
3. Checks if the offender has sent a zap in the last 5 days
4. Replies with a threaded shame note demanding 21 sats to `opensats@getalby.com`
5. Tracks all shames in a local database

## Shame List

An embedded web dashboard at `http://localhost:3000` shows:

- **Leaderboard** — worst offenders ranked with badges ("Serial Swearer", "Potty Mouth", etc.) and streak counters
- **Live Feed** — chronological shame events with censored words, timestamps, and payment status
- **Stats** — total shames, today's count, unique offenders, sats owed

## Setup

```bash
# Install dependencies
bun install

# Generate a bot keypair
bun run generate-key

# Copy the hex private key to .env
cp .env.example .env
# Edit .env and set BOT_PRIVATE_KEY

# Run the bot
bun start

# Or with hot reload during development
bun dev
```

## Configuration

| Variable | Default | Description |
|----------|---------|-------------|
| `BOT_PRIVATE_KEY` | — | Required. Hex private key for the bot |
| `RELAYS` | `wss://relay.damus.io,wss://nos.lol,wss://relay.nostr.band` | Comma-separated relay URLs |
| `OPENSATS_LN_ADDRESS` | `opensats@getalby.com` | Lightning address for shame payments |
| `SHAME_AMOUNT_SATS` | `21` | Sats demanded per offense |
| `ZAP_LOOKBACK_DAYS` | `5` | Only target users who zapped within this window |
| `MAX_SHAMES_PER_MINUTE` | `5` | Rate limit for publishing shame replies |
| `WEB_PORT` | `3000` | Port for the shame list website |

## Stack

- **Runtime**: Bun
- **Nostr**: nostr-tools
- **Profanity**: obscenity (handles leetspeak, unicode homoglyphs)
- **Database**: SQLite (via bun:sqlite)
- **Web**: Fastify

## License

MIT
