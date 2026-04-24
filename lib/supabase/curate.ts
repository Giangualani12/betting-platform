import type { PickWithRelations } from './picks-types'

// Lower number = higher priority market.
// 1x2/moneyline are directional outcome picks — most legible to users.
// O/U and spread are second. BTTS and totals are most niche.
const MARKET_PRIORITY: Record<string, number> = {
  '1x2':            1,
  'moneyline':      1,
  'over_under_2.5': 2,
  'spread':         2,
  'btts':           3,
  'total_points':   3,
}

function pickScore(p: PickWithRelations): number {
  return p.analysis_data?.confidence_score ?? (p.edge ?? 0) * 100
}

/**
 * Curate picks for the dashboard feed.
 *
 * Rules applied in order:
 * 1. Keep only the single best pick per fixture.
 *    "Best" = highest confidence_score (falling back to edge), with market
 *    priority as a tiebreak — outcome markets (1x2, moneyline) beat totals.
 * 2. Sort the resulting list by edge DESC so the highest-value picks lead.
 *
 * The free/VIP slice (5 vs all) is still done in the page — this function
 * only removes the per-fixture duplication that makes the feed feel spammy.
 */
export function curateDashboardPicks(picks: PickWithRelations[]): PickWithRelations[] {
  // Step 1: best pick per fixture
  const byFixture = new Map<number, PickWithRelations>()

  for (const pick of picks) {
    const fixtureId = pick.fixture.id
    const existing  = byFixture.get(fixtureId)

    if (!existing) {
      byFixture.set(fixtureId, pick)
      continue
    }

    const pickScoreVal     = pickScore(pick)
    const existingScoreVal = pickScore(existing)

    if (pickScoreVal > existingScoreVal) {
      byFixture.set(fixtureId, pick)
      continue
    }

    if (pickScoreVal === existingScoreVal) {
      const pickPriority     = MARKET_PRIORITY[pick.market]     ?? 99
      const existingPriority = MARKET_PRIORITY[existing.market] ?? 99
      if (pickPriority < existingPriority) {
        byFixture.set(fixtureId, pick)
      }
    }
  }

  // Step 2: sort by edge DESC — highest value picks lead the feed
  return Array.from(byFixture.values())
    .sort((a, b) => (b.edge ?? 0) - (a.edge ?? 0))
}
