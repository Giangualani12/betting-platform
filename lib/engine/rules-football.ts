import type { OddsRow, PickCandidate } from './types'

// Remove bookmaker overround: normalise implied probs to sum to 1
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

export function analyzeFootball1x2(
  fixtureId: number,
  homeTeam: string,
  awayTeam: string,
  odds: OddsRow[]
): PickCandidate[] {
  const home = odds.find(o => o.outcome === 'home')
  const draw = odds.find(o => o.outcome === 'draw')
  const away = odds.find(o => o.outcome === 'away')
  if (!home || !draw || !away) return []

  const rawImplied = [
    1 / home.decimal_odds,
    1 / draw.decimal_odds,
    1 / away.decimal_odds,
  ]
  const [mHome, mDraw, mAway] = removeOverround(rawImplied)

  // Apply home advantage and reduce draw expectation
  const adj = [mHome + 0.025, mDraw - 0.010, mAway - 0.015]
  const adjSum = adj.reduce((a, b) => a + b, 0)
  const [oHome, oDraw, oAway] = adj.map(p => p / adjSum)

  const outcomes = [
    { key: 'home', odd: home, ourProb: oHome, marketProb: mHome, rawImp: rawImplied[0], label: homeTeam },
    { key: 'draw', odd: draw, ourProb: oDraw, marketProb: mDraw, rawImp: rawImplied[1], label: 'Draw' },
    { key: 'away', odd: away, ourProb: oAway, marketProb: mAway, rawImp: rawImplied[2], label: awayTeam },
  ]

  const candidates: PickCandidate[] = []

  for (const { key, odd, ourProb, marketProb, rawImp, label } of outcomes) {
    const edge = ourProb - marketProb
    if (edge < 0.02) continue

    const conf = toConfidence(edge)
    if (conf < 52) continue

    candidates.push({
      fixture_id:        fixtureId,
      sport:             'football',
      market:            '1x2',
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
      reasoning:         `${label}: estimated ${(ourProb * 100).toFixed(1)}% vs ${(marketProb * 100).toFixed(1)}% market. Edge ${(edge * 100).toFixed(1)}%.`,
      tier_required:     toTier(conf),
    })
  }

  // Return only the single best pick per fixture for this market
  candidates.sort((a, b) => b.edge - a.edge)
  return candidates.slice(0, 1)
}

export function analyzeFootballOverUnder(
  fixtureId: number,
  odds: OddsRow[]
): PickCandidate[] {
  const over  = odds.find(o => o.outcome === 'over')
  const under = odds.find(o => o.outcome === 'under')
  if (!over || !under) return []

  const rawImplied = [1 / over.decimal_odds, 1 / under.decimal_odds]
  const [mOver, mUnder] = removeOverround(rawImplied)

  // Slight lean toward over in modern top-flight football (~55% over rate)
  const adj = [mOver + 0.015, mUnder - 0.015]
  const adjSum = adj.reduce((a, b) => a + b, 0)
  const [oOver, oUnder] = adj.map(p => p / adjSum)

  const outcomes = [
    { key: 'over',  odd: over,  ourProb: oOver,  marketProb: mOver,  rawImp: rawImplied[0] },
    { key: 'under', odd: under, ourProb: oUnder, marketProb: mUnder, rawImp: rawImplied[1] },
  ]

  const candidates: PickCandidate[] = []

  for (const { key, odd, ourProb, marketProb, rawImp } of outcomes) {
    const edge = ourProb - marketProb
    if (edge < 0.02) continue

    const conf = toConfidence(edge)
    if (conf < 52) continue

    candidates.push({
      fixture_id:        fixtureId,
      sport:             'football',
      market:            'over_under_2.5',
      prediction:        key,
      line:              2.5,
      confidence:        conf,
      our_probability:   Math.round(ourProb * 10000) / 10000,
      market_probability: Math.round(marketProb * 10000) / 10000,
      edge:              Math.round(edge * 10000) / 10000,
      value_rating:      valueRating(edge),
      decimal_odds:      odd.decimal_odds,
      american_odds:     odd.american_odds,
      recommended_stake: toStake(conf),
      reasoning:         `${key.charAt(0).toUpperCase() + key.slice(1)} 2.5 goals: estimated ${(ourProb * 100).toFixed(1)}% vs ${(marketProb * 100).toFixed(1)}% market. Edge ${(edge * 100).toFixed(1)}%.`,
      tier_required:     toTier(conf),
    })
  }

  candidates.sort((a, b) => b.edge - a.edge)
  return candidates.slice(0, 1)
}

export function analyzeFootballBTTS(
  fixtureId: number,
  odds: OddsRow[]
): PickCandidate[] {
  const yes = odds.find(o => o.outcome === 'yes')
  const no  = odds.find(o => o.outcome === 'no')
  if (!yes || !no) return []

  const rawImplied = [1 / yes.decimal_odds, 1 / no.decimal_odds]
  const [mYes, mNo] = removeOverround(rawImplied)

  // Lean slightly toward BTTS yes — top leagues ~50–55% rate
  const adj = [mYes + 0.02, mNo - 0.02]
  const adjSum = adj.reduce((a, b) => a + b, 0)
  const [oYes, oNo] = adj.map(p => p / adjSum)

  const outcomes = [
    { key: 'yes', odd: yes, ourProb: oYes, marketProb: mYes, rawImp: rawImplied[0] },
    { key: 'no',  odd: no,  ourProb: oNo,  marketProb: mNo,  rawImp: rawImplied[1] },
  ]

  const candidates: PickCandidate[] = []

  for (const { key, odd, ourProb, marketProb, rawImp } of outcomes) {
    const edge = ourProb - marketProb
    if (edge < 0.02) continue

    const conf = toConfidence(edge)
    if (conf < 52) continue

    candidates.push({
      fixture_id:        fixtureId,
      sport:             'football',
      market:            'btts',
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
      reasoning:         `BTTS ${key}: estimated ${(ourProb * 100).toFixed(1)}% vs ${(marketProb * 100).toFixed(1)}% market. Edge ${(edge * 100).toFixed(1)}%.`,
      tier_required:     toTier(conf),
    })
  }

  candidates.sort((a, b) => b.edge - a.edge)
  return candidates.slice(0, 1)
}
