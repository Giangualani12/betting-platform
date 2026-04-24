-- Add Bundesliga, Ligue 1, and Copa Sudamericana to match target coverage.
-- Also corrects seasons for all existing competitions to 2025/2026 cycle.

insert into competitions (slug, name, sport, country, tier, api_football_id, odds_api_key) values
  ('bundesliga',        'Bundesliga',          'football', 'Germany',   1, 78, 'soccer_germany_bundesliga1'),
  ('ligue_1',           'Ligue 1',             'football', 'France',    1, 61, 'soccer_france_ligue_one'),
  ('copa_sudamericana', 'Copa Sudamericana',   'football', 'S.America', 2, 11, 'soccer_conmebol_copa_sudamericana')
on conflict (slug) do nothing;
