import { SimplePool, finalizeEvent, type Event, type Filter } from 'nostr-tools'
import type { SubCloser } from 'nostr-tools/abstract-pool'
import { getPublicKey } from 'nostr-tools/pure'
import * as nip19 from 'nostr-tools/nip19'
import WebSocket from 'ws'

// @ts-ignore - nostr-tools needs WebSocket in Node.js
global.WebSocket = WebSocket

export class NostrClient {
  private pool: SimplePool
  private relays: string[]
  private secretKey: Uint8Array
  public pubkey: string
  public npub: string
  private subscriptions: SubCloser[] = []

  constructor(secretKeyHex: string, relays: string[]) {
    this.pool = new SimplePool()
    this.relays = relays
    this.secretKey = hexToBytes(secretKeyHex)
    this.pubkey = getPublicKey(this.secretKey)
    this.npub = nip19.npubEncode(this.pubkey)
  }

  subscribe(filter: Filter, onEvent: (event: Event) => void): SubCloser {
    const sub = this.pool.subscribeMany(this.relays, filter, {
      onevent: onEvent,
      oneose() {},
    })
    this.subscriptions.push(sub)
    return sub
  }

  async querySync(filter: Filter): Promise<Event[]> {
    try {
      return await this.pool.querySync(this.relays, filter)
    } catch {
      return []
    }
  }

  async publish(event: Parameters<typeof finalizeEvent>[0]): Promise<string | null> {
    try {
      const signed = finalizeEvent(event, this.secretKey)
      await Promise.any(this.pool.publish(this.relays, signed))
      return signed.id
    } catch (err) {
      console.error('[nostr] publish failed:', err)
      return null
    }
  }

  async publishProfile(name: string, about: string, lud16: string, picture?: string): Promise<void> {
    const content: Record<string, string> = { name, about, lud16 }
    if (picture) content.picture = picture

    await this.publish({
      kind: 0,
      created_at: Math.floor(Date.now() / 1000),
      tags: [],
      content: JSON.stringify(content),
    })
    console.log(`[nostr] published profile for ${this.npub}`)
  }

  close(): void {
    for (const sub of this.subscriptions) {
      sub.close()
    }
    this.pool.close(this.relays)
  }
}

function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2)
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substring(i, i + 2), 16)
  }
  return bytes
}
