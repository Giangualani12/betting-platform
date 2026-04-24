'use client'

import { cn } from '@/lib/utils'
import type {
  MarketAnalysis,
  Football1x2Analysis,
  FootballOverUnderAnalysis,
  FootballBTTSAnalysis,
  NBAMoneylineAnalysis,
  NBATotalPointsAnalysis,
  FormResult,
} from '@/lib/supabase/types'

const LOW_SAMPLE = 5

// ── Design primitives ─────────────────────────────────────────

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 mb-2">
      <div className="w-0.5 h-3 rounded-full bg-slate-600 shrink-0" />
      <span className="text-[10px] uppercase tracking-widest text-slate-500 font-semibold">
        {children}
      </span>
    </div>
  )
}

function Divider() {
  return <div className="border-t border-slate-800/80" />
}

function StatRow({
  label,
  value,
  accent = 'default',
}: {
  label: string
  value: string
  accent?: 'green' | 'amber' | 'red' | 'default'
}) {
  const textColor =
    accent === 'green' ? 'text-green-400' :
    accent === 'amber' ? 'text-amber-400' :
    accent === 'red'   ? 'text-red-400'   :
                         'text-slate-300'
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs text-slate-500 truncate">{label}</span>
      <span className={cn('text-xs font-semibold tabular-nums shrink-0', textColor)}>{value}</span>
    </div>
  )
}

function RateBar({ label, rate, sublabel }: { label: string; rate: number; sublabel?: string }) {
  const pct       = Math.round(rate * 100)
  const barColor  = rate >= 0.65 ? 'bg-green-500' : rate >= 0.5 ? 'bg-amber-400' : 'bg-red-500/60'
  const textColor = rate >= 0.65 ? 'text-green-400' : rate >= 0.5 ? 'text-amber-400' : 'text-red-400'
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-1">
        <div className="min-w-0">
          <span className="text-xs text-slate-400">{label}</span>
          {sublabel && <span className="text-[10px] text-slate-600 ml-1.5">{sublabel}</span>}
        </div>
        <span className={cn('text-xs font-bold tabular-nums shrink-0', textColor)}>{pct}%</span>
      </div>
      <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
        <div className={cn('h-full rounded-full transition-all', barColor)} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

// W/D/L badges used for venue-specific form
function FormBadge({ r }: { r: FormResult }) {
  const style =
    r === 'W' ? 'bg-green-500/15 text-green-400 border border-green-500/20' :
    r === 'D' ? 'bg-slate-800 text-slate-500 border border-slate-700/60' :
                'bg-red-500/15 text-red-400 border border-red-500/20'
  return (
    <span className={cn(
      'inline-flex items-center justify-center w-5 h-5 rounded text-[9px] font-bold',
      style,
    )}>
      {r}
    </span>
  )
}

function VenueFormRow({ form, label }: { form: FormResult[]; label: string }) {
  if (form.length === 0) return null
  return (
    <div className="flex items-center gap-2">
      <span className="text-[10px] text-slate-600 w-14 shrink-0 truncate">{label}</span>
      <div className="flex gap-0.5">
        {form.map((r, i) => <FormBadge key={i} r={r} />)}
      </div>
    </div>
  )
}

// Matchup row: shows attack vs defence pairing for 1x2 goals section
function MatchupRow({
  attackLabel, attackVal,
  defenceLabel, defenceVal,
  edge, // positive = attack has edge over defence
}: {
  attackLabel: string; attackVal: number
  defenceLabel: string; defenceVal: number
  edge: boolean
}) {
  return (
    <div className="flex items-center justify-between gap-2 text-xs">
      <div className="flex items-center gap-1.5 min-w-0">
        <span className={cn('font-semibold tabular-nums shrink-0', edge ? 'text-green-400' : 'text-slate-300')}>
          {attackVal.toFixed(1)}
        </span>
        <span className="text-slate-600 shrink-0">scored</span>
        <span className="text-slate-700 shrink-0">→</span>
        <span className={cn('font-semibold tabular-nums shrink-0', edge ? 'text-red-400/70' : 'text-slate-400')}>
          {defenceVal.toFixed(1)}
        </span>
        <span className="text-slate-600 shrink-0">conceded</span>
      </div>
      <div className="flex items-center gap-1 shrink-0">
        <span className="text-[10px] text-slate-600 truncate">{attackLabel}</span>
        <span className={cn('text-[10px] font-bold', edge ? 'text-green-500' : 'text-slate-600')}>
          {edge ? '↑' : '↓'}
        </span>
      </div>
    </div>
  )
}

function LowDataNote({ count }: { count: number }) {
  return (
    <p className="text-[10px] text-slate-600 bg-slate-800/40 rounded px-2 py-1">
      {count} game{count !== 1 ? 's' : ''} in sample — treat stats with caution
    </p>
  )
}

// ── Free-tier teaser wrapper ──────────────────────────────────
// Compact single-line stat with a named label so free users understand what they're seeing

function FreeStat({
  label,
  children,
  lowData,
}: {
  label: string
  children: React.ReactNode
  lowData?: boolean
}) {
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <span className="text-[10px] uppercase tracking-widest text-slate-600 font-semibold">{label}</span>
      <div className="w-px h-3 bg-slate-800 shrink-0" />
      {children}
      {lowData && <span className="text-[10px] text-slate-700 ml-auto">low sample</span>}
    </div>
  )
}

