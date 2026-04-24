'use client'

import { Lock, Clock, Trophy, Zap } from 'lucide-react'
import { cn, formatOdds, decimalToAmerican, formatKickoff } from '@/lib/utils'
import { ConfidenceArc } from '@/components/ui/ConfidenceArc'
import { Badge } from '@/components/ui/Badge'
import { TeamCrest } from './TeamCrest'
import type { PickWithRelations } from '@/lib/supabase/picks-types'
import type { PickAnalysis, FormResult } from '@/lib/supabase/types'
import { MarketAnalysisBlock } from './MarketAnalysisBlock'

// ── Analysis sub-components (inline — only used here) ────────

function FormDot({ r }: { r: FormResult }) {
  return (
    <span className={cn(
      'inline-block w-2 h-2 rounded-full',
      r === 'W' ? 'bg-green-500' : r === 'D' ? 'bg-slate-500' : 'bg-red-500'
    )} title={r === 'W' ? 'Win' : r === 'D' ? 'Draw' : 'Loss'} />
  )
}

function FormStrip({ form, label }: { form: FormResult[]; label: string }) {
  if (form.length === 0) return null
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-xs text-slate-600 w-4 shrink-0">{label}</span>
      <div className="flex gap-1">
        {form.map((r, i) => <FormDot key={i} r={r} />)}
      </div>
    </div>
  )
}

function HitRateBar({ total, wins, rate }: { total: number; wins: number; rate: number }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-slate-500">Our hit rate</span>
        <span className="text-slate-400 font-medium">
          {wins}/{total} ({Math.round(rate * 100)}%)
        </span>
      </div>
      <div className="h-1 rounded-full bg-slate-800 overflow-hidden">
        <div
          className={cn(
            'h-full rounded-full',
            rate >= 0.65 ? 'bg-green-500' : rate >= 0.5 ? 'bg-amber-400' : 'bg-red-500'
          )}
          style={{ width: `${rate * 100}%` }}
        />
      </div>
    </div>
  )
}

