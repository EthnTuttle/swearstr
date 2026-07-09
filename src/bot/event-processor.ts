import type { Event } from 'nostr-tools'
import * as nip19 from 'nostr-tools/nip19'
import { checkProfanity } from './profanity.js'
import { ZapChecker } from './zap-checker.js'
import { Shamer } from './shamer.js'
import { RateLimiter } from '../utils/rate-limiter.js'
import { Store } from '../db/store.js'
import type { NostrClient } from './nostr-client.js'
import type { Config } from '../config.js'

export class EventProcessor {
  private zapChecker: ZapChecker
  private shamer: Shamer
  private rateLimiter: RateLimiter
  private store: Store
  private botPubkey: string

  constructor(client: NostrClient, store: Store, config: Config) {
    this.zapChecker = new ZapChecker(client, config.zapLookbackDays)
    this.shamer = new Shamer(client, config)
    this.rateLimiter = new RateLimiter(config.maxShamesPerMinute, 60000)
    this.store = store
    this.botPubkey = client.pubkey
  }

  async processEvent(event: Event): Promise<void> {
    if (event.pubkey === this.botPubkey) return
    if (this.store.isEventProcessed(event.id)) return

    this.store.markEventProcessed(event.id)

    const match = checkProfanity(event.content)
    if (!match) return

    let isZapper: boolean
    try {
      isZapper = await this.zapChecker.hasZappedRecently(event.pubkey)
    } catch {
      return
    }

    if (!isZapper) return

    if (!this.rateLimiter.tryAcquire()) {
      console.log(`[processor] rate limited, skipping shame for ${event.id.slice(0, 8)}...`)
      return
    }

    const shameEventId = await this.shamer.shame(event, match.word)

    this.store.insertShameRecord({
      event_id: event.id,
      offender_pubkey: event.pubkey,
      offender_npub: nip19.npubEncode(event.pubkey),
      detected_word: match.word,
      original_content: event.content,
      shame_event_id: shameEventId,
      shamed_at: Math.floor(Date.now() / 1000),
      paid: 0,
    })
  }
}
