'use client'

import { useState } from 'react'
import { Lock, ChevronRight } from 'lucide-react'
import { cn, formatOdds, decimalToAmerican } from '@/lib/utils'
import { ScannerSheet } from './ScannerSheet'
import type { PickWithRelations } from '@/lib/supabase/picks-types'
import type { FormResult } from '@/lib/supabase/types'

// ── Lookup tables ────────────────────────────────────────────

const COMPETITION_FLAGS: Record<string, string> = {
  premier_league:    '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
  la_liga:           '🇪🇸',
  serie_a:           '🇮🇹',
  champions_league:  '🇪🇺',
  argentina_primera: '🇦🇷',
  brazil_serie_a:    '🇧🇷',
  copa_libertadores: '🌎',
  nba:               '🇺🇸',
}

const MARKET_SHORT: Record<string, string> = {
  '1x2':            '1X2',
  'over_under_2.5': 'O/U 2.5',
  'btts':           'BTTS',
  'moneyline':      'ML',
  'spread':         'Spread',
  'total_points':   'Total',
}

// Shorten NBA team names: "Los Angeles Lakers" → "LA Lakers", "Golden State Warriors" → "GS Warriors"
function abbrev(name: string): string {
  return name
    .replace('Los Angeles', 'LA')
    .replace('Golden State', 'GS')
    .replace('Oklahoma City', 'OKC')
    .replace('San Antonio', 'SA')
    .replace('New Orleans', 'NO')
    .replace('New York', 'NY')
    .replace('Brooklyn', 'BK')
    .replace('Philadelphia', 'Philly')
    .replace('Washington', 'Wash.')
    .replace('Charlotte', 'CHA')
    .replace('Cleveland', 'CLE')
    .replace('Minnesota', 'MIN')
    .replace('Sacramento', 'SAC')
    .replace('Portland', 'POR')
    .replace('Memphis', 'MEM')
    .replace('Milwaukee', 'MIL')
    .replace('Detroit', 'DET')
    .replace('Indiana', 'IND')
    .replace('Atlanta', 'ATL')
    .replace('Orlando', 'ORL')
    .replace('Toronto', 'TOR')
    .replace('Denver', 'DEN')
    .replace('Houston', 'HOU')
    .replace('Phoenix', 'PHX')
    .replace('Dallas', 'DAL')
    .replace('Chicago', 'CHI')
    .replace('Utah', 'UTA')
    .replace('Miami', 'MIA')
    .replace('Boston', 'BOS')
    .replace('Seattle', 'SEA')
}

// ── Data helpers ──────────────────────────────────────────────

function koInfo(kickoffAt: string): { label: string; sub?: string; urgency: 'live' | 'soon' | 'today' | 'future' } {
  const ko  = new Date(kickoffAt)
  const now = new Date()
  const ms  = ko.getTime() - now.getTime()

  if (ms < 0) return { label: 'Live', urgency: 'live' }

  const time = ko.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

  if (ms < 3_600_000) {
    return { label: `${Math.round(ms / 60_000)}m`, urgency: 'soon' }
  }

  const todayStr    = now.toDateString()
  const tomorrowStr = new Date(now.getTime() + 86_400_000).toDateString()

  if (ko.toDateString() === todayStr)    return { label: time, urgency: ms < 10_800_000 ? 'soon' : 'today' }
  if (ko.toDateString() === tomorrowStr) return { label: 'Tmrw', sub: time, urgency: 'future' }
  return {
    label: ko.toLocaleDateString('en-GB', { weekday: 'short' }),
    sub: time,
    urgency: 'future',
  }
}

function predictionLabel(pick: PickWithRelations): string {
  const { prediction, line, fixture } = pick
  switch (prediction) {
    case 'home':       return fixture.home_team.split(' ').slice(-1)[0]
    case 'away':       return fixture.away_team.split(' ').slice(-1)[0]
    case 'draw':       return 'Draw'
    case 'over':
    case 'over_2.5':   return line != null ? `Ov ${line}` : 'Over'
    case 'under':
    case 'under_2.5':  return line != null ? `Un ${line}` : 'Under'
    case 'yes':        return 'BTTS ✓'
    case 'no':         return 'No BTTS'
    default:           return prediction
  }
}

type ProjDisplay = { value: string; delta?: string; over?: boolean | null }

