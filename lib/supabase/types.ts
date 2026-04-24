export type Sport = 'football' | 'basketball'

// ─── Analysis ────────────────────────────────────────────────
export type FormResult = 'W' | 'D' | 'L'

// Market-specific analysis shapes — stored inside PickAnalysis.market_analysis (JSONB)
// sample_size = number of unique scored fixtures found in history for these teams

export interface Football1x2Analysis {
  market: '1x2'
  home_win_rate: number            // home team overall win rate across all venues
  draw_rate_home_venue: number     // draw rate in home team's home games specifically
  away_win_rate: number            // away team overall win rate across all venues
  home_goals_scored_avg: number    // avg goals scored by home team in home games
  home_goals_conceded_avg: number
  away_goals_scored_avg: number    // avg goals scored by away team in away games
  away_goals_conceded_avg: number
  home_form_at_home: FormResult[]  // home team's last 5 home-venue results
  away_form_on_road: FormResult[]  // away team's last 5 away-venue results
  sample_size: number
}

export interface FootballOverUnderAnalysis {
  market: 'over_under_2.5'
  home_avg_goals_total: number  // avg total goals (both teams) in home team's games
  away_avg_goals_total: number  // avg total goals in away team's games
  combined_avg: number          // average of both — proxy for expected match total
  home_over25_rate: number      // % of home team's games that went over 2.5
  away_over25_rate: number
  sample_size: number
}

export interface FootballBTTSAnalysis {
  market: 'btts'
  home_scoring_rate: number        // % of games home team scored ≥1
  away_scoring_rate: number
  home_clean_sheet_rate: number    // % of home team's home games where they kept a CS
  away_clean_sheet_rate: number    // % of away team's away games where they kept a CS
  btts_rate_in_home_games: number  // BTTS % across home team's games
  btts_rate_in_away_games: number
  sample_size: number
}

export interface NBAMoneylineAnalysis {
  market: 'moneyline'
  home_win_rate: number          // home team win rate all venues
  away_win_rate: number
  home_win_rate_at_home: number  // home team win rate at home specifically
  away_win_rate_on_road: number
  home_avg_point_margin: number  // positive = winning by X on average
  away_avg_point_margin: number
  sample_size: number
}

export interface NBATotalPointsAnalysis {
  market: 'total_points'
  line: number | null
  home_avg_points_scored: number
  home_avg_points_allowed: number
  away_avg_points_scored: number
  away_avg_points_allowed: number
  combined_projected_total: number  // estimated game total based on both teams' averages
  home_over_rate: number            // % of home team's games exceeding the line
  away_over_rate: number
  sample_size: number
}

export type MarketAnalysis =
  | Football1x2Analysis
  | FootballOverUnderAnalysis
  | FootballBTTSAnalysis
  | NBAMoneylineAnalysis
  | NBATotalPointsAnalysis
  | null

export interface PickAnalysis {
  computed_at: string
  market: string

  // Last-5 results for each team, all venues (index 0 = most recent)
  home_form: FormResult[]
  away_form: FormResult[]

  // Our pick hit rate for this market × competition
  market_hit_rate: {
    total: number
    wins: number
    rate: number  // 0–1
  } | null

  // Head-to-head record from historical graded fixtures
  h2h: {
    total: number
    home_wins: number
    draws: number
    away_wins: number
  } | null

  // Rule-based signals
  signals: {
    draw_trend: boolean       // home team drew ≥4 of last 8 home games (football)
    away_poor_form: boolean   // away team lost ≥3 of last 5 away games
    home_unbeaten_run: number // current consecutive unbeaten games (home team)
  }

  // Market-specific stats — shape depends on pick.market
  market_analysis: MarketAnalysis

  // 0–10 composite score; evolves to model-based once data volume is sufficient
  confidence_score: number
}
export type PickStatus = 'pending' | 'approved' | 'rejected'
export type PickResult = 'win' | 'loss' | 'push' | 'void' | null
export type Tier = 'free' | 'vip'
export type ValueRating = 'low' | 'medium' | 'high'
export type SubscriptionStatus = 'active' | 'inactive' | 'trialing' | 'canceled' | 'past_due'

export interface Profile {
  id: string
  email: string
  tier: Tier
  is_admin: boolean
  stripe_customer_id: string | null
  stripe_subscription_id: string | null
  subscription_status: SubscriptionStatus
  created_at: string
}

export interface Competition {
  id: number
  slug: string
  name: string
  sport: Sport
  country: string
  tier: number
  api_football_id: number | null
  odds_api_key: string | null
  active: boolean
}

export interface Fixture {
  id: number
  external_id: string
  competition_id: number
  sport: Sport
  home_team: string
  away_team: string
  kickoff_at: string
  status: 'scheduled' | 'live' | 'finished' | 'postponed'
  home_score: number | null
  away_score: number | null
  raw_data: Record<string, unknown> | null
  created_at: string
  competition?: Competition
}

export interface Odds {
  id: number
  fixture_id: number
  bookmaker: string
  market: string
  outcome: string
  decimal_odds: number
  american_odds: number | null
  line: number | null
  implied_prob: number | null
  fetched_at: string
}

export interface Pick {
  id: number
  fixture_id: number
  sport: Sport
  market: string
  prediction: string
  line: number | null
  confidence: number
  value_rating: ValueRating
  our_probability: number | null
  market_probability: number | null
  edge: number | null
  recommended_stake: number | null
  reasoning: string | null
  tier_required: Tier
  status: PickStatus
  result: PickResult
  decimal_odds: number | null
  american_odds: number | null
  published_at: string | null
  graded_at: string | null
  created_at: string
  analysis_data: PickAnalysis | null
  fixture?: Fixture
}

export interface PerformanceSnapshot {
  id: number
  date: string
  sport: Sport | null
  competition: string | null
  total_picks: number
  wins: number
  losses: number
  pushes: number
  voids: number
  win_rate: number | null
  roi: number | null
  created_at: string
}

export type Database = {
  public: {
    Tables: {
      profiles: { Row: Profile; Insert: Omit<Profile, 'created_at'>; Update: Partial<Profile> }
      competitions: { Row: Competition; Insert: Omit<Competition, 'id'>; Update: Partial<Competition> }
      fixtures: { Row: Fixture; Insert: Omit<Fixture, 'id' | 'created_at' | 'sport'>; Update: Partial<Fixture> }
      odds: { Row: Odds; Insert: Omit<Odds, 'id'>; Update: Partial<Odds> }
      picks: { Row: Pick; Insert: Omit<Pick, 'id' | 'created_at' | 'analysis_data'>; Update: Partial<Pick> }
      performance_snapshots: { Row: PerformanceSnapshot; Insert: Omit<PerformanceSnapshot, 'id' | 'created_at'>; Update: Partial<PerformanceSnapshot> }
    }
  }
}
