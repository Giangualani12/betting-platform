// POST /api/ingest/fixtures
// Fetches upcoming fixtures from The Odds API (events endpoint, 0 credits) and upserts them.
// Protected by INGEST_SECRET bearer token.
// Runs competitions with concurrency=4 to avoid 429s from The Odds API.
//
// Optional body: { "competitions": ["premier_league", "nba"] }
// Omit body to run all competitions.

import { NextRequest, NextResponse } from 'next/server'
import { requireIngestAuth } from '@/lib/ingestion/auth'
import { FOOTBALL_COMPETITIONS, NBA_COMPETITION } from '@/lib/ingestion/config'
import { fetchFootballFixtures } from '@/lib/ingestion/football-fixtures'
import { fetchNBAFixtures } from '@/lib/ingestion/nba-fixtures'
import { storeFixtures } from '@/lib/ingestion/store-fixtures'
import type { CompetitionConfig } from '@/lib/ingestion/config'
import type { IngestResult } from '@/lib/ingestion/types'

async function ingestOne(competition: CompetitionConfig, apiKey: string): Promise<IngestResult> {
  try {
    const fixtures = competition.sport === 'football'
      ? await fetchFootballFixtures(competition, apiKey)
      : await fetchNBAFixtures(competition, apiKey)

    const result = await storeFixtures(fixtures, competition.slug)
    console.log(`[fixtures] ${competition.slug}: fetched ${fixtures.length}, inserted ${result.inserted}`)
    return result
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error(`[fixtures] ${competition.slug} failed:`, message)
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

  const apiKey = process.env.ODDS_API_KEY
  if (!apiKey) {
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
    targets.map(c => () => ingestOne(c, apiKey)),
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