function getProjection(pick: PickWithRelations): ProjDisplay {
  const ma = pick.analysis_data?.market_analysis
  if (!ma) return { value: '—' }
  switch (ma.market) {
    case '1x2': {
      const rate =
        pick.prediction === 'home' ? ma.home_win_rate :
        pick.prediction === 'away' ? ma.away_win_rate :
        ma.draw_rate_home_venue
      const label = pick.prediction === 'home' ? 'H' : pick.prediction === 'away' ? 'A' : 'D'
      return { value: `${label} ${Math.round(rate * 100)}%`, over: rate >= 0.5 }
    }
    case 'over_under_2.5': {
      const delta = ma.combined_avg - 2.5
      return { value: `${ma.combined_avg.toFixed(1)}g`, delta: `${delta >= 0 ? '+' : ''}${delta.toFixed(1)}`, over: delta > 0 }
    }
    case 'btts': {
      const rate = (ma.btts_rate_in_home_games + ma.btts_rate_in_away_games) / 2
      return { value: `${Math.round(rate * 100)}%`, over: rate >= 0.55 }
    }
    case 'moneyline': {
      const rate = ma.home_win_rate_at_home
      return { value: `H ${Math.round(rate * 100)}%`, over: rate >= 0.6 }
    }
    case 'total_points': {
      const delta = ma.line != null ? ma.combined_projected_total - ma.line : null
      return {
        value: `${ma.combined_projected_total.toFixed(0)}pts`,
        delta: delta != null ? `${delta >= 0 ? '+' : ''}${delta.toFixed(0)}` : undefined,
        over: delta != null ? delta > 0 : null,
      }
    }
    default: return { value: '—' }
  }
}

function getHitRate(pick: PickWithRelations): number | null {
  const hr = pick.analysis_data?.market_hit_rate
  if (!hr || hr.total < 5) return null
  return hr.rate
}

function getScore(pick: PickWithRelations): number | null {
  return pick.analysis_data?.confidence_score ?? null
}

// ── Micro-components ──────────────────────────────────────────

function FormDots({ form }: { form: FormResult[] }) {
  if (form.length === 0) return <span className="text-slate-700 text-xs">—</span>
  return (
    <div className="flex gap-0.5">
      {form.map((r, i) => (
        <span key={i} className={cn(
          'inline-block w-2 h-2 rounded-full',
          r === 'W' ? 'bg-green-500' : r === 'D' ? 'bg-slate-600' : 'bg-red-500',
        )} />
      ))}
    </div>
  )
}

// Score pill — the primary visual signal in the table
function ScorePill({ score }: { score: number }) {
  const cls =
    score >= 7 ? 'bg-green-500/15 border-green-500/30 text-green-400' :
    score >= 5 ? 'bg-amber-400/15 border-amber-400/30 text-amber-400' :
                 'bg-slate-800/80 border-slate-700/50 text-slate-500'
  return (
    <span className={cn('inline-flex items-baseline gap-0.5 rounded-md px-2 py-0.5 border font-bold tabular-nums', cls)}>
      <span className="text-sm leading-none">{score.toFixed(1)}</span>
      <span className="text-[9px] opacity-50 font-normal">/10</span>
    </span>
  )
}

// Locked cell — clearly signals premium gate, not just "hidden"
function LockedCell() {
  return (
    <div className="flex justify-end">
      <span className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 bg-amber-400/8 border border-amber-400/20 border-dashed">
        <Lock className="w-2.5 h-2.5 text-amber-400/40" />
        <span className="text-[10px] text-amber-400/40 font-medium tracking-wide">VIP</span>
      </span>
    </div>
  )
}

function Th({ children, right, muted }: { children: React.ReactNode; right?: boolean; muted?: boolean }) {
  return (
    <th className={cn(
      'px-3 py-2.5 text-[10px] font-semibold uppercase tracking-wider whitespace-nowrap',
      right ? 'text-right' : 'text-left',
      muted ? 'text-slate-700' : 'text-slate-500',
    )}>
      {children}
    </th>
  )
}

function Td({ children, right, className }: {
  children: React.ReactNode
  right?: boolean
  className?: string
}) {
  return (
    <td className={cn('px-3 py-3 whitespace-nowrap', right ? 'text-right' : '', className)}>
      {children}
    </td>
  )
}

// ── Row ───────────────────────────────────────────────────────

