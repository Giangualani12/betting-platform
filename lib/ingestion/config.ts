// Single source of truth for all supported competitions.
// These IDs must match what is seeded in the competitions table.

export interface CompetitionConfig {
  dbId: number
  slug: string
  sport: 'football' | 'basketball'
  // API-Football / API-Sports league ID
  apiSportsLeagueId: number
  // API-Sports season string
  apiSportsSeason: string
  // The Odds API sport key (used for odds ingestion)
  oddsApiKey: string
  // How many upcoming fixtures to fetch per run
  nextFixtures: number
}

export const FOOTBALL_COMPETITIONS: CompetitionConfig[] = [
  { dbId: 1,  slug: 'premier_league',    sport: 'football', apiSportsLeagueId: 39,  apiSportsSeason: '2025', oddsApiKey: 'soccer_epl',                             nextFixtures: 10 },
  { dbId: 2,  slug: 'la_liga',           sport: 'football', apiSportsLeagueId: 140, apiSportsSeason: '2025', oddsApiKey: 'soccer_spain_la_liga',                    nextFixtures: 10 },
  { dbId: 3,  slug: 'serie_a',           sport: 'football', apiSportsLeagueId: 135, apiSportsSeason: '2025', oddsApiKey: 'soccer_italy_serie_a',                    nextFixtures: 10 },
  { dbId: 4,  slug: 'champions_league',  sport: 'football', apiSportsLeagueId: 2,   apiSportsSeason: '2025', oddsApiKey: 'soccer_uefa_champs_league',               nextFixtures: 10 },
  { dbId: 5,  slug: 'argentina_primera', sport: 'football', apiSportsLeagueId: 128, apiSportsSeason: '2026', oddsApiKey: 'soccer_argentina_primera_division',       nextFixtures: 8  },
  { dbId: 6,  slug: 'brazil_serie_a',    sport: 'football', apiSportsLeagueId: 71,  apiSportsSeason: '2026', oddsApiKey: 'soccer_brazil_campeonato',                nextFixtures: 8  },
  { dbId: 7,  slug: 'copa_libertadores', sport: 'football', apiSportsLeagueId: 13,  apiSportsSeason: '2026', oddsApiKey: 'soccer_conmebol_copa_libertadores',            nextFixtures: 8  },
  { dbId: 9,  slug: 'bundesliga',        sport: 'football', apiSportsLeagueId: 78,  apiSportsSeason: '2025', oddsApiKey: 'soccer_germany_bundesliga',              nextFixtures: 10 },
  { dbId: 10, slug: 'ligue_1',           sport: 'football', apiSportsLeagueId: 61,  apiSportsSeason: '2025', oddsApiKey: 'soccer_france_ligue_one',                 nextFixtures: 10 },
  { dbId: 11, slug: 'copa_sudamericana', sport: 'football', apiSportsLeagueId: 11,  apiSportsSeason: '2026', oddsApiKey: 'soccer_conmebol_copa_sudamericana',       nextFixtures: 8  },
]

export const NBA_COMPETITION: CompetitionConfig = {
  dbId: 8, slug: 'nba', sport: 'basketball', apiSportsLeagueId: 12, apiSportsSeason: '2025-2026',
  oddsApiKey: 'basketball_nba', nextFixtures: 15,
}

export const ALL_COMPETITIONS: CompetitionConfig[] = [...FOOTBALL_COMPETITIONS, NBA_COMPETITION]
