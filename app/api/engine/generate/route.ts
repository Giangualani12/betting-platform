// POST /api/engine/generate
// Reads upcoming fixtures + odds from DB and generates picks using the rules engine.
// Protected by INGEST_SECRET bearer token.
//
// Run AFTER /api/ingest/fixtures and /api/ingest/odds.
//
// Optional body: { "competitions": ["premier_league", "nba"] }

import { NextRequest, NextResponse } from 'next/server'
import { requireIngestAuth } from '@/lib/ingestion/auth'
import { FOOTBALL_COMPETITIONS, NBA_COMPETITION } from '@/lib/ingestion/config'
import { generatePicksForCompetition } from '@/lib/engine/generate-picks'

export async function POST(req: NextRequest) {
  const authError = requireIngestAuth(req)
  if (authError) return authError

  let filterSlugs: string[] | null = null
  try {
    const body = await req.json().catch(() => ({}))
    if (Array.isArray(body?.competitions)) filterSlugs = body.competitions
  } catch { /* no body */ }

  const allCompetitions = [...FOOTBALL_COMPETITIONS, NBA_COMPETITION]
  const targets = filterSlugs
    ? allCompetitions.filter(c => filterSlugs!.includes(c.slug))
    : allCompetitions

  const results = []

  for (const competition of targets) {
    try {
      const result = await generatePicksForCompetition(
        competition.dbId,
        competition.slug,
        competition.sport,
      )
      results.push(result)
      console.log(
        `[engine] ${competition.slug}: ${result.fixtures} fixtures, ` +
        `generated ${result.generated}, skipped ${result.skipped}`
      )
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      console.error(`[engine] ${competition.slug} failed:`, message)
      results.push({ competition: competition.slug, fixtures: 0, generated: 0, skipped: 0, error: message })
    }
  }

  const totalGenerated = results.reduce((s, r) => s + r.generated, 0)
  const totalErrors    = results.filter(r => r.error).length

  return NextResponse.json({
    ok: totalErrors === 0,
    summary: { totalGenerated, totalErrors, competitions: targets.length },
    results,
  })
}
