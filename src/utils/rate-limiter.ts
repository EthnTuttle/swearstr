export class RateLimiter {
  private tokens: number
  private maxTokens: number
  private intervalMs: number
  private lastRefill: number

  constructor(maxTokens: number, intervalMs: number) {
    this.maxTokens = maxTokens
    this.tokens = maxTokens
    this.intervalMs = intervalMs
    this.lastRefill = Date.now()
  }

  tryAcquire(): boolean {
    this.refill()
    if (this.tokens > 0) {
      this.tokens--
      return true
    }
    return false
  }

  private refill(): void {
    const now = Date.now()
    const elapsed = now - this.lastRefill
    const refillCount = Math.floor(elapsed / this.intervalMs) * this.maxTokens
    if (refillCount > 0) {
      this.tokens = Math.min(this.maxTokens, this.tokens + refillCount)
      this.lastRefill = now
    }
  }
}