// ── Football: 1x2 ────────────────────────────────────────────

function Football1x2Block({ ma, showFull }: { ma: Football1x2Analysis; showFull: boolean }) {
  const lowData     = ma.sample_size < LOW_SAMPLE
  const homeWinPct  = Math.round(ma.home_win_rate * 100)
  const awayWinPct  = Math.round(ma.away_win_rate * 100)
  const drawPct     = Math.round(ma.draw_rate_home_venue * 100)
  // home attack has edge if they score more than away concedes on average
  const homeAttackEdge = ma.home_goals_scored_avg > ma.away_goals_conceded_avg
  const awayAttackEdge = ma.away_goals_scored_avg > ma.home_goals_conceded_avg

  if (!showFull) {
    return (
      <FreeStat label="Home vs Away" lowData={lowData}>
        <span className={cn('text-xs font-semibold', ma.home_win_rate >= 0.55 ? 'text-green-400' : 'text-slate-400')}>
          {homeWinPct}%
        </span>
        <span className="text-xs text-slate-600">home</span>
        <span className="text-slate-700">·</span>
        <span className={cn('text-xs font-semibold', ma.away_win_rate >= 0.55 ? 'text-green-400' : 'text-slate-400')}>
          {awayWinPct}%
        </span>
        <span className="text-xs text-slate-600">away</span>
      </FreeStat>
    )
  }

  return (
    <div className="space-y-3">
      <div>
        <SectionLabel>Recent Form</SectionLabel>
        <div className="space-y-1.5">
          <VenueFormRow form={ma.home_form_at_home} label="Home venue" />
          <VenueFormRow form={ma.away_form_on_road}  label="Away venue" />
        </div>
      </div>

      <Divider />

      <div>
        <SectionLabel>Home vs Away</SectionLabel>
        <div className="space-y-2">
          <RateBar label="Home win rate" rate={ma.home_win_rate} />
          <RateBar label="Away win rate" rate={ma.away_win_rate} />
          <StatRow
            label="Draw rate (home venue)"
            value={`${drawPct}%`}
            accent={ma.draw_rate_home_venue >= 0.30 ? 'amber' : 'default'}
          />
        </div>
      </div>

      <Divider />

      <div>
        <SectionLabel>Attack vs Defence</SectionLabel>
        <div className="space-y-1.5">
          <MatchupRow
            attackLabel="Home att"
            attackVal={ma.home_goals_scored_avg}
            defenceLabel="Away def"
            defenceVal={ma.away_goals_conceded_avg}
            edge={homeAttackEdge}
          />
          <MatchupRow
            attackLabel="Away att"
            attackVal={ma.away_goals_scored_avg}
            defenceLabel="Home def"
            defenceVal={ma.home_goals_conceded_avg}
            edge={awayAttackEdge}
          />
        </div>
      </div>

      {lowData && <LowDataNote count={ma.sample_size} />}
    </div>
  )
}

// ── Football: Over / Under 2.5 ────────────────────────────────

