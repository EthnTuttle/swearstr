import * as nip19 from 'nostr-tools/nip19'
import type { Event } from 'nostr-tools'
import type { NostrClient } from './nostr-client.js'
import { censorDetectedWord } from './profanity.js'
import type { Config } from '../config.js'

export class Shamer {
  private client: NostrClient
  private config: Config

  constructor(client: NostrClient, config: Config) {
    this.client = client
    this.config = config
  }

  async shame(offendingEvent: Event, detectedWord: string): Promise<string | null> {
    const offenderNpub = nip19.npubEncode(offendingEvent.pubkey)
    const opensatsNpub = nip19.npubEncode(this.config.opensatsPubkey)
    const censored = censorDetectedWord(detectedWord)

    const messages = [
      `🚨 SWEAR JAR ALERT 🚨\n\nnostr:${offenderNpub} dropped a "${censored}" — you owe the swear jar!\n\nZap ${this.config.shameAmountSats} sats to OpenSats as penance:\n\n⚡ ${this.config.opensatsLnAddress}\n\nnostr:${opensatsNpub}`,
      `👀 LANGUAGE!\n\nnostr:${offenderNpub} said "${censored}" — that'll cost you ${this.config.shameAmountSats} sats.\n\nPay up to OpenSats:\n⚡ ${this.config.opensatsLnAddress}\n\nnostr:${opensatsNpub}`,
      `🫵 CAUGHT IN 4K\n\nnostr:${offenderNpub} — "${censored}"?! Really?\n\nThat's ${this.config.shameAmountSats} sats to the swear jar.\n\n⚡ ${this.config.opensatsLnAddress}\nnostr:${opensatsNpub}`,
    ]

    const content = messages[Math.floor(Math.random() * messages.length)]

    const relay = this.config.relays[0]
    const eventId = await this.client.publish({
      kind: 1,
      created_at: Math.floor(Date.now() / 1000),
      tags: [
        ['e', offendingEvent.id, relay, 'root'],
        ['p', offendingEvent.pubkey],
      ],
      content,
    })

    if (eventId) {
      console.log(`[shamer] shamed ${offenderNpub.slice(0, 16)}... for "${censored}" → ${eventId}`)
    }

    return eventId
  }
}
