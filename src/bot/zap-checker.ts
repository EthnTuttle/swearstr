import type { Event } from 'nostr-tools'
import type { NostrClient } from './nostr-client.js'

interface CacheEntry {
  isZapper: boolean
  expiresAt: number
}

export class ZapChecker {
  private cache: Map<string, CacheEntry> = new Map()
  private client: NostrClient
  private lookbackDays: number

  private static POSITIVE_TTL_MS = 60 * 60 * 1000 // 1 hour
  private static NEGATIVE_TTL_MS = 15 * 60 * 1000 // 15 minutes

  constructor(client: NostrClient, lookbackDays: number) {
    this.client = client
    this.lookbackDays = lookbackDays
  }

  async hasZappedRecently(pubkey: string): Promise<boolean> {
    const cached = this.cache.get(pubkey)
    if (cached && cached.expiresAt > Date.now()) {
      return cached.isZapper
    }

    const isZapper = await this.queryZapHistory(pubkey)
    const ttl = isZapper ? ZapChecker.POSITIVE_TTL_MS : ZapChecker.NEGATIVE_TTL_MS
    this.cache.set(pubkey, { isZapper, expiresAt: Date.now() + ttl })

    if (this.cache.size > 10000) {
      this.pruneCache()
    }

    return isZapper
  }

  private async queryZapHistory(pubkey: string): Promise<boolean> {
    const since = Math.floor(Date.now() / 1000) - this.lookbackDays * 86400

    const events = await this.client.querySync(
      { kinds: [9735], '#P': [pubkey], since, limit: 1 }
    )

    if (events.length > 0) return true

    const fallbackEvents = await this.client.querySync(
      { kinds: [9735], since, limit: 50 }
    )

    for (const event of fallbackEvents) {
      const sender = this.extractZapSender(event)
      if (sender === pubkey) return true
    }

    return false
  }

  private extractZapSender(zapReceipt: Event): string | null {
    const pTag = zapReceipt.tags.find(t => t[0] === 'P')
    if (pTag) return pTag[1]

    const descTag = zapReceipt.tags.find(t => t[0] === 'description')
    if (descTag) {
      try {
        const zapRequest = JSON.parse(descTag[1])
        return zapRequest.pubkey || null
      } catch {
        return null
      }
    }

    return null
  }

  private pruneCache(): void {
    const now = Date.now()
    for (const [key, entry] of this.cache) {
      if (entry.expiresAt <= now) {
        this.cache.delete(key)
      }
    }
  }
}