function FootballOverUnderBlock({ ma, showFull }: { ma: FootballOverUnderAnalysis; showFull: boolean }) {
  const lowData       = ma.sample_size < LOW_SAMPLE
  const overLine      = ma.combined_avg > 2.5
  const projColor     = overLine ? 'text-green-400' : 'text-red-400'
  const barWidthPct   = Math.min(100, (ma.combined_avg / 5) * 100)

  if (!showFull) {
    return (
      <FreeStat label="Projected Total" lowData={lowData}>
        <span className={cn('text-xs font-semibold', projColor)}>
          {ma.combined_avg.toFixed(1)}
        </span>
        <span className="text-xs text-slate-600">goals avg</span>
        <span className={cn('text-[10px] ml-0.5', overLine ? 'text-green-600' : 'text-red-600/70')}>
          {overLine ? '▲ over' : '▼ under'} line
        </span>
      </FreeStat>
    )
  }

  return (
    <div className="space-y-3">
      <div>
        <SectionLabel>Projected Total</SectionLabel>
        <div className="rounded-lg bg-slate-900/60 border border-slate-700/50 px-3 py-2.5 space-y-2.5">
          <div className="flex items-end justify-between">
            <div>
              <span className={cn('text-xl font-bold tabular-nums', projColor)}>
                {ma.combined_avg.toFixed(1)}
              </span>
              <span className="text-xs text-slate-600 ml-1.5">goals</span>
            </div>
            <span className={cn(
              'text-[11px] font-semibold px-1.5 py-0.5 rounded',
              overLine
                ? 'bg-green-500/10 text-green-400 border border-green-500/20'
                : 'bg-red-500/10 text-red-400 border border-red-500/20',
            )}>
              {overLine ? '▲ OVER 2.5' : '▼ UNDER 2.5'}
            </span>
          </div>
          <div className="relative h-2 rounded-full bg-slate-800 overflow-hidden">
            <div
              className={cn('h-full rounded-full', overLine ? 'bg-green-500' : 'bg-red-500/70')}
              style={{ width: `${barWidthPct}%` }}
            />
            <div className="absolute inset-y-0 w-px bg-slate-500/80" style={{ left: '50%' }} />
          </div>
          <div className="flex justify-between text-[10px] text-slate-700">
            <span>0</span>
            <span className="text-slate-600 font-medium">2.5 line</span>
            <span>5+</span>
          </div>
        </div>
      </div>

      <Divider />

      <div>
        <SectionLabel>Hit Rate</SectionLabel>
        <div className="space-y-2">
          <RateBar label="Home team's games" sublabel="over 2.5" rate={ma.home_over25_rate} />
          <RateBar label="Away team's games" sublabel="over 2.5" rate={ma.away_over25_rate} />
        </div>
      </div>

      <Divider />

      <div className="grid grid-cols-2 gap-x-4">
        <StatRow label="Home avg total" value={`${ma.home_avg_goals_total.toFixed(1)} g`} />
        <StatRow label="Away avg total" value={`${ma.away_avg_goals_total.toFixed(1)} g`} />
      </div>

      {lowData && <LowDataNote count={ma.sample_size} />}
    </div>
  )
}

// ── Football: BTTS ────────────────────────────────────────────