function ScannerRow({
  pick,
  isVIP,
  isEven,
  sport,
  onClick,
}: {
  pick:    PickWithRelations
  isVIP:   boolean
  isEven:  boolean
  sport:   'football' | 'basketball'
  onClick: () => void
}) {
  const { fixture } = pick
  const flag  = COMPETITION_FLAGS[fixture.competition.slug] ?? '🌍'
  const ko    = koInfo(fixture.kickoff_at)
  const proj  = getProjection(pick)
  const hitR  = getHitRate(pick)
  const score = getScore(pick)

  // Left accent: top picks get a visible color bar on the first cell
  const accentBorder =
    score != null && score >= 7 ? 'border-l-2 border-l-green-500/60' :
    score != null && score >= 5 ? 'border-l-2 border-l-amber-400/40' :
                                   'border-l-2 border-l-transparent'

  const koColor =
    ko.urgency === 'live' ? 'text-red-400 font-semibold' :
    ko.urgency === 'soon' ? 'text-amber-400' :
    ko.urgency === 'today' ? 'text-slate-300' : 'text-slate-500'

  return (
    <tr
      onClick={onClick}
      className={cn(
        'border-b border-slate-800/60 transition-all duration-100 cursor-pointer group',
        'hover:bg-blue-500/5',
        isEven ? 'bg-slate-950' : 'bg-slate-900/30',
      )}
    >
      {/* Fixture — left accent bar lives here */}
      <Td className={cn('min-w-[160px]', accentBorder)}>
        <div className="space-y-0.5">
          <div className="flex items-center gap-1.5">
            {/* Football: show competition flag. NBA: redundant 🇺🇸 on every row, show team instead */}
            {sport === 'football' && <span className="text-[11px] shrink-0">{flag}</span>}
            <span className="text-white text-xs font-semibold leading-tight truncate max-w-[140px]">
              {sport === 'basketball' ? abbrev(fixture.home_team) : fixture.home_team}
            </span>
          </div>
          <div className={cn('flex items-center gap-1.5', sport === 'football' ? 'pl-5' : 'pl-0')}>
            <span className="text-[10px] text-slate-600">vs</span>
            <span className="text-slate-400 text-xs leading-tight truncate max-w-[140px]">
              {sport === 'basketball' ? abbrev(fixture.away_team) : fixture.away_team}
            </span>
          </div>
        </div>
      </Td>

      {/* KO — urgency-colored */}
      <Td className="w-14">
        <div className={cn('text-xs leading-tight tabular-nums', koColor)}>
          {ko.urgency === 'live'
            ? <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse inline-block" />Live</span>
            : ko.label
          }
          {ko.sub && <div className="text-slate-600 font-normal text-[10px]">{ko.sub}</div>}
        </div>
      </Td>

      {/* Market */}
      <Td className="w-20">
        <span className="text-[11px] font-medium text-slate-500">
          {MARKET_SHORT[pick.market] ?? pick.market}
        </span>
      </Td>

      {/* Pick — the VIP money column */}
      <Td className="w-28">
        {isVIP ? (
          <span className="inline-block text-xs font-bold text-white bg-blue-600/20 border border-blue-500/25 rounded-md px-2 py-0.5">
            {predictionLabel(pick)}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 h-5 rounded-md bg-amber-400/8 border border-amber-400/20 border-dashed px-2">
            <Lock className="w-2.5 h-2.5 text-amber-400/40 shrink-0" />
            <span className="text-[10px] text-amber-400/40 font-medium">VIP</span>
          </span>
        )}
      </Td>

      {/* Odds */}
      <Td className="w-20">
        {pick.decimal_odds ? (
          <div>
            <span className="text-xs font-semibold text-slate-300 tabular-nums">
              {formatOdds(pick.decimal_odds)}
            </span>
            <div className="text-[10px] text-slate-600 tabular-nums">
              {decimalToAmerican(pick.decimal_odds)}
            </div>
          </div>
        ) : (
          <span className="text-slate-700">—</span>
        )}
      </Td>

      {/* Form L5 */}
      <Td className="w-20">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5">
            <span className="text-[9px] text-slate-700 w-2.5">H</span>
            <FormDots form={pick.analysis_data?.home_form ?? []} />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[9px] text-slate-700 w-2.5">A</span>
            <FormDots form={pick.analysis_data?.away_form ?? []} />
          </div>
        </div>
      </Td>

      {/* Proj */}
      <Td className="w-20" right>
        {isVIP ? (
          proj.value !== '—' ? (
            <div className="text-right">
              <span className={cn(
                'text-xs font-semibold tabular-nums',
                proj.over === true  ? 'text-green-400' :
                proj.over === false ? 'text-red-400'   : 'text-slate-300',
              )}>
                {proj.value}
              </span>
              {proj.delta && (
                <div className={cn(
                  'text-[10px] tabular-nums',
                  proj.over === true ? 'text-green-600' : 'text-red-500/60',
                )}>
                  {proj.delta}
                </div>
              )}
            </div>
          ) : (
            <span className="text-[10px] text-slate-700">—</span>
          )
        ) : (
          <LockedCell />
        )}
      </Td>

      {/* Hit% */}
      <Td className="w-16" right>
        {isVIP ? (
          hitR != null ? (
            <div className="space-y-1">
              <span className={cn(
                'text-xs font-semibold tabular-nums',
                hitR >= 0.65 ? 'text-green-400' :
                hitR >= 0.50 ? 'text-amber-400' : 'text-red-400',
              )}>
                {Math.round(hitR * 100)}%
              </span>
              <div className="h-0.5 w-10 ml-auto rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={cn(
                    'h-full rounded-full',
                    hitR >= 0.65 ? 'bg-green-500' :
                    hitR >= 0.50 ? 'bg-amber-400' : 'bg-red-500/70',
                  )}
                  style={{ width: `${hitR * 100}%` }}
                />
              </div>
            </div>
          ) : (
            <span className="text-[10px] text-slate-700">—</span>
          )
        ) : (
          <LockedCell />
        )}
      </Td>

      {/* Score — dominant, rightmost, primary pick signal */}
      <Td className="w-16" right>
        <div className="flex items-center justify-end gap-1.5">
          {isVIP ? (
            score != null
              ? <ScorePill score={score} />
              : <span className="text-[10px] text-slate-700">—</span>
          ) : (
            <LockedCell />
          )}
          {/* Chevron — visible on hover, signals row is clickable */}
          <ChevronRight className="w-3 h-3 text-slate-700 group-hover:text-slate-500 transition-colors shrink-0" />
        </div>
      </Td>

    </tr>
  )
}

