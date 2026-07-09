import 'dotenv/config'

export interface Config {
  botPrivateKey: string
  relays: string[]
  opensatsLnAddress: string
  opensatsPubkey: string
  shameAmountSats: number
  zapLookbackDays: number
  maxShamesPerMinute: number
  webPort: number
  dbPath: string
}

export function loadConfig(): Config {
  const botPrivateKey = process.env.BOT_PRIVATE_KEY
  if (!botPrivateKey) {
    console.error('BOT_PRIVATE_KEY is required. Run `npm run generate-key` to create one.')
    process.exit(1)
  }

  return {
    botPrivateKey,
    relays: (process.env.RELAYS || 'wss://relay.damus.io,wss://nos.lol,wss://relay.nostr.band').split(','),
    opensatsLnAddress: process.env.OPENSATS_LN_ADDRESS || 'opensats@getalby.com',
    opensatsPubkey: process.env.OPENSATS_PUBKEY || '787338757fc25d65cd929394d5e7713cf43638e8d259e8dcf5c73b834eb851f2',
    shameAmountSats: parseInt(process.env.SHAME_AMOUNT_SATS || '21', 10),
    zapLookbackDays: parseInt(process.env.ZAP_LOOKBACK_DAYS || '5', 10),
    maxShamesPerMinute: parseInt(process.env.MAX_SHAMES_PER_MINUTE || '5', 10),
    webPort: parseInt(process.env.WEB_PORT || '3000', 10),
    dbPath: process.env.DB_PATH || './data/swearstr.db',
  }
}