function FootballBTTSBlock({ ma, showFull }: { ma: FootballBTTSAnalysis; showFull: boolean }) {
  const lowData = ma.sample_size < LOW_SAMPLE
  const avgBtts = (ma.btts_rate_in_home_games + ma.btts_rate_in_away_games) / 2

  if (!showFull) {
    const bttsColor = avgBtts >= 0.55 ? 'text-green-400' : 'text-slate-400'
    return (
      <FreeStat label="Scoring Trend" lowData={lowData}>
        <span className={cn('text-xs font-semibold', bttsColor)}>
          {Math.round(avgBtts * 100)}%
        </span>
        <span className="text-xs text-slate-600">BTTS avg</span>
      </FreeStat>
    )
  }

  return (
    <div className="space-y-3">
      <div>
        <SectionLabel>Scoring Trend</SectionLabel>
        <div className="space-y-2">
          <RateBar label="Home team scores" sublabel="≥1 goal" rate={ma.home_scoring_rate} />
          <RateBar label="Away team scores" sublabel="≥1 goal" rate={ma.away_scoring_rate} />
        </div>
      </div>

      <Divider />

      <div>
        <SectionLabel>BTTS Rate</SectionLabel>
        <div className="space-y-2">
          <RateBar label="Home team's games" rate={ma.btts_rate_in_home_games} />
          <RateBar label="Away team's games" rate={ma.btts_rate_in_away_games} />
        </div>
      </div>

      <Divider />

      <div>
        <SectionLabel>Clean Sheet Risk</SectionLabel>
        <div className="space-y-1">
          <StatRow
            label="Home keeps CS at home"
            value={`${Math.round(ma.home_clean_sheet_rate * 100)}%`}
            accent={ma.home_clean_sheet_rate >= 0.35 ? 'amber' : 'default'}
          />
          <StatRow
            label="Away keeps CS on road"
            value={`${Math.round(ma.away_clean_sheet_rate * 100)}%`}
            accent={ma.away_clean_sheet_rate >= 0.35 ? 'amber' : 'default'}
          />
        </div>
      </div>

      {lowData && <LowDataNote count={ma.sample_size} />}
    </div>
  )
}

// ── NBA: Moneyline ────────────────────────────────────────────

function NBAMoneylineBlock({ ma, showFull }: { ma: NBAMoneylineAnalysis; showFull: boolean }) {
  const lowData = ma.sample_size < LOW_SAMPLE
  const homeMarginSign = ma.home_avg_point_margin >= 0 ? '+' : ''
  const awayMarginSign = ma.away_avg_point_margin >= 0 ? '+' : ''

  if (!showFull) {
    return (
      <FreeStat label="Home vs Away" lowData={lowData}>
        <span className={cn('text-xs font-semibold', ma.home_win_rate_at_home >= 0.60 ? 'text-green-400' : 'text-slate-400')}>
          {Math.round(ma.home_win_rate_at_home * 100)}%
        </span>
        <span className="text-xs text-slate-600">home court</span>
      </FreeStat>
    )
  }

  return (
    <div className="space-y-3">
      <div>
        <SectionLabel>Home vs Away</SectionLabel>
        <div className="space-y-2">
          <RateBar label="Home team at home" rate={ma.home_win_rate_at_home} />
          <RateBar label="Away team on road"  rate={ma.away_win_rate_on_road} />
        </div>
      </div>

      <Divider />

      <div>
        <SectionLabel>Recent Form</SectionLabel>
        <div className="space-y-2">
          <RateBar label="Home overall" rate={ma.home_win_rate} />
          <RateBar label="Away overall" rate={ma.away_win_rate} />
        </div>
      </div>

      <Divider />

      <div>
        <SectionLabel>Avg Point Margin</SectionLabel>
        <div className="grid grid-cols-2 gap-x-4">
          <StatRow
            label="Home"
            value={`${homeMarginSign}${ma.home_avg_point_margin.toFixed(1)}`}
            accent={ma.home_avg_point_margin > 0 ? 'green' : 'red'}
          />
          <StatRow
            label="Away"
            value={`${awayMarginSign}${ma.away_avg_point_margin.toFixed(1)}`}
            accent={ma.away_avg_point_margin > 0 ? 'green' : 'red'}
          />
        </div>
      </div>

      {lowData && <LowDataNote count={ma.sample_size} />}
    </div>
  )
}

// ── NBA: Total Points ─────────────────────────────────────────

