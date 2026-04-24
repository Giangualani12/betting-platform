import type { OddsRow, PickCandidate } from './types'

function removeOverround(probs: number[]): number[] {
  const sum = probs.reduce((a, b) => a + b, 0)
  return probs.map(p => p / sum)
}

function valueRating(edge: number): 'low' | 'medium' | 'high' {
  if (edge >= 0.07) return 'high'
  if (edge >= 0.04) return 'medium'
  return 'low'
}

function toConfidence(edge: number): number {
  return Math.min(90, Math.round(50 + edge * 250))
}

function toStake(conf: number): number {
  if (conf >= 80) return 4
  if (conf >= 70) return 3
  if (conf >= 60) return 2
  return 1
}

function toTier(conf: number): 'free' | 'vip' {
  return conf >= 65 ? 'vip' : 'free'
}

export function analyzeNBAMoneyline(
  fixtureId: number,
  homeTeam: string,
  awayTeam: string,
  odds: OddsRow[]
): PickCandidate[] {
  const home = odds.find(o => o.outcome === 'home')
  const away = odds.find(o => o.outcome === 'away')
  if (!home || !away) return []

  const rawImplied = [1 / home.decimal_odds, 1 / away.decimal_odds]
  const [mHome, mAway] = removeOverround(rawImplied)

  // NBA home court advantage is measurable (~3%)
  const adj = [mHome + 0.03, mAway - 0.03]
  const adjSum = adj.reduce((a, b) => a + b, 0)
  const [oHome, oAway] = adj.map(p => p / adjSum)

  const outcomes = [
    { key: 'home', odd: home, ourProb: oHome, marketProb: mHome, rawImp: rawImplied[0], label: homeTeam },
    { key: 'away', odd: away, ourProb: oAway, marketProb: mAway, rawImp: rawImplied[1], label: awayTeam },
  ]

  const candidates: PickCandidate[] = []

  for (const { key, odd, ourProb, marketProb, rawImp, label } of outcomes) {
    const edge = ourProb - marketProb
    if (edge < 0.025) continue

    const conf = toConfidence(edge)
    if (conf < 52) continue

    candidates.push({
      fixture_id:        fixtureId,
      sport:             'basketball',
      market:            'moneyline',
      prediction:        key,
      line:              null,
      confidence:        conf,
      our_probability:   Math.round(ourProb * 10000) / 10000,
      market_probability: Math.round(marketProb * 10000) / 10000,
      edge:              Math.round(edge * 10000) / 10000,
      value_rating:      valueRating(edge),
      decimal_odds:      odd.decimal_odds,
      american_odds:     odd.american_odds,
      recommended_stake: toStake(conf),
      reasoning:         `${label} ML: estimated ${(ourProb * 100).toFixed(1)}% vs ${(marketProb * 100).toFixed(1)}% market. Edge ${(edge * 100).toFixed(1)}%.`,
      tier_required:     toTier(conf),
    })
  }

  candidates.sort((a, b) => b.edge - a.edge)
  return candidates.slice(0, 1)
}

export function analyzeNBASpread(
  fixtureId: number,
  homeTeam: string,
  awayTeam: string,
  odds: OddsRow[]
): PickCandidate[] {
  const home = odds.find(o => o.outcome === 'home')
  const away = odds.find(o => o.outcome === 'away')
  if (!home || !away) return []

  const rawImplied = [1 / home.decimal_odds, 1 / away.decimal_odds]
  const [mHome, mAway] = removeOverround(rawImplied)

  // Slight home advantage on spread as well
  const adj = [mHome + 0.02, mAway - 0.02]
  const adjSum = adj.reduce((a, b) => a + b, 0)
  const [oHome, oAway] = adj.map(p => p / adjSum)

  const outcomes = [
    { key: 'home', odd: home, ourProb: oHome, marketProb: mHome, rawImp: rawImplied[0], label: homeTeam },
    { key: 'away', odd: away, ourProb: oAway, marketProb: mAway, rawImp: rawImplied[1], label: awayTeam },
  ]

  const candidates: PickCandidate[] = []

  for (const { key, odd, ourProb, marketProb, rawImp, label } of outcomes) {
    const edge = ourProb - marketProb
    if (edge < 0.025) continue

    const conf = toConfidence(edge)
    if (conf < 52) continue

    const lineStr = odd.line !== null ? ` (${odd.line > 0 ? '+' : ''}${odd.line})` : ''

    candidates.push({
      fixture_id:        fixtureId,
      sport:             'basketball',
      market:            'spread',
      prediction:        key,
      line:              odd.line,
      confidence:        conf,
      our_probability:   Math.round(ourProb * 10000) / 10000,
      market_probability: Math.round(marketProb * 10000) / 10000,
      edge:              Math.round(edge * 10000) / 10000,
      value_rating:      valueRating(edge),
      decimal_odds:      odd.decimal_odds,
      american_odds:     odd.american_odds,
      recommended_stake: toStake(conf),
      reasoning:         `${label} spread${lineStr}: estimated ${(ourProb * 100).toFixed(1)}% vs ${(marketProb * 100).toFixed(1)}% market. Edge ${(edge * 100).toFixed(1)}%.`,
      tier_required:     toTier(conf),
    })
  }

  candidates.sort((a, b) => b.edge - a.edge)
  return candidates.slice(0, 1)
}

export function analyzeNBATotalPoints(
  fixtureId: number,
  odds: OddsRow[]
): PickCandidate[] {
  const over  = odds.find(o => o.outcome === 'over')
  const under = odds.find(o => o.outcome === 'under')
  if (!over || !under) return []

  const rawImplied = [1 / over.decimal_odds, 1 / under.decimal_odds]
  // No strong prior for NBA totals — overround removal is the only signal
  const [mOver, mUnder] = removeOverround(rawImplied)

  const outcomes = [
    { key: 'over',  odd: over,  ourProb: mOver,  marketProb: mOver,  rawImp: rawImplied[0] },
    { key: 'under', odd: under, ourProb: mUnder, marketProb: mUnder, rawImp: rawImplied[1] },
  ]

  const candidates: PickCandidate[] = []

  for (const { key, odd, ourProb, marketProb, rawImp } of outcomes) {
    const edge = ourProb - marketProb
    if (edge < 0.025) continue

    const conf = toConfidence(edge)
    if (conf < 52) continue

    const line = over.line
    const lineStr = line !== null ? ` ${line}` : ''

    candidates.push({
      fixture_id:        fixtureId,
      sport:             'basketball',
      market:            'total_points',
      prediction:        key,
      line:              line,
      confidence:        conf,
      our_probability:   Math.round(ourProb * 10000) / 10000,
      market_probability: Math.round(marketProb * 10000) / 10000,
      edge:              Math.round(edge * 10000) / 10000,
      value_rating:      valueRating(edge),
      decimal_odds:      odd.decimal_odds,
      american_odds:     odd.american_odds,
      recommended_stake: toStake(conf),
      reasoning:         `Total${lineStr} ${key}: estimated ${(ourProb * 100).toFixed(1)}% vs ${(marketProb * 100).toFixed(1)}% market. Edge ${(edge * 100).toFixed(1)}%.`,
      tier_required:     toTier(conf),
    })
  }

  candidates.sort((a, b) => b.edge - a.edge)
  return candidates.slice(0, 1)
}