function AnalysisBlock({ a, showFull }: { a: PickAnalysis; showFull: boolean }) {
  const hasBaseForm  = a.home_form.length > 0 || a.away_form.length > 0
  const hasMarket    = a.market_analysis !== null
  // 1x2 VIP: venue form lives inside MarketAnalysisBlock — skip the generic dots
  const skipBaseForm = showFull && hasMarket && a.market === '1x2'
  const showBaseForm = hasBaseForm && !skipBaseForm
  const hasAnything  = showBaseForm || hasMarket || showFull

  if (!hasAnything) return null

  const anySignal =
    a.signals.draw_trend ||
    a.signals.away_poor_form ||
    a.signals.home_unbeaten_run >= 4

  return (
    <div className="border-t border-slate-800 pt-3 space-y-3">

      {/* Section header: label left, confidence score right (VIP only) */}
      <div className="flex items-center justify-between">
        <span className="text-[10px] uppercase tracking-widest text-slate-600 font-semibold">
          Analysis
        </span>
        {showFull && (
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] text-slate-600 uppercase tracking-wide">Score</span>
            <span className="text-sm font-bold tabular-nums text-slate-300">
              {a.confidence_score.toFixed(1)}
            </span>
            <span className="text-xs text-slate-700">/10</span>
          </div>
        )}
      </div>

      {/* Generic form dots — free users on non-1x2, or VIP without market data */}
      {showBaseForm && (
        <div className="space-y-1.5">
          <FormStrip form={a.home_form} label="H" />
          <FormStrip form={a.away_form} label="A" />
        </div>
      )}

      {/* Market-specific analysis — compact teaser for free, full block for VIP */}
      {hasMarket && (
        <MarketAnalysisBlock ma={a.market_analysis} showFull={showFull} />
      )}

      {/* VIP-only base stats */}
      {showFull && (
        <>
          {a.market_hit_rate && a.market_hit_rate.total >= 5 && (
            <HitRateBar
              total={a.market_hit_rate.total}
              wins={a.market_hit_rate.wins}
              rate={a.market_hit_rate.rate}
            />
          )}

          {a.h2h && a.h2h.total > 0 && (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[10px] uppercase tracking-widest text-slate-600 font-semibold shrink-0">H2H</span>
              <div className="flex items-center gap-1.5 ml-1">
                <span className="text-green-400 font-semibold">{a.h2h.home_wins}W</span>
                <span className="text-slate-700">·</span>
                <span className="text-slate-500">{a.h2h.draws}D</span>
                <span className="text-slate-700">·</span>
                <span className="text-red-400 font-semibold">{a.h2h.away_wins}L</span>
              </div>
              <span className="text-slate-700 ml-auto">{a.h2h.total} meetings</span>
            </div>
          )}

          {anySignal && (
            <div className="flex items-center gap-1.5 flex-wrap">
              {a.signals.draw_trend && (
                <span className="inline-flex items-center text-[11px] bg-slate-800/80 border border-slate-700/40 text-slate-400 rounded-full px-2 py-0.5">
                  Draw trend
                </span>
              )}
              {a.signals.away_poor_form && (
                <span className="inline-flex items-center text-[11px] bg-slate-800/80 border border-slate-700/40 text-slate-400 rounded-full px-2 py-0.5">
                  Away poor form
                </span>
              )}
              {a.signals.home_unbeaten_run >= 4 && (
                <span className="inline-flex items-center text-[11px] bg-green-500/10 border border-green-500/20 text-green-400 rounded-full px-2 py-0.5">
                  {a.signals.home_unbeaten_run} unbeaten
                </span>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}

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

const MARKET_LABELS: Record<string, string> = {
  '1x2':            'Match Result',
  'over_under_2.5': 'Over / Under 2.5',
  'btts':           'Both Teams to Score',
  'moneyline':      'Moneyline',
  'spread':         'Spread',
  'total_points':   'Total Points',
}

function getPredictionLabel(
  prediction: string,
  homeTeam: string,
  awayTeam: string,
  line: number | null,
): string {
  switch (prediction) {
    case 'home':  return homeTeam
    case 'away':  return awayTeam
    case 'draw':  return 'Draw'
    case 'over':  return line != null ? `Over ${line}` : 'Over'
    case 'under': return line != null ? `Under ${line}` : 'Under'
    case 'yes':   return 'Both Teams Score'
    case 'no':    return 'Clean Sheet'
    default:      return prediction
  }
}

function getResultBadge(result: string | null) {
  if (!result) return null
  const map: Record<string, { label: string; variant: 'green' | 'red' | 'default' | 'amber' }> = {
    win:  { label: 'WON',  variant: 'green' },
    loss: { label: 'LOST', variant: 'red' },
    push: { label: 'PUSH', variant: 'amber' },
    void: { label: 'VOID', variant: 'default' },
  }
  const r = map[result]
  return r ? <Badge variant={r.variant}>{r.label}</Badge> : null
}

interface Props {
  pick:     PickWithRelations
  userTier?: 'free' | 'vip'
}

export function PickCard({ pick, userTier = 'free' }: Props) {
  // isLocked: this is a VIP pick shown as a teaser to a free user
  const isLocked = pick.tier_required === 'vip' && userTier === 'free'
  // showAnalysis: only VIP subscribers see confidence, edge, probability, reasoning
  const showAnalysis = userTier === 'vip'

  const { fixture } = pick
  const flag = COMPETITION_FLAGS[fixture.competition.slug] ?? '🌍'
  const valueColors = { high: 'green', medium: 'amber', low: 'red' } as const

  const kickoff     = new Date(fixture.kickoff_at)
  const now         = new Date()
  const hoursUntil  = (kickoff.getTime() - now.getTime()) / 3_600_000
  const kickoffLabel = hoursUntil > 0 && hoursUntil < 3
    ? `In ${Math.round(hoursUntil * 60)}min`
    : formatKickoff(fixture.kickoff_at)

  return (
    <div className={cn(
      'group relative rounded-2xl border overflow-hidden transition-all duration-200',
      isLocked
        ? 'bg-slate-900/50 border-slate-800 hover:border-amber-500/30'
        : 'bg-slate-900/80 border-slate-800 hover:border-blue-500/40 hover:shadow-[0_0_32px_rgba(37,99,235,0.10)]'
    )}>
      {/* Sport colour bar */}
      <div className={cn(
        'absolute top-0 left-0 right-0 h-px',
        isLocked
          ? 'bg-gradient-to-r from-transparent via-amber-500/40 to-transparent'
          : pick.sport === 'football'
            ? 'bg-gradient-to-r from-transparent via-blue-500 to-transparent'
            : 'bg-gradient-to-r from-transparent via-amber-400 to-transparent'
      )} />

      {isLocked && (
        <div className="absolute inset-0 bg-gradient-to-br from-amber-500/[0.03] to-transparent pointer-events-none" />
      )}

      <div className="p-4 sm:p-5">

        {/* ── Row 1: competition + kickoff ── */}
        <div className="flex items-center justify-between mb-2.5">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <span className="text-sm">{flag}</span>
            <span className="font-medium text-slate-400">{fixture.competition.name}</span>
          </div>
          <div className={cn(
            'flex items-center gap-1 text-xs',
            hoursUntil > 0 && hoursUntil < 3 ? 'text-amber-400' : 'text-slate-500'
          )}>
            <Clock className="w-3 h-3" />
            <span>{kickoffLabel}</span>
          </div>
        </div>

        {/* ── Row 2: teams + confidence arc (arc only for VIP users) ── */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="space-y-1.5 min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <TeamCrest teamName={fixture.home_team} size={22} />
              <span className="text-white font-semibold text-sm sm:text-[15px] leading-snug truncate">
                {fixture.home_team}
              </span>
            </div>
            <div className="text-slate-700 text-xs pl-1">vs</div>
            <div className="flex items-center gap-2">
              <TeamCrest teamName={fixture.away_team} size={22} />
              <span className="text-white font-semibold text-sm sm:text-[15px] leading-snug truncate">
                {fixture.away_team}
              </span>
            </div>
          </div>

          {/* Confidence arc — VIP subscribers only */}
          {showAnalysis && (
            <div className="shrink-0 flex flex-col items-center gap-1">
              <ConfidenceArc value={pick.confidence} size={54} />
              <span className="text-xs text-slate-500">confidence</span>
            </div>
          )}
        </div>

        {/* ── Row 3: market + badges ── */}
        <div className="flex items-center gap-2 mb-2 flex-wrap">
          <Badge variant="blue">{MARKET_LABELS[pick.market] ?? pick.market}</Badge>
          {isLocked && <Badge variant="gold">⚡ VIP</Badge>}
          {getResultBadge(pick.result)}
          {/* Value rating visible to all as a teaser signal — no specific numbers */}
          {!isLocked && pick.value_rating && (
            <Badge variant={valueColors[pick.value_rating]}>
              {pick.value_rating.toUpperCase()} VALUE
            </Badge>
          )}
        </div>

        {/* ── Row 4: prediction or redacted lock ── */}
        <div className={cn(
          'rounded-xl px-3 py-2.5 mb-3',
          isLocked
            ? 'bg-amber-500/5 border border-amber-500/10'
            : 'bg-slate-800/60 border border-slate-700/50'
        )}>
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <span className="text-xs text-slate-500 block mb-0.5">Our Pick</span>

              {isLocked ? (
                /* Redacted — don't render the actual prediction in the DOM */
                <div className="flex items-center gap-2 mt-0.5">
                  <div className="h-4 w-28 rounded bg-amber-500/15 border border-amber-500/20" />
                  <Zap className="w-3 h-3 text-amber-400/60 shrink-0" />
                </div>
              ) : (
                <span className="font-bold text-sm text-white">
                  {getPredictionLabel(pick.prediction, fixture.home_team, fixture.away_team, pick.line)}
                </span>
              )}
            </div>

            <div className="text-right shrink-0">
              <span className="text-xs text-slate-500 block mb-0.5">Odds</span>
              {pick.decimal_odds ? (
                <span className="text-white font-semibold text-sm">
                  {formatOdds(pick.decimal_odds)}
                  <span className="text-slate-500 font-normal text-xs ml-1">
                    {decimalToAmerican(pick.decimal_odds)}
                  </span>
                </span>
              ) : <span className="text-slate-500 text-sm">—</span>}
            </div>
          </div>
        </div>

        {/* ── Row 5: edge + probability — VIP subscribers only ── */}
        {showAnalysis && (
          <div className="flex items-center gap-3 mb-3 flex-wrap">
            {pick.edge != null && (
              <span className="text-xs text-green-400 font-medium">
                +{(pick.edge * 100).toFixed(1)}% edge
              </span>
            )}
            {pick.our_probability != null && (
              <span className="text-xs text-slate-500">
                {(pick.our_probability * 100).toFixed(0)}% model prob
              </span>
            )}
            {pick.market_probability != null && (
              <span className="text-xs text-slate-600">
                vs {(pick.market_probability * 100).toFixed(0)}% market
              </span>
            )}
          </div>
        )}

        {/* ── Row 6: reasoning or lock CTA ── */}
        {isLocked ? (
          <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 flex items-center gap-3">
            <div className="shrink-0 w-8 h-8 rounded-lg bg-amber-400/10 flex items-center justify-center">
              <Lock className="w-4 h-4 text-amber-400" />
            </div>
            <div>
              <p className="text-xs font-semibold text-amber-300 mb-0.5">Full analysis locked</p>
              <p className="text-xs text-slate-500 leading-relaxed">
                Pick, reasoning, stake guide & edge — VIP only.
              </p>
            </div>
          </div>
        ) : (
          showAnalysis && pick.reasoning && (
            <div className="border-t border-slate-800 pt-3">
              <p className="text-xs text-slate-400 leading-relaxed">{pick.reasoning}</p>
            </div>
          )
        )}

        {/* ── Row 7: stats analysis block ── */}
        {pick.analysis_data && !isLocked && (
          <AnalysisBlock a={pick.analysis_data} showFull={showAnalysis} />
        )}

        {/* ── Row 8: stake recommendation — VIP subscribers only ── */}
        {showAnalysis && !isLocked && pick.recommended_stake && (
          <div className="mt-3 pt-3 border-t border-slate-800 flex items-center gap-2.5">
            <Trophy className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span className="text-xs text-slate-400">Stake:</span>
            <div className="flex gap-1">
              {Array.from({ length: 5 }, (_, i) => (
                <div key={i} className={cn(
                  'w-3.5 h-3.5 rounded-sm transition-colors',
                  i < pick.recommended_stake! ? 'bg-green-500' : 'bg-slate-700'
                )} />
              ))}
            </div>
            <span className="text-xs text-green-400 font-semibold">
              {pick.recommended_stake}/5 units
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