// ── Public component ──────────────────────────────────────────

interface Props {
  picks:    PickWithRelations[]
  userTier: 'free' | 'vip'
  sport?:   'football' | 'basketball'
}

export function ScannerTable({ picks, userTier, sport = 'football' }: Props) {
  const isVIP = userTier === 'vip'
  const [selected, setSelected] = useState<PickWithRelations | null>(null)

  // Count how many top picks free users can't see
  const topPickCount = picks.filter(p => (p.analysis_data?.confidence_score ?? 0) >= 7).length

  return (
    <>
      <div className="rounded-xl border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-900/80">
                {/* Primary context columns — normal weight */}
                <Th>Fixture</Th>
                <Th>{sport === 'basketball' ? 'Tip' : 'KO'}</Th>
                <Th muted>Market</Th>
                {/* Key signal columns — brighter */}
                <Th>Pick</Th>
                <Th>Odds</Th>
                <Th muted>Form L5</Th>
                <Th right>Proj</Th>
                <Th right>Hit%</Th>
                {/* Score — the headline column */}
                <Th right>Score</Th>
              </tr>
            </thead>
            <tbody>
              {picks.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-16 text-center text-sm text-slate-600">
                    No upcoming picks right now — check back soon.
                  </td>
                </tr>
              ) : (
                picks.map((pick, i) => (
                  <ScannerRow
                    key={pick.id}
                    pick={pick}
                    isVIP={isVIP}
                    isEven={i % 2 === 0}
                    sport={sport}
                    onClick={() => setSelected(pick)}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="border-t border-slate-800 bg-slate-900/50 px-4 py-2.5 flex items-center justify-between gap-3 min-h-[38px]">
          {!isVIP ? (
            <div className="flex items-center gap-2 min-w-0">
              <div className="flex items-center gap-1 shrink-0">
                <Lock className="w-3 h-3 text-amber-400/50" />
                <span className="text-[11px] text-slate-500">
                  {topPickCount > 0
                    ? <><span className="text-amber-400 font-semibold">{topPickCount} top-rated pick{topPickCount !== 1 ? 's' : ''}</span> locked behind VIP — Pick, Proj, Hit% and Score hidden.</>
                    : <>Pick, Proj, Hit% and Score are VIP-only.</>
                  }
                </span>
              </div>
            </div>
          ) : (
            <span className="text-[11px] text-slate-700">
              {picks.length} pick{picks.length !== 1 ? 's' : ''} · sorted by edge
            </span>
          )}
          <span className="text-[11px] text-slate-700 shrink-0">Click any row for details</span>
        </div>
      </div>

      <ScannerSheet
        pick={selected}
        userTier={userTier}
        onClose={() => setSelected(null)}
      />
    </>
  )
}
