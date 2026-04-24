import { createClient } from './server'
import { createAdminClient, createRawAdminClient } from './admin'
import type { PickWithRelations } from './picks-types'
import { computeAnalysis, type ResolvedPick } from '@/lib/analysis'

export async function getApprovedPicks(): Promise<PickWithRelations[]> {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('picks')
    .select(`
      id, sport, market, prediction, line, confidence, value_rating,
      our_probability, market_probability, edge,
      recommended_stake, reasoning, tier_required,
      status, result, decimal_odds, american_odds,
      published_at, graded_at, created_at, analysis_data,
      fixture:fixtures (
        id, home_team, away_team, kickoff_at, status, home_score, away_score,
        competition:competitions ( id, slug, name, sport, country )
      )
    `)
    .eq('status', 'approved')
    .lte('published_at', new Date().toISOString())
    .order('published_at', { ascending: false })

  if (error) {
    console.error('getApprovedPicks error:', error.message)
    return []
  }

  return (data ?? []) as unknown as PickWithRelations[]
}

export async function getCurrentUser() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: profile } = await supabase
    .from('profiles')
    .select('tier, is_admin')
    .eq('id', user.id)
    .single<{ tier: 'free' | 'vip'; is_admin: boolean }>()

  return {
    id: user.id,
    email: user.email ?? '',
    tier: profile?.tier ?? ('free' as 'free' | 'vip'),
    isAdmin: profile?.is_admin ?? false,
  }
}

export function computeStats(picks: PickWithRelations[]) {
  const graded = picks.filter(p => p.result && p.result !== 'void')
  const wins   = graded.filter(p => p.result === 'win').length
  const losses = graded.filter(p => p.result === 'loss').length
  const pushes = graded.filter(p => p.result === 'push').length
  const winRate = graded.length > 0 ? parseFloat(((wins / graded.length) * 100).toFixed(1)) : 0

  // Simple ROI: assume 1 unit per pick, win returns decimal_odds - 1
  const profit = graded.reduce((sum, p) => {
    if (p.result === 'win')  return sum + (p.decimal_odds ? p.decimal_odds - 1 : 1)
    if (p.result === 'loss') return sum - 1
    return sum
  }, 0)
  const roi = graded.length > 0 ? parseFloat(((profit / graded.length) * 100).toFixed(1)) : 0

  // Current win streak
  let streak = 0
  for (const p of [...picks].reverse()) {
    if (p.result === 'win') streak++
    else if (p.result === 'loss') break
  }

  return { totalPicks: graded.length, wins, losses, pushes, winRate, roi, streak }
}

// ── Admin queries ─────────────────────────────────────────────

export type AdminPick = PickWithRelations & { status: 'pending' | 'approved' | 'rejected' }

export async function getAdminPicks(): Promise<AdminPick[]> {
  // Must use service-role client — the anon client enforces RLS which only
  // exposes approved+published picks, making pending/rejected invisible to admin.
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from('picks')
    .select(`
      id, sport, market, prediction, line, confidence, value_rating,
      our_probability, market_probability, edge,
      recommended_stake, reasoning, tier_required,
      status, result, decimal_odds, american_odds,
      published_at, graded_at, created_at, analysis_data,
      fixture:fixtures (
        id, home_team, away_team, kickoff_at, status, home_score, away_score,
        competition:competitions ( id, slug, name, sport, country )
      )
    `)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('getAdminPicks error:', error.message)
    return []
  }
  return (data ?? []) as unknown as AdminPick[]
}

export type PerformanceSnapshot = {
  id: number
  date: string
  sport: string | null
  competition: string | null
  total_picks: number
  wins: number
  losses: number
  pushes: number
  voids: number
  win_rate: number | null
  roi: number | null
}

export async function getPerformanceSnapshots(): Promise<PerformanceSnapshot[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('performance_snapshots')
    .select('*')
    .order('date', { ascending: false })
    .limit(90)

  if (error) {
    console.error('getPerformanceSnapshots error:', error.message)
    return []
  }
  return (data ?? []) as PerformanceSnapshot[]
}

export type ModelStatsSlice = {
  totalPicks: number
  wins: number
  losses: number
  pushes: number
  winRate: number  // percentage, e.g. 58.3
  roi: number      // percentage, e.g. +12.1
}

export type ModelStats = {
  allTime: ModelStatsSlice
  last30:  ModelStatsSlice
}

function aggregateSnapshots(rows: PerformanceSnapshot[]): ModelStatsSlice {
  const wins   = rows.reduce((s, r) => s + r.wins,   0)
  const losses = rows.reduce((s, r) => s + r.losses, 0)
  const pushes = rows.reduce((s, r) => s + r.pushes, 0)
  const total  = rows.reduce((s, r) => s + r.total_picks, 0)
  const graded = wins + losses + pushes
  const winRate = graded > 0 ? parseFloat(((wins / graded) * 100).toFixed(1)) : 0
  // weighted ROI: roi (stored as fraction) × graded-in-row = profit units for that row
  const profit = rows.reduce((s, r) => s + (r.roi ?? 0) * (r.wins + r.losses + r.pushes), 0)
  const roi = graded > 0 ? parseFloat(((profit / graded) * 100).toFixed(1)) : 0
  return { totalPicks: total, wins, losses, pushes, winRate, roi }
}

