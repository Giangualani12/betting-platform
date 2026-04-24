// POST /api/grading/grade
// Grades all approved, unresolved picks whose fixture is finished and has scores.
// Protected by INGEST_SECRET bearer token.
//
// Run AFTER /api/ingest/fixtures so fixture statuses and scores are current.

import { NextRequest, NextResponse } from 'next/server'
import { requireIngestAuth } from '@/lib/ingestion/auth'
import { gradeUnresolved } from '@/lib/grading/grade-picks'

export async function POST(req: NextRequest) {
  const authError = requireIngestAuth(req)
  if (authError) return authError

  try {
    const result = await gradeUnresolved()
    console.log(`[grading/grade] graded=${result.graded} skipped=${result.skipped} errors=${result.errors}`)
    return NextResponse.json({ ok: result.errors === 0, ...result })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error('[grading/grade]', message)
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}
