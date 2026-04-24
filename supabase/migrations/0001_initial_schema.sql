-- ============================================================
-- BETTING PLATFORM — MVP SCHEMA
-- Run this in Supabase SQL Editor (top to bottom, once)
-- ============================================================

-- ─── PROFILES ────────────────────────────────────────────────
-- Extends auth.users. Created automatically via trigger on signup.
create table if not exists profiles (
  id                      uuid primary key references auth.users(id) on delete cascade,
  email                   text not null,
  tier                    text not null default 'free'
                            check (tier in ('free', 'vip')),
  stripe_customer_id      text unique,
  stripe_subscription_id  text unique,
  subscription_status     text not null default 'inactive'
                            check (subscription_status in ('active','inactive','trialing','canceled','past_due')),
  created_at              timestamptz not null default now()
);

alter table profiles enable row level security;

create policy "profiles: users read own"
  on profiles for select
  using (auth.uid() = id);

create policy "profiles: users update own"
  on profiles for update
  using (auth.uid() = id);

-- Auto-create profile on signup
create or replace function handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, email)
  values (new.id, new.email);
  return new;
end;
$$;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure handle_new_user();


-- ─── COMPETITIONS ─────────────────────────────────────────────
create table if not exists competitions (
  id                serial primary key,
  slug              text unique not null,
  name              text not null,
  sport             text not null check (sport in ('football', 'basketball')),
  country           text not null,
  tier              integer not null default 1,
  api_football_id   integer,
  odds_api_key      text,
  active            boolean not null default true
);

-- ─── FIXTURES ─────────────────────────────────────────────────
create table if not exists fixtures (
  id                    serial primary key,
  external_id           text unique not null,
  competition_id        integer not null references competitions(id),
  home_team             text not null,
  away_team             text not null,
  kickoff_at            timestamptz not null,
  status                text not null default 'scheduled'
                          check (status in ('scheduled','live','finished','postponed')),
  home_score            integer,
  away_score            integer,
  raw_data              jsonb,
  created_at            timestamptz not null default now()
);

create index idx_fixtures_kickoff       on fixtures(kickoff_at);
create index idx_fixtures_competition   on fixtures(competition_id);
create index idx_fixtures_status        on fixtures(status);

-- ─── ODDS ─────────────────────────────────────────────────────
create table if not exists odds (
  id            serial primary key,
  fixture_id    integer not null references fixtures(id) on delete cascade,
  bookmaker     text not null,
  market        text not null,
  outcome       text not null,
  decimal_odds  numeric(6,3) not null check (decimal_odds > 1),
  american_odds integer,
  line          numeric(5,1),
  implied_prob  numeric(5,4) generated always as (round(1.0 / decimal_odds, 4)) stored,
  fetched_at    timestamptz not null default now()
);

create index idx_odds_fixture_market on odds(fixture_id, market);

-- ─── PICKS ────────────────────────────────────────────────────
create table if not exists picks (
  id                  serial primary key,
  fixture_id          integer not null references fixtures(id),
  sport               text not null check (sport in ('football','basketball')),
  market              text not null,
  prediction          text not null,
  line                numeric(5,1),
  confidence          integer not null check (confidence between 0 and 100),
  value_rating        text not null check (value_rating in ('low','medium','high')),
  our_probability     numeric(5,4),
  market_probability  numeric(5,4),
  edge                numeric(5,4),
  recommended_stake   integer check (recommended_stake between 1 and 10),
  reasoning           text,
  tier_required       text not null default 'free' check (tier_required in ('free','vip')),
  status              text not null default 'pending'
                        check (status in ('pending','approved','rejected')),
  result              text check (result in ('win','loss','push','void')),
  decimal_odds        numeric(6,3),
  american_odds       integer,
  published_at        timestamptz,
  graded_at           timestamptz,
  created_at          timestamptz not null default now()
);

create index idx_picks_published   on picks(published_at desc) where status = 'approved';
create index idx_picks_result      on picks(result);
create index idx_picks_sport       on picks(sport);
create index idx_picks_fixture     on picks(fixture_id);

alter table picks enable row level security;

-- Anyone can read approved, published picks
create policy "picks: read approved"
  on picks for select
  using (status = 'approved' and published_at <= now());


-- ─── PERFORMANCE SNAPSHOTS ────────────────────────────────────
create table if not exists performance_snapshots (
  id            serial primary key,
  date          date not null,
  sport         text check (sport in ('football','basketball')),
  competition   text,
  total_picks   integer not null default 0,
  wins          integer not null default 0,
  losses        integer not null default 0,
  pushes        integer not null default 0,
  voids         integer not null default 0,
  win_rate      numeric(5,4),
  roi           numeric(6,4),
  created_at    timestamptz not null default now(),
  unique (date, sport, competition)
);


-- ============================================================
-- SEED: COMPETITIONS
-- ============================================================
insert into competitions (slug, name, sport, country, tier, api_football_id, odds_api_key) values
  ('premier_league',    'Premier League',        'football',   'England',   1, 39,  'soccer_epl'),
  ('la_liga',           'La Liga',               'football',   'Spain',     1, 140, 'soccer_spain_la_liga'),
  ('serie_a',           'Serie A',               'football',   'Italy',     1, 135, 'soccer_italy_serie_a'),
  ('champions_league',  'Champions League',      'football',   'Europe',    1, 2,   'soccer_uefa_champs_league'),
  ('argentina_primera', 'Argentine Primera Div', 'football',   'Argentina', 2, 128, 'soccer_argentina_primera_division'),
  ('brazil_serie_a',    'Brazilian Série A',     'football',   'Brazil',    2, 71,  'soccer_brazil_campeonato'),
  ('copa_libertadores', 'Copa Libertadores',     'football',   'S.America', 2, 13,  'soccer_conmebol_libertadores'),
  ('nba',               'NBA',                   'basketball', 'USA',       1, 12,  'basketball_nba')
on conflict (slug) do nothing;
