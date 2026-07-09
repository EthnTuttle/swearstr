export interface ShameRecord {
  id?: number
  event_id: string
  offender_pubkey: string
  offender_npub: string
  detected_word: string
  original_content: string
  shame_event_id: string | null
  shamed_at: number
  paid: number
}

export interface ProfanityMatch {
  word: string
  startIndex: number
  endIndex: number
}

export interface LeaderboardEntry {
  offender_pubkey: string
  offender_npub: string
  total: number
  streak: number
  badge: string
}

export interface Stats {
  totalShames: number
  todayShames: number
  uniqueOffenders: number
  totalOwed: number
}
