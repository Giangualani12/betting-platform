import type {
  Pick as DBPick,
  Fixture,
  Competition,
  PickAnalysis,
  FormResult,
  MarketAnalysis,
  Football1x2Analysis,
  FootballOverUnderAnalysis,
  FootballBTTSAnalysis,
  NBAMoneylineAnalysis,
  NBATotalPointsAnalysis,
} from './supabase/types'

export type ResolvedPick = DBPick & {
  fixture: Fixture & { competition: Pick<Competition, 'id' | 'slug'> }
}

// ── Fixture utilities ─────────────────────────────────────────

type ScoredFixture = Fixture & { home_score: number; away_score: number }

function isScored(f: Fixture): f is ScoredFixture {
  return f.home_score !== null && f.away_score !== null
}

// Deduplicate fixtures from history for a team (avoids counting the same
// game multiple times when we had several picks on the same fixture).
function fixturesForTeam(team: string, history: ResolvedPick[]): ScoredFixture[] {
  const seen = new Set<number>()
  const out: ScoredFixture[] = []
  for (const p of history) {
    const f = p.fixture
    if ((f.home_team === team || f.away_team === team) && !seen.has(f.id) && isScored(f)) {
      seen.add(f.id)
      out.push(f)
    }
  }
  return out
}

function fixturesAtVenue(team: string, role: 'home' | 'away', history: ResolvedPick[]): ScoredFixture[] {
  const seen = new Set<number>()
  const out: ScoredFixture[] = []
  for (const p of history) {
    const f = p.fixture
    const match = role === 'home' ? f.home_team === team : f.away_team === team
    if (match && !seen.has(f.id) && isScored(f)) {
      seen.add(f.id)
      out.push(f)
    }
  }
  return out
}

function avg(nums: number[]): number {
  if (nums.length === 0) return 0
  return parseFloat((nums.reduce((s, n) => s + n, 0) / nums.length).toFixed(2))
}

function rate(vals: boolean[]): number {
  if (vals.length === 0) return 0
  return parseFloat((vals.filter(Boolean).length / vals.length).toFixed(3))
}

// ── Base analysis helpers ─────────────────────────────────────

function deriveForm(team: string, history: ResolvedPick[], limit = 5): FormResult[] {
  const results: FormResult[] = []
  for (const p of history) {
    if (results.length >= limit) break
    const { home_team, away_team, home_score, away_score } = p.fixture
    if (home_score === null || away_score === null) continue
    if (home_team === team) {
      results.push(home_score > away_score ? 'W' : home_score === away_score ? 'D' : 'L')
    } else if (away_team === team) {
      results.push(away_score > home_score ? 'W' : away_score === home_score ? 'D' : 'L')
    }
  }
  return results
}

function deriveH2H(homeTeam: string, awayTeam: string, history: ResolvedPick[]): PickAnalysis['h2h'] {
  const seen = new Set<number>()
  let home_wins = 0, draws = 0, away_wins = 0, total = 0

  for (const p of history) {
    const f = p.fixture
    if (seen.has(f.id)) continue
    const isH2H =
      (f.home_team === homeTeam && f.away_team === awayTeam) ||
      (f.home_team === awayTeam  && f.away_team === homeTeam)
    if (!isH2H || !isScored(f)) continue
    if (total >= 6) break
    seen.add(f.id)
    total++
    if (f.home_score === f.away_score) { draws++; continue }
    const localHomeWon = f.home_score > f.away_score
    if (f.home_team === homeTeam) { localHomeWon ? home_wins++ : away_wins++ }
    else                          { localHomeWon ? away_wins++ : home_wins++ }
  }

  return total === 0 ? null : { total, home_wins, draws, away_wins }
}

function marketHitRate(
  market: string,
  competitionId: number,
  history: ResolvedPick[],
): PickAnalysis['market_hit_rate'] {
  const relevant = history.filter(
    p => p.market === market &&
         p.fixture.competition.id === competitionId &&
         (p.result === 'win' || p.result === 'loss'),
  )
  if (relevant.length === 0) return null
  const wins = relevant.filter(p => p.result === 'win').length
  return { total: relevant.length, wins, rate: parseFloat((wins / relevant.length).toFixed(3)) }
}

