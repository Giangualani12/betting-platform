// POST /api/ingest/odds
// Fetches bookmaker odds from The Odds API and stores them against matched fixtures.
// Protected by INGEST_SECRET bearer token.
// Runs competitions with concurrency=4 to avoid 429s from The Odds API.
//
// Run AFTER /api/ingest/fixtures — odds are matched to existing fixture rows.
//
// Optional body: { "competitions": ["premier_league", "nba"] }

import { NextRequest, NextResponse } from 'next/server'
import { requireIngestAuth } from '@/lib/ingestion/auth'
import { FOOTBALL_COMPETITIONS, NBA_COMPETITION } from '@/lib/ingestion/config'
import type { CompetitionConfig } from '@/lib/ingestion/config'
import { fetchFootballOddsWithMeta } from '@/lib/ingestion/football-odds'
import { fetchNBAOddsWithMeta } from '@/lib/ingestion/nba-odds'
import { storeOdds } from '@/lib/ingestion/store-odds'
import type { IngestResult } from '@/lib/ingestion/types'

async function ingestOne(competition: CompetitionConfig, oddsApiKey: string): Promise<IngestResult> {
  try {
    const { odds, events } = competition.sport === 'football'
      ? await fetchFootballOddsWithMeta(competition, oddsApiKey)
      : await fetchNBAOddsWithMeta(competition, oddsApiKey)

    const result = await storeOdds(odds, events, competition.dbId, competition.slug)
    console.log(
      `[odds] ${competition.slug}: ${events.length} events, ` +
      `${odds.length} odd rows, inserted ${result.inserted}, unmatched ${result.skipped}`
    )
    return result
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error(`[odds] ${competition.slug} failed:`, message)
    return { competition: competition.slug, inserted: 0, skipped: 0, error: message }
  }
}

async function withConcurrency<T>(
  tasks: Array<() => Promise<T>>,
  limit: number
): Promise<T[]> {
  const results: T[] = []
  let i = 0
  async function worker() {
    while (i < tasks.length) {
      const idx = i++
      results[idx] = await tasks[idx]()
    }
  }
  await Promise.all(Array.from({ length: limit }, worker))
  return results
}

export async function POST(req: NextRequest) {
  const authError = requireIngestAuth(req)
  if (authError) return authError

  const oddsApiKey = process.env.ODDS_API_KEY
  if (!oddsApiKey) {
    return NextResponse.json({ error: 'ODDS_API_KEY not set' }, { status: 500 })
  }

  let filterSlugs: string[] | null = null
  try {
    const body = await req.json().catch(() => ({}))
    if (Array.isArray(body?.competitions)) filterSlugs = body.competitions
  } catch { /* no body */ }

  const allCompetitions = [...FOOTBALL_COMPETITIONS, NBA_COMPETITION]
  const targets = filterSlugs
    ? allCompetitions.filter(c => filterSlugs!.includes(c.slug))
    : allCompetitions

  const results = await withConcurrency(
    targets.map(c => () => ingestOne(c, oddsApiKey)),
    4
  )

  const totalInserted = results.reduce((s, r) => s + r.inserted, 0)
  const totalErrors   = results.filter(r => r.error).length

  return NextResponse.json({
    ok: totalErrors === 0,
    summary: { totalInserted, totalErrors, competitions: targets.length },
    results,
  })
}
