// Maps external provider team names → our canonical name stored in fixtures.home_team / away_team.
// Used when matching The Odds API events back to API-Sports fixtures.
//
// Rule: the canonical name is whatever API-Football returns (since that is our primary fixtures source).
// Add entries here whenever a mismatch causes odds to fail matching a fixture.
//
// HOW TO FIND MISMATCHES:
//   Run the odds ingest, check server logs for "no matching fixture" warnings,
//   then add the provider name → canonical name mapping here.

const ALIASES: Record<string, string> = {
  // Premier League
  'Manchester United':      'Manchester United',
  'Man United':             'Manchester United',
  'Man Utd':                'Manchester United',
  'Manchester City':        'Manchester City',
  'Man City':               'Manchester City',
  'Tottenham Hotspur':      'Tottenham',
  'Spurs':                  'Tottenham',
  'Newcastle United':       'Newcastle',
  'West Ham United':        'West Ham',
  'Wolverhampton Wanderers':'Wolverhampton',
  'Wolves':                 'Wolverhampton',

  // La Liga
  'Atletico Madrid':        'Atletico Madrid',
  'Atlético Madrid':        'Atletico Madrid',

  // Serie A
  'AC Milan':               'AC Milan',
  'Milan':                  'AC Milan',
  'Inter':                  'Inter Milan',
  'Internazionale':         'Inter Milan',

  // Champions League / European extras
  'Paris Saint-Germain':    'PSG',
  'Paris SG':               'PSG',
  'Borussia Dortmund':      'Borussia Dortmund',

  // NBA — The Odds API uses full names; API-Sports Basketball may vary
  'Los Angeles Lakers':     'LA Lakers',
  'Los Angeles Clippers':   'LA Clippers',
  'Oklahoma City Thunder':  'OKC Thunder',
  'New Orleans Pelicans':   'New Orleans Pelicans',
  'Golden State Warriors':  'Golden State Warriors',
}

export function canonicalTeamName(providerName: string): string {
  return ALIASES[providerName] ?? providerName
}
