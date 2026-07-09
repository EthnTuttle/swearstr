import { loadConfig } from './config.js'
import { Store } from './db/store.js'
import { NostrClient } from './bot/nostr-client.js'
import { EventProcessor } from './bot/event-processor.js'
import { startWebServer } from './web/server.js'
import { mkdirSync } from 'fs'
import { dirname } from 'path'

const config = loadConfig()

mkdirSync(dirname(config.dbPath), { recursive: true })
const store = new Store(config.dbPath)

const client = new NostrClient(config.botPrivateKey, config.relays)
const processor = new EventProcessor(client, store, config)

console.log(`[swearstr] bot pubkey: ${client.npub}`)
console.log(`[swearstr] monitoring ${config.relays.length} relays`)
console.log(`[swearstr] targeting zappers from the last ${config.zapLookbackDays} days`)
console.log(`[swearstr] shame amount: ${config.shameAmountSats} sats to ${config.opensatsLnAddress}`)

await client.publishProfile(
  'swearstr',
  '🚨 The Nostr Swear Jar. I catch your profanity and demand you zap OpenSats. Clean it up or pay up. ⚡',
  config.opensatsLnAddress
)

client.subscribe(
  { kinds: [1], since: Math.floor(Date.now() / 1000) },
  (event) => {
    processor.processEvent(event).catch(err => {
      console.error('[swearstr] error processing event:', err)
    })
  }
)

await startWebServer(store, config.webPort)

store.pruneOldProcessedEvents()
setInterval(() => store.pruneOldProcessedEvents(), 6 * 60 * 60 * 1000)

console.log('[swearstr] bot is live! Listening for profanity...')

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)

function shutdown() {
  console.log('\n[swearstr] shutting down...')
  client.close()
  store.close()
  process.exit(0)
}
