import { createRawAdminClient } from '@/lib/supabase/admin'
import { analyzeFootball1x2, analyzeFootballOverUnder, analyzeFootballBTTS } from './rules-football'
import { analyzeNBAMoneyline, analyzeNBASpread, analyzeNBATotalPoints } from './rules-nba'
import type { OddsRow, FixtureRow, PickCandidate, GenerateResult } from './types'

export async function generatePicksForCompetition(
  competitionDbId: number,
  competitionSlug: string,
  sport: 'football' | 'basketball'
): Promise<GenerateResult> {
  const supabase = createRawAdminClient()

  // Upcoming fixtures — next 7 days only
  const now     = new Date().toISOString()
  const horizon = new Date(Date.now() + 7 * 24 * 3_600_000).toISOString()

  const { data: fixtures, error: fixtureErr } = await supabase
    .from('fixtures')
    .select('id, home_team, away_team, kickoff_at, competition_id')
    .eq('competition_id', competitionDbId)
    .eq('status', 'scheduled')
    .gte('kickoff_at', now)
    .lte('kickoff_at', horizon)

  if (fixtureErr) {
    return { competition: competitionSlug, fixtures: 0, generated: 0, skipped: 0, error: fixtureErr.message }
  }
  if (!fixtures || fixtures.length === 0) {
    return { competition: competitionSlug, fixtures: 0, generated: 0, skipped: 0, error: null }
  }

  const fixtureIds = fixtures.map(f => f.id)

  // Load all odds for these fixtures
  const { data: allOdds, error: oddsErr } = await supabase
    .from('odds')
    .select('id, fixture_id, bookmaker, market, outcome, decimal_odds, american_odds, line, implied_prob')
    .in('fixture_id', fixtureIds)

  if (oddsErr) {
    return { competition: competitionSlug, fixtures: fixtures.length, generated: 0, skipped: 0, error: oddsErr.message }
  }

  // Load existing picks for dedup check.
  // Exclude rejected picks so rejecting a pick allows the engine to regenerate
  // a fresh one on the next run — matching the partial unique index.
  const { data: existingPicks } = await supabase
    .from('picks')
    .select('fixture_id, market, prediction')
    .in('fixture_id', fixtureIds)
    .in('status', ['pending', 'approved'])

  const existingSet = new Set(
    (existingPicks ?? []).map(p => `${p.fixture_id}:${p.market}:${p.prediction}`)
  )

  // Group odds: fixtureId → market → OddsRow[]
  const oddsByFixture = new Map<number, Map<string, OddsRow[]>>()
  for (const odd of (allOdds ?? []) as OddsRow[]) {
    if (!oddsByFixture.has(odd.fixture_id)) oddsByFixture.set(odd.fixture_id, new Map())
    const byMarket = oddsByFixture.get(odd.fixture_id)!
    if (!byMarket.has(odd.market)) byMarket.set(odd.market, [])
    byMarket.get(odd.market)!.push(odd)
  }

  // Run rules for each fixture
  const candidates: PickCandidate[] = []

  for (const fixture of fixtures as FixtureRow[]) {
    const byMarket = oddsByFixture.get(fixture.id) ?? new Map<string, OddsRow[]>()

    if (sport === 'football') {
      candidates.push(...analyzeFootball1x2(fixture.id, fixture.home_team, fixture.away_team, byMarket.get('1x2') ?? []))
      candidates.push(...analyzeFootballOverUnder(fixture.id, byMarket.get('over_under_2.5') ?? []))
      candidates.push(...analyzeFootballBTTS(fixture.id, byMarket.get('btts') ?? []))
    } else {
      candidates.push(...analyzeNBAMoneyline(fixture.id, fixture.home_team, fixture.away_team, byMarket.get('moneyline') ?? []))
      candidates.push(...analyzeNBASpread(fixture.id, fixture.home_team, fixture.away_team, byMarket.get('spread') ?? []))
      candidates.push(...analyzeNBATotalPoints(fixture.id, byMarket.get('total_points') ?? []))
    }
  }

  // Filter duplicates
  const newPicks = candidates.filter(
    c => !existingSet.has(`${c.fixture_id}:${c.market}:${c.prediction}`)
  )

  if (newPicks.length === 0) {
    return { competition: competitionSlug, fixtures: fixtures.length, generated: 0, skipped: candidates.length, error: null }
  }

  // Insert
  const rows = newPicks.map(c => ({
    fixture_id:         c.fixture_id,
    sport:              c.sport,
    market:             c.market,
    prediction:         c.prediction,
    line:               c.line,
    confidence:         c.confidence,
    our_probability:    c.our_probability,
    market_probability: c.market_probability,
    edge:               c.edge,
    value_rating:       c.value_rating,
    decimal_odds:       c.decimal_odds,
    american_odds:      c.american_odds,
    recommended_stake:  c.recommended_stake,
    reasoning:          c.reasoning,
    tier_required:      c.tier_required,
    status:             'pending' as const,
  }))

  const { data: inserted, error: insertErr } = await supabase
    .from('picks')
    .insert(rows)
    .select('id')

  if (insertErr) {
    return { competition: competitionSlug, fixtures: fixtures.length, generated: 0, skipped: candidates.length, error: insertErr.message }
  }

  return {
    competition: competitionSlug,
    fixtures:    fixtures.length,
    generated:   inserted?.length ?? 0,
    skipped:     candidates.length - (inserted?.length ?? 0),
    error:       null,
  }
}
