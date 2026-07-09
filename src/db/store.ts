import { Database } from 'bun:sqlite'
import type { ShameRecord, LeaderboardEntry, Stats } from '../types.js'

export class Store {
  private db: Database

  constructor(dbPath: string) {
    this.db = new Database(dbPath, { create: true })
    this.db.exec('PRAGMA journal_mode = WAL')
    this.migrate()
  }

  private migrate() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS shame_records (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        event_id TEXT UNIQUE NOT NULL,
        offender_pubkey TEXT NOT NULL,
        offender_npub TEXT NOT NULL,
        detected_word TEXT NOT NULL,
        original_content TEXT NOT NULL,
        shame_event_id TEXT,
        shamed_at INTEGER NOT NULL,
        paid INTEGER DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS processed_events (
        event_id TEXT PRIMARY KEY,
        processed_at INTEGER NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_shame_offender ON shame_records(offender_pubkey);
      CREATE INDEX IF NOT EXISTS idx_shame_time ON shame_records(shamed_at DESC);
    `)
  }

  isEventProcessed(eventId: string): boolean {
    const row = this.db.query('SELECT 1 FROM processed_events WHERE event_id = ?').get(eventId)
    return !!row
  }

  markEventProcessed(eventId: string): void {
    this.db.query('INSERT OR IGNORE INTO processed_events (event_id, processed_at) VALUES (?, ?)').run(
      eventId,
      Math.floor(Date.now() / 1000)
    )
  }

  insertShameRecord(record: Omit<ShameRecord, 'id'>): void {
    this.db.query(`
      INSERT OR IGNORE INTO shame_records (event_id, offender_pubkey, offender_npub, detected_word, original_content, shame_event_id, shamed_at, paid)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      record.event_id,
      record.offender_pubkey,
      record.offender_npub,
      record.detected_word,
      record.original_content,
      record.shame_event_id,
      record.shamed_at,
      record.paid
    )
  }

  getShameRecords(limit: number = 50, offset: number = 0): ShameRecord[] {
    return this.db.query(
      'SELECT * FROM shame_records ORDER BY shamed_at DESC LIMIT ? OFFSET ?'
    ).all(limit, offset) as ShameRecord[]
  }

  getLeaderboard(limit: number = 10): LeaderboardEntry[] {
    const rows = this.db.query(`
      SELECT offender_pubkey, offender_npub, COUNT(*) as total
      FROM shame_records
      GROUP BY offender_pubkey
      ORDER BY total DESC
      LIMIT ?
    `).all(limit) as { offender_pubkey: string; offender_npub: string; total: number }[]

    return rows.map(row => ({
      ...row,
      streak: this.calculateStreak(row.offender_pubkey),
      badge: this.getBadge(row.total),
    }))
  }

  private calculateStreak(pubkey: string): number {
    const days = this.db.query(`
      SELECT DISTINCT date(shamed_at, 'unixepoch') as day
      FROM shame_records
      WHERE offender_pubkey = ?
      ORDER BY day DESC
    `).all(pubkey) as { day: string }[]

    if (days.length === 0) return 0

    let streak = 1
    for (let i = 1; i < days.length; i++) {
      const prev = new Date(days[i - 1].day)
      const curr = new Date(days[i].day)
      const diffMs = prev.getTime() - curr.getTime()
      if (diffMs <= 86400000) {
        streak++
      } else {
        break
      }
    }
    return streak
  }

  private getBadge(total: number): string {
    if (total >= 50) return 'Dumpster Mouth'
    if (total >= 20) return 'Serial Swearer'
    if (total >= 10) return 'Potty Mouth'
    if (total >= 5) return 'Repeat Offender'
    if (total >= 2) return 'Naughty'
    return 'First Strike'
  }

  getStats(): Stats {
    const todayStart = Math.floor(new Date().setHours(0, 0, 0, 0) / 1000)

    const totalShames = (this.db.query('SELECT COUNT(*) as c FROM shame_records').get() as { c: number }).c
    const todayShames = (this.db.query('SELECT COUNT(*) as c FROM shame_records WHERE shamed_at >= ?').get(todayStart) as { c: number }).c
    const uniqueOffenders = (this.db.query('SELECT COUNT(DISTINCT offender_pubkey) as c FROM shame_records').get() as { c: number }).c
    const totalOwed = totalShames * 21

    return { totalShames, todayShames, uniqueOffenders, totalOwed }
  }

  pruneOldProcessedEvents(daysOld: number = 7): void {
    const cutoff = Math.floor(Date.now() / 1000) - daysOld * 86400
    this.db.query('DELETE FROM processed_events WHERE processed_at < ?').run(cutoff)
  }

  close(): void {
    this.db.close()
  }
}
