import { createRawAdminClient } from '@/lib/supabase/admin'
import type { PickResult } from '@/lib/supabase/types'

export interface GradeResult {
  graded: number
  skipped: number
  errors: number
}

// Pure function — no DB access. Returns null for unknown market/prediction combos.
export function gradePick(
  sport: string,
  market: string,
  prediction: string,
  line: number | null,
  homeScore: number,
  awayScore: number,
): PickResult {
  if (sport === 'football') {
    if (market === '1x2') {
      const diff = homeScore - awayScore
      if (prediction === 'home') return diff > 0 ? 'win' : 'loss'
      if (prediction === 'away') return diff < 0 ? 'win' : 'loss'
      if (prediction === 'draw') return diff === 0 ? 'win' : 'loss'
    }

    if (market === 'over_under_2.5') {
      const total = homeScore + awayScore
      const threshold = line ?? 2.5
      if (total > threshold) return prediction === 'over'  ? 'win' : 'loss'
      if (total < threshold) return prediction === 'under' ? 'win' : 'loss'
      return 'push' // exact integer total == whole-number line
    }

    if (market === 'btts') {
      const both = homeScore > 0 && awayScore > 0
      if (prediction === 'yes') return both ? 'win' : 'loss'
      if (prediction === 'no')  return both ? 'loss' : 'win'
    }
  }

  if (sport === 'basketball') {
    if (market === 'moneyline') {
      if (prediction === 'home') return homeScore > awayScore ? 'win' : 'loss'
      if (prediction === 'away') return awayScore > homeScore ? 'win' : 'loss'
      // NBA never ties — if scores are somehow equal, void
      return 'void'
    }

    if (market === 'spread' && line !== null) {
      // line is the handicap on the picked team (e.g. home=-5.5, away=+5.5)
      const effective = prediction === 'home' ? homeScore + line : awayScore + line
      const opponent  = prediction === 'home' ? awayScore : homeScore
      if (effective > opponent) return 'win'
      if (effective < opponent) return 'loss'
      return 'push'
    }

    if (market === 'total_points' && line !== null) {
      const total = homeScore + awayScore
      if (total > line) return prediction === 'over'  ? 'win' : 'loss'
      if (total < line) return prediction === 'under' ? 'win' : 'loss'
      return 'push'
    }
  }

  return 'void'
}

type UnresolvableRow = {
  id: number
  sport: string
  market: string
  prediction: string
  line: number | null
  fixture_id: number
}

export async function gradeUnresolved(): Promise<GradeResult> {
  const supabase = createRawAdminClient()

  // Step 1: finished fixtures that have both scores recorded
  const { data: finishedFixtures, error: fixErr } = await supabase
    .from('fixtures')
    .select('id, home_score, away_score')
    .eq('status', 'finished')
    .not('home_score', 'is', null)
    .not('away_score', 'is', null)

  if (fixErr) throw new Error(`fixtures fetch: ${fixErr.message}`)
  if (!finishedFixtures || finishedFixtures.length === 0) return { graded: 0, skipped: 0, errors: 0 }

  const fixtureIds = finishedFixtures.map(f => f.id)
  const scoreMap   = new Map(finishedFixtures.map(f => [
    f.id,
    { home: f.home_score as number, away: f.away_score as number },
  ]))

  // Step 2: approved picks that have no result yet
  const { data: picks, error: pickErr } = await supabase
    .from('picks')
    .select('id, sport, market, prediction, line, fixture_id')
    .eq('status', 'approved')
    .is('result', null)
    .in('fixture_id', fixtureIds)

  if (pickErr) throw new Error(`picks fetch: ${pickErr.message}`)
  if (!picks || picks.length === 0) return { graded: 0, skipped: 0, errors: 0 }

  let graded = 0, skipped = 0, errors = 0
  const now = new Date().toISOString()

  for (const pick of picks as UnresolvableRow[]) {
    const scores = scoreMap.get(pick.fixture_id)
    if (!scores) { skipped++; continue }

    const result = gradePick(
      pick.sport, pick.market, pick.prediction, pick.line,
      scores.home, scores.away,
    )

    const { error: updErr } = await supabase
      .from('picks')
      .update({ result, graded_at: now })
      .eq('id', pick.id)

    if (updErr) {
      console.error(`[grade] pick ${pick.id}:`, updErr.message)
      errors++
    } else {
      graded++
    }
  }

  return { graded, skipped, errors }
}
