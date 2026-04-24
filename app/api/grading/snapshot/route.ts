// POST /api/grading/snapshot
// Rebuilds performance_snapshots from all graded picks (idempotent).
// Protected by INGEST_SECRET bearer token.
//
// Run AFTER /api/grading/grade.

import { NextRequest, NextResponse } from 'next/server'
import { requireIngestAuth } from '@/lib/ingestion/auth'
import { rebuildSnapshots } from '@/lib/grading/snapshot-picks'

export async function POST(req: NextRequest) {
  const authError = requireIngestAuth(req)
  if (authError) return authError

  try {
    const result = await rebuildSnapshots()
    console.log(`[grading/snapshot] upserted=${result.upserted} errors=${result.errors}`)
    return NextResponse.json({ ok: result.errors === 0, ...result })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error('[grading/snapshot]', message)
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}