function deriveSignals(homeTeam: string, awayTeam: string, history: ResolvedPick[]): PickAnalysis['signals'] {
  const homeHomeFixtures = fixturesAtVenue(homeTeam, 'home', history)
  const awayAwayFixtures = fixturesAtVenue(awayTeam, 'away', history)

  const homeDraws = homeHomeFixtures.slice(0, 8).filter(f => f.home_score === f.away_score).length
  const draw_trend = homeHomeFixtures.length >= 4 && homeDraws >= 4

  const awayLosses = awayAwayFixtures.slice(0, 5).filter(f => f.home_score > f.away_score).length
  const away_poor_form = awayAwayFixtures.length >= 3 && awayLosses >= 3

  // Consecutive unbeaten (home team, all venues, newest-first)
  let home_unbeaten_run = 0
  for (const f of fixturesForTeam(homeTeam, history)) {
    const won  = f.home_team === homeTeam ? f.home_score > f.away_score : f.away_score > f.home_score
    const drew = f.home_score === f.away_score
    if (won || drew) home_unbeaten_run++
    else break
  }

  return { draw_trend, away_poor_form, home_unbeaten_run }
}

// ── Market-specific analysis ──────────────────────────────────

function computeFootball1x2(homeTeam: string, awayTeam: string, history: ResolvedPick[]): Football1x2Analysis {
  const homeAll   = fixturesForTeam(homeTeam, history)
  const awayAll   = fixturesForTeam(awayTeam, history)
  const homeHome  = fixturesAtVenue(homeTeam, 'home', history)
  const awayAway  = fixturesAtVenue(awayTeam, 'away', history)

  const home_win_rate = rate(homeAll.map(f =>
    f.home_team === homeTeam ? f.home_score > f.away_score : f.away_score > f.home_score
  ))
  const away_win_rate = rate(awayAll.map(f =>
    f.away_team === awayTeam ? f.away_score > f.home_score : f.home_score > f.away_score
  ))
  const draw_rate_home_venue = rate(homeHome.map(f => f.home_score === f.away_score))

  return {
    market: '1x2',
    home_win_rate,
    draw_rate_home_venue,
    away_win_rate,
    home_goals_scored_avg:    avg(homeHome.map(f => f.home_score)),
    home_goals_conceded_avg:  avg(homeHome.map(f => f.away_score)),
    away_goals_scored_avg:    avg(awayAway.map(f => f.away_score)),
    away_goals_conceded_avg:  avg(awayAway.map(f => f.home_score)),
    home_form_at_home:   homeHome.slice(0, 5).map(f =>
      f.home_score > f.away_score ? 'W' : f.home_score === f.away_score ? 'D' : 'L'
    ) as FormResult[],
    away_form_on_road: awayAway.slice(0, 5).map(f =>
      f.away_score > f.home_score ? 'W' : f.away_score === f.home_score ? 'D' : 'L'
    ) as FormResult[],
    sample_size: Math.max(homeAll.length, awayAll.length),
  }
}

function computeFootballOverUnder(homeTeam: string, awayTeam: string, history: ResolvedPick[]): FootballOverUnderAnalysis {
  const homeFixtures = fixturesForTeam(homeTeam, history)
  const awayFixtures = fixturesForTeam(awayTeam, history)

  const homeTotals = homeFixtures.map(f => f.home_score + f.away_score)
  const awayTotals = awayFixtures.map(f => f.home_score + f.away_score)
  const homeAvg = avg(homeTotals)
  const awayAvg = avg(awayTotals)

  return {
    market: 'over_under_2.5',
    home_avg_goals_total: homeAvg,
    away_avg_goals_total: awayAvg,
    combined_avg:         parseFloat(((homeAvg + awayAvg) / 2).toFixed(2)),
    home_over25_rate:     rate(homeTotals.map(t => t > 2.5)),
    away_over25_rate:     rate(awayTotals.map(t => t > 2.5)),
    sample_size:          Math.max(homeFixtures.length, awayFixtures.length),
  }
}

