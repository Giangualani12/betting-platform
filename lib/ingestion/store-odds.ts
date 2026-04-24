// Matches Odds API events back to fixture rows in the DB, then upserts odds.
//
// Matching strategy:
//   1. Canonicalize home/away team names via team-aliases
//   2. Find a fixture where both teams match AND kickoff is within 24h of the odds event
//   3. Log unmatched events so aliases can be added later
//
// Dedup strategy (MVP):
//   Delete existing odds for the fixture+bookmaker+market combination, then insert fresh.
//   This is simpler than upsert on a composite key and avoids stale odds.

import { createRawAdminClient } from '@/lib/supabase/admin'
import { canonicalTeamName } from './team-aliases'
import type { NormalizedOdd, IngestResult } from './types'

interface OddsEvent {
  id:            string
  home_team:     string
  away_team:     string
  commence_time: string
}

interface FixtureRow {
  id:         number
  home_team:  string
  away_team:  string
  kickoff_at: string
}

function withinHours(a: string, b: string, hours: number): boolean {
  return Math.abs(new Date(a).getTime() - new Date(b).getTime()) < hours * 3_600_000
}

function matchFixture(
  event: OddsEvent,
  fixtures: FixtureRow[]
): FixtureRow | null {
  const home = canonicalTeamName(event.home_team)
  const away = canonicalTeamName(event.away_team)

  return fixtures.find(f =>
    canonicalTeamName(f.home_team) === home &&
    canonicalTeamName(f.away_team) === away &&
    withinHours(f.kickoff_at, event.commence_time, 24)
  ) ?? null
}

export async function storeOdds(
  odds: NormalizedOdd[],
  events: OddsEvent[],
  competitionDbId: number,
  competitionSlug: string
): Promise<IngestResult> {
  if (odds.length === 0) {
    return { competition: competitionSlug, inserted: 0, skipped: 0, error: null }
  }

  const supabase = createRawAdminClient()

  // 1. Load all fixtures for this competition (only scheduled/live — no need for finished)
  const { data: fixtures, error: fetchErr } = await supabase
    .from('fixtures')
    .select('id, home_team, away_team, kickoff_at')
    .eq('competition_id', competitionDbId)
    .in('status', ['scheduled', 'live'])

  if (fetchErr) {
    return { competition: competitionSlug, inserted: 0, skipped: 0, error: fetchErr.message }
  }

  const fixtureRows = (fixtures ?? []) as FixtureRow[]

  // 2. Build event-id → fixture-db-id map
  const eventToFixture = new Map<string, number>()
  let unmatched = 0

  for (const event of events) {
    const fixture = matchFixture(event, fixtureRows)
    if (fixture) {
      eventToFixture.set(`odds-api-${event.id}`, fixture.id)
    } else {
      console.warn(
        `[odds-ingest] No fixture match: ${event.home_team} vs ${event.away_team} ` +
        `(${event.commence_time}) in ${competitionSlug}`
      )
      unmatched++
    }
  }

  // 3. Group odds by fixture id + bookmaker + market for the delete-then-insert pattern
  const byKey = new Map<string, { fixtureId: number; bookmaker: string; market: string; rows: NormalizedOdd[] }>()

  for (const odd of odds) {
    const fixtureId = eventToFixture.get(odd.fixtureExternalId)
    if (!fixtureId) continue

    const key = `${fixtureId}:${odd.bookmaker}:${odd.market}`
    if (!byKey.has(key)) {
      byKey.set(key, { fixtureId, bookmaker: odd.bookmaker, market: odd.market, rows: [] })
    }
    byKey.get(key)!.rows.push(odd)
  }

  if (byKey.size === 0) {
    return { competition: competitionSlug, inserted: 0, skipped: unmatched, error: null }
  }

  let inserted = 0

  // 4. For each fixture+bookmaker+market group: delete old, insert fresh
  for (const { fixtureId, bookmaker, market, rows } of byKey.values()) {
    // Delete stale odds for this exact group
    await supabase
      .from('odds')
      .delete()
      .eq('fixture_id', fixtureId)
      .eq('bookmaker', bookmaker)
      .eq('market', market)

    // Insert fresh
    const insert = rows.map(o => ({
      fixture_id:    fixtureId,
      bookmaker:     o.bookmaker,
      market:        o.market,
      outcome:       o.outcome,
      decimal_odds:  o.decimalOdds,
      american_odds: o.americanOdds,
      line:          o.line,
    }))

    const { data, error } = await supabase.from('odds').insert(insert).select('id')
    if (!error) inserted += data?.length ?? 0
    else console.error(`[odds-ingest] Insert error ${competitionSlug}:`, error.message)
  }

  return { competition: competitionSlug, inserted, skipped: unmatched, error: null }
}
