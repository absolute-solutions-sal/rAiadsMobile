// Shapes of what the rAiads servers answer. Mirrors rAiads/server (routes/watch.ts, routes/cashouts.ts) and
// rAiads/authServer (routes/auth.ts). Amounts are POINTS as text (1 point = $0.10); only *_usd fields are dollars.

export interface Viewer {
  id: string
  email: string
  username: string
  is_active: boolean
  advertiser_id: string | null
  last_login_at: string | null
  created_at: string
}

// POST /api/auth/register and /login on the authServer
export interface AuthResponse {
  viewer: Viewer
  access_token: string
  expires_in: number
  refresh_token: string
  refresh_expires_in: number
}

export interface Pagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

export type BlockedReason = 'identity' | 'vpn' | 'daily_limit' | null

export interface WatchAd {
  id: string
  campaign_id: string
  title: string
  description: string | null
  company_name: string
  reward_amount: string
  duration_seconds: number
  video_src: string // relative to the main server
}

export interface WatchAdsResponse {
  blocked_message: string | null
  blocked_reason: BlockedReason
  daily: { limit: number | null; watched_today: number }
  ads: WatchAd[]
  pagination: Pagination
}

// POST /api/watch/ads/:id/start: the server's clock starts now
export interface StartViewResponse {
  session_id: string
  ad: WatchAd
  required_seconds: number // the view only counts after this long
  can_skip: boolean
}

// POST /api/watch/sessions/:id/complete
export interface CompleteViewResponse {
  paid_now: boolean // false: held for a quick check
  message: string
  earned: string // points
  earnings_balance: string
  pending_earnings: string
}