function computeFootballBTTS(homeTeam: string, awayTeam: string, history: ResolvedPick[]): FootballBTTSAnalysis {
  const homeAll  = fixturesForTeam(homeTeam, history)
  const awayAll  = fixturesForTeam(awayTeam, history)
  const homeHome = fixturesAtVenue(homeTeam, 'home', history)
  const awayAway = fixturesAtVenue(awayTeam, 'away', history)

  return {
    market: 'btts',
    home_scoring_rate: rate(homeAll.map(f =>
      f.home_team === homeTeam ? f.home_score > 0 : f.away_score > 0
    )),
    away_scoring_rate: rate(awayAll.map(f =>
      f.away_team === awayTeam ? f.away_score > 0 : f.home_score > 0
    )),
    home_clean_sheet_rate:    rate(homeHome.map(f => f.away_score === 0)),
    away_clean_sheet_rate:    rate(awayAway.map(f => f.home_score === 0)),
    btts_rate_in_home_games:  rate(homeAll.map(f => f.home_score > 0 && f.away_score > 0)),
    btts_rate_in_away_games:  rate(awayAll.map(f => f.home_score > 0 && f.away_score > 0)),
    sample_size:              Math.max(homeAll.length, awayAll.length),
  }
}

function computeNBAMoneyline(homeTeam: string, awayTeam: string, history: ResolvedPick[]): NBAMoneylineAnalysis {
  const homeAll  = fixturesForTeam(homeTeam, history)
  const awayAll  = fixturesForTeam(awayTeam, history)
  const homeHome = fixturesAtVenue(homeTeam, 'home', history)
  const awayAway = fixturesAtVenue(awayTeam, 'away', history)

  return {
    market: 'moneyline',
    home_win_rate: rate(homeAll.map(f =>
      f.home_team === homeTeam ? f.home_score > f.away_score : f.away_score > f.home_score
    )),
    away_win_rate: rate(awayAll.map(f =>
      f.away_team === awayTeam ? f.away_score > f.home_score : f.home_score > f.away_score
    )),
    home_win_rate_at_home:  rate(homeHome.map(f => f.home_score > f.away_score)),
    away_win_rate_on_road:  rate(awayAway.map(f => f.away_score > f.home_score)),
    home_avg_point_margin:  avg(homeAll.map(f =>
      f.home_team === homeTeam ? f.home_score - f.away_score : f.away_score - f.home_score
    )),
    away_avg_point_margin:  avg(awayAll.map(f =>
      f.away_team === awayTeam ? f.away_score - f.home_score : f.home_score - f.away_score
    )),
    sample_size: Math.max(homeAll.length, awayAll.length),
  }
}

function computeNBATotalPoints(
  homeTeam: string,
  awayTeam: string,
  line: number | null,
  history: ResolvedPick[],
): NBATotalPointsAnalysis {
  const homeFixtures = fixturesForTeam(homeTeam, history)
  const awayFixtures = fixturesForTeam(awayTeam, history)

  const homeScored  = avg(homeFixtures.map(f => f.home_team === homeTeam ? f.home_score : f.away_score))
  const homeAllowed = avg(homeFixtures.map(f => f.home_team === homeTeam ? f.away_score : f.home_score))
  const awayScored  = avg(awayFixtures.map(f => f.away_team === awayTeam ? f.away_score : f.home_score))
  const awayAllowed = avg(awayFixtures.map(f => f.away_team === awayTeam ? f.home_score : f.away_score))

  // Projected total: average of both team perspectives
  const combined = parseFloat(((homeScored + awayAllowed + awayScored + homeAllowed) / 2).toFixed(1))

  const threshold = line ?? 220
  const homeTotals = homeFixtures.map(f => f.home_score + f.away_score)
  const awayTotals = awayFixtures.map(f => f.home_score + f.away_score)

  return {
    market: 'total_points',
    line,
    home_avg_points_scored:   homeScored,
    home_avg_points_allowed:  homeAllowed,
    away_avg_points_scored:   awayScored,
    away_avg_points_allowed:  awayAllowed,
    combined_projected_total: combined,
    home_over_rate: rate(homeTotals.map(t => t > threshold)),
    away_over_rate: rate(awayTotals.map(t => t > threshold)),
    sample_size:    Math.max(homeFixtures.length, awayFixtures.length),
  }
}

function computeMarketAnalysis(pick: ResolvedPick, past: ResolvedPick[]): MarketAnalysis {
  const { home_team, away_team } = pick.fixture
  switch (pick.market) {
    case '1x2':            return computeFootball1x2(home_team, away_team, past)
    case 'over_under_2.5': return computeFootballOverUnder(home_team, away_team, past)
    case 'btts':           return computeFootballBTTS(home_team, away_team, past)
    case 'moneyline':      return computeNBAMoneyline(home_team, away_team, past)
    case 'total_points':   return computeNBATotalPoints(home_team, away_team, pick.line, past)
    default:               return null
  }
}

