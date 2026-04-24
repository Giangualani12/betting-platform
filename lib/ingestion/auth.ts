import { NextRequest, NextResponse } from 'next/server'

// Simple bearer token guard for ingest endpoints.
// Set INGEST_SECRET in .env.local to any random string.
// Call endpoints with: Authorization: Bearer <secret>
export function requireIngestAuth(req: NextRequest): NextResponse | null {
  const secret = process.env.INGEST_SECRET
  if (!secret) {
    return NextResponse.json({ error: 'INGEST_SECRET not configured' }, { status: 500 })
  }

  const auth = req.headers.get('authorization') ?? ''
  if (auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  return null // OK
}
