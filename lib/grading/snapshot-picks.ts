import { createRawAdminClient } from '@/lib/supabase/admin'

export interface SnapshotResult {
  upserted: number
  errors: number
}

type GradedPickRow = {
  id: number
  sport: string
  result: 'win' | 'loss' | 'push' | 'void'
  decimal_odds: number | null
  fixture: { kickoff_at: string }
}

// Rebuilds all sport-level (competition=null) snapshots from scratch.
// Idempotent: safe to call multiple times.
export async function rebuildSnapshots(): Promise<SnapshotResult> {
  const supabase = createRawAdminClient()

  const { data: picks, error } = await supabase
    .from('picks')
    .select('id, sport, result, decimal_odds, fixture:fixtures!inner(kickoff_at)')
    .eq('status', 'approved')
    .in('result', ['win', 'loss', 'push', 'void'])

  if (error) throw new Error(`picks fetch: ${error.message}`)

  const rows = (picks ?? []) as unknown as GradedPickRow[]

  // Group by YYYY-MM-DD + sport (date comes from the game's kickoff)
  const groups = new Map<string, GradedPickRow[]>()
  for (const p of rows) {
    const date = p.fixture.kickoff_at.slice(0, 10)
    const key  = `${date}|${p.sport}`
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key)!.push(p)
  }

  if (groups.size === 0) return { upserted: 0, errors: 0 }

  // NULL is DISTINCT in Postgres unique constraints by default, so we cannot
  // use onConflict to upsert when competition IS NULL.  Delete + insert is safe.
  for (const key of groups.keys()) {
    const [date, sport] = key.split('|')
    await supabase
      .from('performance_snapshots')
      .delete()
      .eq('date', date)
      .eq('sport', sport)
      .is('competition', null)
  }

  let upserted = 0, errors = 0

  for (const [key, group] of groups) {
    const [date, sport] = key.split('|')

    const wins   = group.filter(p => p.result === 'win').length
    const losses = group.filter(p => p.result === 'loss').length
    const pushes = group.filter(p => p.result === 'push').length
    const voids  = group.filter(p => p.result === 'void').length
    const total  = group.length
    const graded = wins + losses + pushes

    const win_rate = graded > 0
      ? Math.round((wins / graded) * 10000) / 10000
      : null

    // ROI per graded pick: win = decimal_odds - 1 unit, loss = -1 unit, push/void = 0
    const profit = group.reduce((sum, p) => {
      if (p.result === 'win')  return sum + (p.decimal_odds ? p.decimal_odds - 1 : 1)
      if (p.result === 'loss') return sum - 1
      return sum
    }, 0)
    const roi = graded > 0
      ? Math.round((profit / graded) * 10000) / 10000
      : null

    const { error: insErr } = await supabase
      .from('performance_snapshots')
      .insert({ date, sport, competition: null, total_picks: total, wins, losses, pushes, voids, win_rate, roi })

    if (insErr) {
      console.error(`[snapshot] ${key}:`, insErr.message)
      errors++
    } else {
      upserted++
    }
  }

  return { upserted, errors }
}