// ── Confidence score ──────────────────────────────────────────

// Bonus when market stats align with the pick's predicted outcome.
// Capped at 0.5 — it nudges, not dominates. Replace with model weights once
// enough resolved picks exist to run a logistic regression on these features.
function marketAlignmentBonus(pick: DBPick, ma: MarketAnalysis): number {
  if (!ma || (ma as { sample_size: number }).sample_size < 3) return 0

  if (ma.market === '1x2') {
    if (pick.prediction === 'home' && ma.home_win_rate >= 0.55) return 0.5
    if (pick.prediction === 'away' && ma.away_win_rate >= 0.55) return 0.5
    if (pick.prediction === 'draw' && ma.draw_rate_home_venue >= 0.30) return 0.5
  }
  if (ma.market === 'over_under_2.5') {
    if (pick.prediction === 'over_2.5'  && ma.combined_avg > 2.8) return 0.5
    if (pick.prediction === 'under_2.5' && ma.combined_avg < 2.2) return 0.5
  }
  if (ma.market === 'btts') {
    if (pick.prediction === 'yes' && ma.home_scoring_rate >= 0.70 && ma.away_scoring_rate >= 0.70) return 0.5
    if (pick.prediction === 'no'  && (ma.home_clean_sheet_rate >= 0.40 || ma.away_clean_sheet_rate >= 0.40)) return 0.5
  }
  if (ma.market === 'moneyline') {
    if (pick.prediction === 'home' && ma.home_win_rate_at_home >= 0.60) return 0.5
    if (pick.prediction === 'away' && ma.away_win_rate_on_road >= 0.50) return 0.5
  }
  if (ma.market === 'total_points' && ma.line !== null) {
    if (pick.prediction === 'over'  && ma.combined_projected_total > ma.line + 5) return 0.5
    if (pick.prediction === 'under' && ma.combined_projected_total < ma.line - 5) return 0.5
  }
  return 0
}

// 0–10. Base weights are rule-based; replace with regression coefficients once
// 200+ resolved picks exist. The formula shape stays the same either way.
function scoreConfidence(
  pick: DBPick,
  homeForm: FormResult[],
  hitRate: PickAnalysis['market_hit_rate'],
  signals: PickAnalysis['signals'],
  marketAnalysis: MarketAnalysis,
): number {
  let score = 0

  score += Math.min(4, (pick.confidence / 100) * 4)

  if (pick.edge !== null && pick.edge > 0) {
    score += Math.min(2, pick.edge * 20)
  }

  if (hitRate !== null && hitRate.total >= 5) {
    if (hitRate.rate >= 0.7) score += 2
    else if (hitRate.rate >= 0.6) score += 1
  }

  const recentWins = homeForm.filter(r => r === 'W').length
  if (homeForm.length >= 3 && recentWins >= 3) score += 1

  if (signals.home_unbeaten_run >= 4) score += 0.5

  score += marketAlignmentBonus(pick, marketAnalysis)

  return Math.min(10, parseFloat(score.toFixed(1)))
}

// ── Public API ────────────────────────────────────────────────

/**
 * Compute stats-driven analysis for a pick.
 *
 * @param pick    The pick being analyzed (must include fixture + competition).
 * @param history All graded picks from the DB, newest-first, same sport.
 */
export function computeAnalysis(pick: ResolvedPick, history: ResolvedPick[]): PickAnalysis {
  const { home_team, away_team } = pick.fixture
  const competitionId = pick.fixture.competition.id
  const past = history.filter(p => p.id !== pick.id)

  const home_form      = deriveForm(home_team, past)
  const away_form      = deriveForm(away_team, past)
  const h2h            = deriveH2H(home_team, away_team, past)
  const market_hit_rate = marketHitRate(pick.market, competitionId, past)
  const signals        = deriveSignals(home_team, away_team, past)
  const market_analysis = computeMarketAnalysis(pick, past)
  const confidence_score = scoreConfidence(pick, home_form, market_hit_rate, signals, market_analysis)

  return {
    computed_at: new Date().toISOString(),
    market: pick.market,
    home_form,
    away_form,
    market_hit_rate,
    h2h,
    signals,
    market_analysis,
    confidence_score,
  }
}
