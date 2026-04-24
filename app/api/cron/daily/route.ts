// GET /api/cron/daily
// Orchestrates the full daily data pipeline in sequence:
//   1. ingest fixtures  → 2. ingest odds  → 3. generate picks
//   4. grade results    → 5. rebuild snapshots
//
// Invoked automatically by Vercel Cron at 06:00 UTC every day.
// Vercel sends "Authorization: Bearer $CRON_SECRET" — we validate that header.
// Each internal step uses INGEST_SECRET so existing auth is unchanged.

import { NextRequest, NextResponse } from 'next/server'

interface StepResult {
  ok: boolean
  status: number
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data: any
}

async function runStep(baseUrl: string, path: string, ingestSecret: string): Promise<StepResult> {
  try {
    const res = await fetch(`${baseUrl}${path}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${ingestSecret}`,
        'Content-Type': 'application/json',
      },
    })
    const data = await res.json().catch(() => null)
    return { ok: res.ok, status: res.status, data }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    return { ok: false, status: 0, data: { error: message } }
  }
}

export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET
  if (!cronSecret) {
    return NextResponse.json({ error: 'CRON_SECRET not configured' }, { status: 500 })
  }

  const authHeader = req.headers.get('authorization')
  if (authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const ingestSecret = process.env.INGEST_SECRET
  if (!ingestSecret) {
    return NextResponse.json({ error: 'INGEST_SECRET not configured' }, { status: 500 })
  }

  // Derive base URL: prefer explicit env var, fall back to Vercel deployment URL.
  const baseUrl =
    process.env.NEXT_PUBLIC_BASE_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null)

  if (!baseUrl) {
    return NextResponse.json(
      { error: 'Cannot resolve base URL. Set NEXT_PUBLIC_BASE_URL.' },
      { status: 500 }
    )
  }

  const ranAt = new Date().toISOString()
  console.log(`[cron/daily] starting pipeline at ${ranAt}`)

  const steps = [
    { name: 'fixtures',  path: '/api/ingest/fixtures' },
    { name: 'odds',      path: '/api/ingest/odds'     },
    { name: 'generate',  path: '/api/engine/generate' },
    { name: 'grade',     path: '/api/grading/grade'   },
    { name: 'snapshot',  path: '/api/grading/snapshot'},
  ]

  const results: Record<string, StepResult> = {}

  for (const step of steps) {
    console.log(`[cron/daily] running step: ${step.name}`)
    results[step.name] = await runStep(baseUrl, step.path, ingestSecret)
    console.log(`[cron/daily] ${step.name} → status ${results[step.name].status}`)
  }

  const allOk = Object.values(results).every(r => r.ok)
  const failedSteps = Object.entries(results)
    .filter(([, r]) => !r.ok)
    .map(([name]) => name)

  console.log(
    allOk
      ? `[cron/daily] pipeline completed successfully`
      : `[cron/daily] pipeline finished with failures: ${failedSteps.join(', ')}`
  )

  return NextResponse.json({
    ok: allOk,
    ran_at: ranAt,
    failed_steps: failedSteps,
    results,
  })
}
