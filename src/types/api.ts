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
  reward_amount: string // today's reward: doubled on a double-points day
  base_reward: string // the usual reward
  multiplier: number // 2 on a double-points day, else 1
  duration_seconds: number
  video_src: string // relative to the main server
  thumbnail_src: string | null // the video's picture (a frame made at upload), relative to the main server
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

export type ViewPaymentStatus = 'paid' | 'waiting' | 'rejected'
export type IdentityStatus = 'not_submitted' | 'pending' | 'approved' | 'rejected' | 'reupload_requested'

// GET /api/watch/summary (main server): everything the Home screen shows, worked out by the server
export interface WatchSummary {
  can_watch: boolean
  blocked_message: string | null
  blocked_reason: BlockedReason
  daily: { limit: number | null; watched_today: number; left_today: number | null }
  ads_available: number
  rewards_available: string
  next_ad: WatchAd | null
  money: { balance: string; pending: string; earned_7d: string; earned_30d: string }
  views: { last_7_days: number; last_30_days: number; total: number }
  identity_status: IdentityStatus
  recent_views: { id: string; ad_title: string; company_name: string; reward_amount: string; watched_at: string; payment_status: ViewPaymentStatus }[]
}

// GET /api/watch/history (main server)
export interface HistoryView {
  id: string
  ad_title: string
  company_name: string
  reward_amount: string
  watched_at: string
  payment_status: ViewPaymentStatus
}
export interface WatchHistoryResponse {
  earnings_balance: string
  pending_earnings: string
  history_days: number
  views: HistoryView[]
  pagination: Pagination
}

// GET /api/cashouts/mine (main server): points -> money, approved by the viewer's advertiser
export type CashoutStatus = 'pending' | 'approved' | 'rejected'
export interface MyCashout {
  id: string
  points: number
  amount_usd: string
  status: CashoutStatus
  status_label: string
  company_name: string | null
  rejection_reason: string | null
  created_at: string
  decided_at: string | null
}
export interface MyCashouts {
  balance: number
  balance_usd: string
  rules: { min_points: number; auto_approve_hours: number; point_value_usd: string }
  can_request: boolean
  note: string
  pending: MyCashout | null
  requests: MyCashout[]
}

// GET /api/verifications/me (authServer): the viewer's identity check
export interface Verification {
  id: string
  status: Exclude<IdentityStatus, 'not_submitted'>
  full_name: string
  document_type_label: string
  checked_by: 'didit' | 'person'
  admin_message: string | null // the reason after a decline / rejection
  reviewed_at: string | null
  submitted_at: string
}
export interface MyIdentity {
  verification: Verification | null
  can_submit: boolean // no request yet, or asked to check again
  method: 'didit' | 'upload'
  check: { url: string; status: string; started_at: string } | null // an unfinished Didit check to continue
}
export interface IdentityOptions {
  method: 'didit' | 'upload'
  provider_note: string | null
}
