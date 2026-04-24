-- ============================================================
-- SEED: SAMPLE PICKS FOR DASHBOARD TESTING
-- Run in Supabase SQL Editor AFTER 0001_initial_schema.sql
-- ============================================================

-- ─── FIXTURES ────────────────────────────────────────────────
insert into fixtures (external_id, competition_id, home_team, away_team, kickoff_at, status)
values
  (
    'afc-cfc-2024-seed',
    (select id from competitions where slug = 'premier_league'),
    'Arsenal', 'Chelsea',
    now() + interval '5 hours',
    'scheduled'
  ),
  (
    'lal-bos-2024-seed',
    (select id from competitions where slug = 'nba'),
    'LA Lakers', 'Boston Celtics',
    now() + interval '8 hours',
    'scheduled'
  )
on conflict (external_id) do nothing;


-- ─── ODDS ─────────────────────────────────────────────────────
insert into odds (fixture_id, bookmaker, market, outcome, decimal_odds, american_odds)
values
  -- Arsenal vs Chelsea: 1X2
  ((select id from fixtures where external_id = 'afc-cfc-2024-seed'), 'Bet365', '1x2', 'home', 1.72, -139),
  ((select id from fixtures where external_id = 'afc-cfc-2024-seed'), 'Bet365', '1x2', 'draw', 3.60, 260),
  ((select id from fixtures where external_id = 'afc-cfc-2024-seed'), 'Bet365', '1x2', 'away', 4.50, 350),
  -- Arsenal vs Chelsea: O/U 2.5
  ((select id from fixtures where external_id = 'afc-cfc-2024-seed'), 'Bet365', 'over_under_2.5', 'over',  1.91, -110),
  ((select id from fixtures where external_id = 'afc-cfc-2024-seed'), 'Bet365', 'over_under_2.5', 'under', 1.91, -110),
  -- Arsenal vs Chelsea: BTTS
  ((select id from fixtures where external_id = 'afc-cfc-2024-seed'), 'Bet365', 'btts', 'yes', 1.85, -118),
  ((select id from fixtures where external_id = 'afc-cfc-2024-seed'), 'Bet365', 'btts', 'no',  1.95, -105),

  -- Lakers vs Celtics: Moneyline
  ((select id from fixtures where external_id = 'lal-bos-2024-seed'), 'DraftKings', 'moneyline', 'home', 1.65, -154),
  ((select id from fixtures where external_id = 'lal-bos-2024-seed'), 'DraftKings', 'moneyline', 'away', 2.20,  120),
  -- Lakers vs Celtics: Spread
  ((select id from fixtures where external_id = 'lal-bos-2024-seed'), 'DraftKings', 'spread', 'home', 1.91, -110),
  ((select id from fixtures where external_id = 'lal-bos-2024-seed'), 'DraftKings', 'spread', 'away', 1.91, -110),
  -- Lakers vs Celtics: Total
  ((select id from fixtures where external_id = 'lal-bos-2024-seed'), 'DraftKings', 'total_points', 'over',  1.91, -110),
  ((select id from fixtures where external_id = 'lal-bos-2024-seed'), 'DraftKings', 'total_points', 'under', 1.91, -110);


-- ─── PICKS ────────────────────────────────────────────────────
insert into picks (
  fixture_id, sport, market, prediction, line,
  confidence, value_rating, our_probability, market_probability, edge,
  recommended_stake, reasoning, tier_required,
  status, decimal_odds, american_odds, published_at
)
values
  -- PICK 1: Arsenal Home Win (FREE)
  (
    (select id from fixtures where external_id = 'afc-cfc-2024-seed'),
    'football', '1x2', 'home', null,
    71, 'medium', 0.6200, 0.5814, 0.0386,
    null,
    null,
    'free',
    'approved', 1.72, -139, now() - interval '30 minutes'
  ),

  -- PICK 2: Over 2.5 Goals Arsenal vs Chelsea (FREE)
  (
    (select id from fixtures where external_id = 'afc-cfc-2024-seed'),
    'football', 'over_under_2.5', 'over_2.5', 2.5,
    74, 'medium', 0.6300, 0.5236, 0.1064,
    null,
    null,
    'free',
    'approved', 1.91, -110, now() - interval '25 minutes'
  ),

  -- PICK 3: BTTS Yes Arsenal vs Chelsea (VIP)
  (
    (select id from fixtures where external_id = 'afc-cfc-2024-seed'),
    'football', 'btts', 'yes', null,
    79, 'high', 0.6700, 0.5405, 0.1295,
    3,
    'Arsenal avg 1.9 scored per home game, Chelsea avg 1.6 scored away. Both scored in 7 of last 8 H2H meetings at the Emirates. BTTS probability 67% vs market 54%. Strong edge.',
    'vip',
    'approved', 1.85, -118, now() - interval '20 minutes'
  ),

  -- PICK 4: Lakers Moneyline (VIP)
  (
    (select id from fixtures where external_id = 'lal-bos-2024-seed'),
    'basketball', 'moneyline', 'home', null,
    82, 'high', 0.7100, 0.6061, 0.1039,
    4,
    'Lakers +8.2 net rating at home last 10 games. Celtics on back-to-back — projected fatigue impact -3.5 pts. Model assigns 71% win probability vs market 61%. Significant edge at current odds.',
    'vip',
    'approved', 1.65, -154, now() - interval '15 minutes'
  );
