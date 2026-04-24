export interface OddsRow {
  id: number
  fixture_id: number
  bookmaker: string
  market: string
  outcome: string
  decimal_odds: number
  american_odds: number | null
  line: number | null
  implied_prob: number | null
}

export interface FixtureRow {
  id: number
  home_team: string
  away_team: string
  kickoff_at: string
  competition_id: number
}

export interface PickCandidate {
  fixture_id: number
  sport: 'football' | 'basketball'
  market: string
  prediction: string
  line: number | null
  confidence: number
  our_probability: number
  market_probability: number
  edge: number
  value_rating: 'low' | 'medium' | 'high'
  decimal_odds: number
  american_odds: number | null
  recommended_stake: number
  reasoning: string
  tier_required: 'free' | 'vip'
}

export interface GenerateResult {
  competition: string
  fixtures: number
  generated: number
  skipped: number
  error: string | null
}
