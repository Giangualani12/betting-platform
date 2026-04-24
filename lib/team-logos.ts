// ─── Team logo registry ───────────────────────────────────────
//
// Football logos come from the API-Football media CDN.
// Each key maps a team name (as it appears in fixtures.home_team / away_team)
// to a publicly accessible image URL.
//
// NBA logos come from the ESPN CDN using 3-letter team abbreviations.
//
// HOW TO ADD MORE TEAMS:
//   Football: find the team ID at https://dashboard.api-football.com (Teams section),
//             then add:  "Team Name": `${APISPORTS}/football/teams/{id}.png`
//   NBA:      find the 3-letter abbreviation at https://www.espn.com/nba/teams,
//             then add:  "Team Name": `${ESPN_NBA}/{abbr}.png`
//
// FALLBACK: TeamCrest renders a coloured initial if a name has no entry here.

const APISPORTS = 'https://media.api-sports.io'
const ESPN_NBA  = 'https://a.espncdn.com/i/teamlogos/nba/500'

// ── Football ──────────────────────────────────────────────────
const FOOTBALL_LOGOS: Record<string, string> = {
  // Premier League
  'Arsenal':              `${APISPORTS}/football/teams/42.png`,
  'Chelsea':              `${APISPORTS}/football/teams/49.png`,
  'Liverpool':            `${APISPORTS}/football/teams/40.png`,
  'Manchester City':      `${APISPORTS}/football/teams/50.png`,
  'Manchester United':    `${APISPORTS}/football/teams/33.png`,
  'Tottenham':            `${APISPORTS}/football/teams/47.png`,
  'Newcastle':            `${APISPORTS}/football/teams/34.png`,
  'Aston Villa':          `${APISPORTS}/football/teams/66.png`,
  'West Ham':             `${APISPORTS}/football/teams/48.png`,
  'Brighton':             `${APISPORTS}/football/teams/51.png`,
  'Brentford':            `${APISPORTS}/football/teams/55.png`,
  'Fulham':               `${APISPORTS}/football/teams/36.png`,
  'Crystal Palace':       `${APISPORTS}/football/teams/52.png`,
  'Everton':              `${APISPORTS}/football/teams/45.png`,
  'Wolverhampton':        `${APISPORTS}/football/teams/39.png`,
  // La Liga
  'Real Madrid':          `${APISPORTS}/football/teams/541.png`,
  'Barcelona':            `${APISPORTS}/football/teams/529.png`,
  'Atletico Madrid':      `${APISPORTS}/football/teams/530.png`,
  'Sevilla':              `${APISPORTS}/football/teams/536.png`,
  'Valencia':             `${APISPORTS}/football/teams/532.png`,
  'Athletic Club':        `${APISPORTS}/football/teams/531.png`,
  'Real Sociedad':        `${APISPORTS}/football/teams/548.png`,
  'Villarreal':           `${APISPORTS}/football/teams/533.png`,
  'Betis':                `${APISPORTS}/football/teams/543.png`,
  'Osasuna':              `${APISPORTS}/football/teams/727.png`,
  // Serie A
  'Inter Milan':          `${APISPORTS}/football/teams/505.png`,
  'Juventus':             `${APISPORTS}/football/teams/496.png`,
  'AC Milan':             `${APISPORTS}/football/teams/489.png`,
  'Napoli':               `${APISPORTS}/football/teams/492.png`,
  'Roma':                 `${APISPORTS}/football/teams/497.png`,
  'Lazio':                `${APISPORTS}/football/teams/487.png`,
  'Atalanta':             `${APISPORTS}/football/teams/499.png`,
  'Fiorentina':           `${APISPORTS}/football/teams/502.png`,
  'Torino':               `${APISPORTS}/football/teams/503.png`,
  'Bologna':              `${APISPORTS}/football/teams/500.png`,
  // Champions League extras
  'Bayern Munich':        `${APISPORTS}/football/teams/157.png`,
  'PSG':                  `${APISPORTS}/football/teams/85.png`,
  'Borussia Dortmund':    `${APISPORTS}/football/teams/165.png`,
  'Ajax':                 `${APISPORTS}/football/teams/194.png`,
  'Porto':                `${APISPORTS}/football/teams/212.png`,
  'Benfica':              `${APISPORTS}/football/teams/211.png`,
  'Sporting CP':          `${APISPORTS}/football/teams/228.png`,
  'Celtic':               `${APISPORTS}/football/teams/268.png`,
  'Rangers':              `${APISPORTS}/football/teams/269.png`,
  // Argentine Primera División
  'Boca Juniors':         `${APISPORTS}/football/teams/405.png`,
  'River Plate':          `${APISPORTS}/football/teams/435.png`,
  'Independiente':        `${APISPORTS}/football/teams/431.png`,
  'Racing Club':          `${APISPORTS}/football/teams/437.png`,
  'San Lorenzo':          `${APISPORTS}/football/teams/438.png`,
  'Estudiantes':          `${APISPORTS}/football/teams/428.png`,
  // Brazilian Série A
  'Flamengo':             `${APISPORTS}/football/teams/127.png`,
  'Palmeiras':            `${APISPORTS}/football/teams/121.png`,
  'São Paulo':            `${APISPORTS}/football/teams/126.png`,
  'Corinthians':          `${APISPORTS}/football/teams/131.png`,
  'Grêmio':               `${APISPORTS}/football/teams/119.png`,
  'Internacional':        `${APISPORTS}/football/teams/120.png`,
  'Atlético Mineiro':     `${APISPORTS}/football/teams/1062.png`,
  'Fluminense':           `${APISPORTS}/football/teams/124.png`,
}