export async function getModelStats(): Promise<ModelStats | null> {
  const supabase = createAdminClient()

  const { data, error } = await supabase
    .from('performance_snapshots')
    .select('date, wins, losses, pushes, voids, total_picks, win_rate, roi')
    .is('competition', null)

  if (error || !data || data.length === 0) return null

  const cutoff = new Date()
  cutoff.setDate(cutoff.getDate() - 30)
  const cutoffStr = cutoff.toISOString().slice(0, 10)

  const rows = data as PerformanceSnapshot[]

  return {
    allTime: aggregateSnapshots(rows),
    last30:  aggregateSnapshots(rows.filter(r => r.date >= cutoffStr)),
  }
}

export async function updatePickField(
  pickId: number,
  field: 'status' | 'tier_required',
  value: string
): Promise<{ error: string | null }> {
  const supabase = createRawAdminClient()

  const rows = field === 'status'
    ? value === 'approved'
      ? { status: 'approved' as const, published_at: new Date().toISOString() }
      : value === 'rejected'
        ? { status: 'rejected' as const }
        : { status: 'pending' as const }
    : { tier_required: value as 'free' | 'vip' }

  const { error } = await supabase
    .from('picks')
    .update(rows)
    .eq('id', pickId)

  return { error: error?.message ?? null }
}

// ── Scanner ───────────────────────────────────────────────────

/**
 * Upcoming approved picks for the scanner view.
 * Separate from getApprovedPicks: ordered by kickoff ASC, excludes graded picks,
 * so the scanner always shows what's still live to act on.
 */
export async function getScannerPicks(): Promise<PickWithRelations[]> {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('picks')
    .select(`
      id, sport, market, prediction, line, confidence, value_rating,
      our_probability, market_probability, edge,
      recommended_stake, reasoning, tier_required,
      status, result, decimal_odds, american_odds,
      published_at, graded_at, created_at, analysis_data,
      fixture:fixtures (
        id, home_team, away_team, kickoff_at, status, home_score, away_score,
        competition:competitions ( id, slug, name, sport, country )
      )
    `)
    .eq('status', 'approved')
    .lte('published_at', new Date().toISOString())
    .is('result', null)
    .order('edge', { ascending: false, nullsFirst: false })
    .limit(60)

  if (error) {
    console.error('getScannerPicks error:', error.message)
    return []
  }

  return (data ?? []) as unknown as PickWithRelations[]
}

// ── Analysis ──────────────────────────────────────────────────

const PICK_WITH_FIXTURE_SELECT = `
  id, sport, market, prediction, line, confidence, value_rating,
  our_probability, market_probability, edge,
  recommended_stake, reasoning, tier_required,
  status, result, decimal_odds, american_odds,
  published_at, graded_at, created_at, analysis_data,
  fixture:fixtures (
    id, external_id, competition_id, sport, home_team, away_team, kickoff_at,
    status, home_score, away_score, raw_data, created_at,
    competition:competitions ( id, slug, name, sport, country, tier, api_football_id, odds_api_key, active )
  )
` as const

/**
 * Runs computeAnalysis() for a pick and writes the result to analysis_data.
 * Called at approval time. Best-effort — logs errors but never throws.
 *
 * History: last 200 graded picks (win/loss/push) for the same sport, newest-first.
 * That gives ~40 matches of form data for each team that appears regularly.
 */
export async function computeAndStoreAnalysis(pickId: number): Promise<void> {
  const supabase = createRawAdminClient()

  const { data: pick, error: pickErr } = await supabase
    .from('picks')
    .select(PICK_WITH_FIXTURE_SELECT)
    .eq('id', pickId)
    .single()

  if (pickErr || !pick) {
    console.error('[analysis] fetch pick failed:', pickErr?.message)
    return
  }

  const { data: history, error: histErr } = await supabase
    .from('picks')
    .select(PICK_WITH_FIXTURE_SELECT)
    .eq('sport', pick.sport)
    .in('result', ['win', 'loss', 'push'])
    .order('graded_at', { ascending: false })
    .limit(200)

  if (histErr) {
    console.error('[analysis] fetch history failed:', histErr?.message)
    return
  }

  const analysis = computeAnalysis(
    pick as unknown as ResolvedPick,
    (history ?? []) as unknown as ResolvedPick[],
  )

  const { error: updateErr } = await supabase
    .from('picks')
    .update({ analysis_data: analysis })
    .eq('id', pickId)

  if (updateErr) {
    console.error('[analysis] store failed:', updateErr.message)
  }
}