function NBATotalPointsBlock({ ma, showFull }: { ma: NBATotalPointsAnalysis; showFull: boolean }) {
  const lowData  = ma.sample_size < LOW_SAMPLE
  const overLine = ma.line !== null ? ma.combined_projected_total > ma.line : null
  const projColor =
    overLine === true  ? 'text-green-400' :
    overLine === false ? 'text-red-400'   :
                         'text-slate-300'

  if (!showFull) {
    return (
      <FreeStat label="Projected Total" lowData={lowData}>
        <span className={cn('text-xs font-semibold tabular-nums', projColor)}>
          {ma.combined_projected_total.toFixed(0)} pts
        </span>
        {ma.line && (
          <>
            <span className="text-slate-700">vs</span>
            <span className="text-xs text-slate-500 tabular-nums">{ma.line}</span>
            <span className="text-xs text-slate-600">line</span>
          </>
        )}
      </FreeStat>
    )
  }

  const barMin = (ma.line ?? 220) - 20
  const barPct = ma.line
    ? Math.min(100, Math.max(0, ((ma.combined_projected_total - barMin) / 40) * 100))
    : 0

  return (
    <div className="space-y-3">
      {ma.line !== null && (
        <div>
          <SectionLabel>Projected Total</SectionLabel>
          <div className="rounded-lg bg-slate-900/60 border border-slate-700/50 px-3 py-2.5 space-y-2.5">
            <div className="flex items-end justify-between">
              <div>
                <span className={cn('text-xl font-bold tabular-nums', projColor)}>
                  {ma.combined_projected_total.toFixed(0)}
                </span>
                <span className="text-xs text-slate-600 ml-1.5">pts</span>
              </div>
              <span className={cn(
                'text-[11px] font-semibold px-1.5 py-0.5 rounded',
                overLine
                  ? 'bg-green-500/10 text-green-400 border border-green-500/20'
                  : 'bg-red-500/10 text-red-400 border border-red-500/20',
              )}>
                {overLine ? '▲ OVER' : '▼ UNDER'} {ma.line}
              </span>
            </div>
            <div className="relative h-2 rounded-full bg-slate-800 overflow-hidden">
              <div
                className={cn('h-full rounded-full', overLine ? 'bg-green-500' : 'bg-red-500/70')}
                style={{ width: `${barPct}%` }}
              />
              <div className="absolute inset-y-0 w-px bg-slate-500/80" style={{ left: '50%' }} />
            </div>
            <div className="flex justify-between text-[10px] text-slate-700">
              <span>{barMin}</span>
              <span className="text-slate-600 font-medium">{ma.line} line</span>
              <span>{barMin + 40}+</span>
            </div>
          </div>
        </div>
      )}

      <Divider />

      <div>
        <SectionLabel>Scoring Trend</SectionLabel>
        <div className="grid grid-cols-2 gap-x-4 gap-y-1">
          <StatRow label="Home scores"  value={`${ma.home_avg_points_scored.toFixed(0)} ppg`} />
          <StatRow label="Home allows"  value={`${ma.home_avg_points_allowed.toFixed(0)} ppg`} />
          <StatRow label="Away scores"  value={`${ma.away_avg_points_scored.toFixed(0)} ppg`} />
          <StatRow label="Away allows"  value={`${ma.away_avg_points_allowed.toFixed(0)} ppg`} />
        </div>
      </div>

      <Divider />

      <div>
        <SectionLabel>Hit Rate</SectionLabel>
        <div className="space-y-2">
          <RateBar
            label="Home team's games"
            sublabel={ma.line ? `over ${ma.line}` : undefined}
            rate={ma.home_over_rate}
          />
          <RateBar
            label="Away team's games"
            sublabel={ma.line ? `over ${ma.line}` : undefined}
            rate={ma.away_over_rate}
          />
        </div>
      </div>

      {lowData && <LowDataNote count={ma.sample_size} />}
    </div>
  )
}

// ── Public component ──────────────────────────────────────────

interface Props {
  ma:       MarketAnalysis
  showFull: boolean
}

export function MarketAnalysisBlock({ ma, showFull }: Props) {
  if (!ma) return null

  const block = (() => {
    switch (ma.market) {
      case '1x2':            return <Football1x2Block       ma={ma} showFull={showFull} />
      case 'over_under_2.5': return <FootballOverUnderBlock  ma={ma} showFull={showFull} />
      case 'btts':           return <FootballBTTSBlock       ma={ma} showFull={showFull} />
      case 'moneyline':      return <NBAMoneylineBlock       ma={ma} showFull={showFull} />
      case 'total_points':   return <NBATotalPointsBlock     ma={ma} showFull={showFull} />
      default:               return null
    }
  })()

  if (!block) return null

  // Free: slim wrapper, no border — blends as a contextual note below the pick
  // VIP: contained block with border, sets this apart as the analysis region
  return (
    <div className={cn(
      showFull
        ? 'rounded-xl bg-slate-900/50 border border-slate-700/50 px-3 py-3 space-y-3'
        : 'px-0.5',
    )}>
      {block}
    </div>
  )
}