// ── NBA ───────────────────────────────────────────────────────
const NBA_LOGOS: Record<string, string> = {
  'Atlanta Hawks':          `${ESPN_NBA}/atl.png`,
  'Boston Celtics':         `${ESPN_NBA}/bos.png`,
  'Brooklyn Nets':          `${ESPN_NBA}/bkn.png`,
  'Charlotte Hornets':      `${ESPN_NBA}/cha.png`,
  'Chicago Bulls':          `${ESPN_NBA}/chi.png`,
  'Cleveland Cavaliers':    `${ESPN_NBA}/cle.png`,
  'Dallas Mavericks':       `${ESPN_NBA}/dal.png`,
  'Denver Nuggets':         `${ESPN_NBA}/den.png`,
  'Detroit Pistons':        `${ESPN_NBA}/det.png`,
  'Golden State Warriors':  `${ESPN_NBA}/gsw.png`,
  'Houston Rockets':        `${ESPN_NBA}/hou.png`,
  'Indiana Pacers':         `${ESPN_NBA}/ind.png`,
  'LA Clippers':            `${ESPN_NBA}/lac.png`,
  'LA Lakers':              `${ESPN_NBA}/lal.png`,
  'Memphis Grizzlies':      `${ESPN_NBA}/mem.png`,
  'Miami Heat':             `${ESPN_NBA}/mia.png`,
  'Milwaukee Bucks':        `${ESPN_NBA}/mil.png`,
  'Minnesota Timberwolves': `${ESPN_NBA}/min.png`,
  'New Orleans Pelicans':   `${ESPN_NBA}/no.png`,
  'New York Knicks':        `${ESPN_NBA}/ny.png`,
  'OKC Thunder':            `${ESPN_NBA}/okc.png`,
  'Oklahoma City Thunder':  `${ESPN_NBA}/okc.png`,
  'Orlando Magic':          `${ESPN_NBA}/orl.png`,
  'Philadelphia 76ers':     `${ESPN_NBA}/phi.png`,
  'Phoenix Suns':           `${ESPN_NBA}/phx.png`,
  'Portland Trail Blazers': `${ESPN_NBA}/por.png`,
  'Sacramento Kings':       `${ESPN_NBA}/sac.png`,
  'San Antonio Spurs':      `${ESPN_NBA}/sas.png`,
  'Toronto Raptors':        `${ESPN_NBA}/tor.png`,
  'Utah Jazz':              `${ESPN_NBA}/utah.png`,
  'Washington Wizards':     `${ESPN_NBA}/wsh.png`,
}

const ALL_LOGOS: Record<string, string> = { ...FOOTBALL_LOGOS, ...NBA_LOGOS }

export function getTeamLogo(teamName: string): string | null {
  return ALL_LOGOS[teamName] ?? null
}
