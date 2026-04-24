// Provider: The Odds API (events endpoint — replaces API-Sports Basketball)
// Endpoint: https://api.the-odds-api.com/v4/sports/basketball_nba/events
// Cost:     0 credits per request
// Reason:   API-Sports free plan blocks ?next parameter for basketball too.
//
// External ID format: "odds-api-{event.id}"

import type { NormalizedFixture } from './types'
import type { CompetitionConfig } from './config'

const BASE = 'https://api.the-odds-api.com/v4'

interface OddsApiEvent {
  id:            string
  home_team:     string
  away_team:     string
  commence_time: string
}

export async function fetchNBAFixtures(
  competition: CompetitionConfig,
  apiKey: string
): Promise<NormalizedFixture[]> {
  const params = new URLSearchParams({ apiKey, dateFormat: 'iso' })

  const res = await fetch(
    `${BASE}/sports/${competition.oddsApiKey}/events?${params}`,
    { signal: AbortSignal.timeout(30_000) }
  )

  if (res.status === 404) return []
  if (!res.ok) throw new Error(`Odds API events NBA: HTTP ${res.status}`)

  const events = await res.json() as OddsApiEvent[]
  if (!Array.isArray(events)) return []

  return events.map(e => ({
    externalId:      `odds-api-${e.id}`,
    competitionDbId: competition.dbId,
    homeTeam:        e.home_team,
    awayTeam:        e.away_team,
    kickoffAt:       e.commence_time,
    status:          'scheduled' as const,
    homeScore:       null,
    awayScore:       null,
  }))
}
