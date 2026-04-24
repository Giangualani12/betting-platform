'use client'

import { useEffect } from 'react'
import { X, Clock, Lock, Zap } from 'lucide-react'
import Link from 'next/link'
import { PickCard } from '@/components/picks/PickCard'
import { cn, formatOdds, decimalToAmerican } from '@/lib/utils'
import type { PickWithRelations } from '@/lib/supabase/picks-types'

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

const MARKET_LABEL: Record<string, string> = {
  '1x2':            '1X2',
  'over_under_2.5': 'O/U 2.5',
  'btts':           'BTTS',
  'moneyline':      'Moneyline',
  'spread':         'Spread',
  'total_points':   'Total Points',
}

function predictionLabel(pick: PickWithRelations): string {
  const { prediction, line, fixture } = pick
  switch (prediction) {
    case 'home':       return fixture.home_team
    case 'away':       return fixture.away_team
    case 'draw':       return 'Draw'
    case 'over':
    case 'over_2.5':   return line != null ? `Over ${line}` : 'Over'
    case 'under':
    case 'under_2.5':  return line != null ? `Under ${line}` : 'Under'
    case 'yes':        return 'Both Teams Score'
    case 'no':         return 'No BTTS'
    default:           return prediction
  }
}

function koLabel(kickoffAt: string): string {
  const ko  = new Date(kickoffAt)
  const now = new Date()
  const ms  = ko.getTime() - now.getTime()
  if (ms < 0) return 'Live now'
  if (ms < 3_600_000) return `In ${Math.round(ms / 60_000)} min`
  const time = ko.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  if (ko.toDateString() === now.toDateString()) return `Today ${time}`
  if (ko.toDateString() === new Date(now.getTime() + 86_400_000).toDateString()) return `Tomorrow ${time}`
  return ko.toLocaleDateString('en-GB', { weekday: 'short', month: 'short', day: 'numeric' }) + ` · ${time}`
}

// ── Summary strip — 3 key numbers above the full PickCard ────

function SummaryStrip({ pick, isVIP }: { pick: PickWithRelations; isVIP: boolean }) {
  const score    = pick.analysis_data?.confidence_score ?? null
  const hitR     = pick.analysis_data?.market_hit_rate
  const hasHitR  = hitR && hitR.total >= 5

  const scoreColor =
    score == null ? 'text-slate-500' :
    score >= 7    ? 'text-green-400' :
    score >= 5    ? 'text-amber-400' : 'text-slate-500'

  const scoreBg =
    score == null ? 'bg-slate-800/60 border-slate-700/40' :
    score >= 7    ? 'bg-green-500/10 border-green-500/25' :
    score >= 5    ? 'bg-amber-400/10 border-amber-400/25' : 'bg-slate-800/60 border-slate-700/40'

  return (
    <div className="grid grid-cols-3 gap-2 mb-4">

      {/* Score */}
      <div className={cn('rounded-lg border px-3 py-2.5 text-center', scoreBg)}>
        <div className="text-[10px] text-slate-600 uppercase tracking-wider mb-1">AI Score</div>
        {isVIP ? (
          score != null ? (
            <div className={cn('text-xl font-bold tabular-nums leading-none', scoreColor)}>
              {score.toFixed(1)}
              <span className="text-xs font-normal text-slate-600 ml-0.5">/10</span>
            </div>
          ) : (
            <div className="text-sm text-slate-700">—</div>
          )
        ) : (
          <div className="flex justify-center">
            <Lock className="w-4 h-4 text-amber-400/40 mt-0.5" />
          </div>
        )}
      </div>

      {/* Pick */}
      <div className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2.5 text-center">
        <div className="text-[10px] text-slate-600 uppercase tracking-wider mb-1">Pick</div>
        {isVIP ? (
          <div className="text-xs font-bold text-white leading-tight truncate">
            {predictionLabel(pick)}
          </div>
        ) : (
          <div className="flex justify-center">
            <Lock className="w-4 h-4 text-amber-400/40 mt-0.5" />
          </div>
        )}
      </div>

      {/* Odds */}
      <div className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2.5 text-center">
        <div className="text-[10px] text-slate-600 uppercase tracking-wider mb-1">Odds</div>
        {pick.decimal_odds ? (
          <div>
            <div className="text-sm font-bold text-slate-200 tabular-nums leading-none">
              {formatOdds(pick.decimal_odds)}
            </div>
            <div className="text-[10px] text-slate-600 tabular-nums mt-0.5">
              {decimalToAmerican(pick.decimal_odds)}
            </div>
          </div>
        ) : (
          <div className="text-sm text-slate-700">—</div>
        )}
      </div>

    </div>
  )
}

// ── Main sheet component ──────────────────────────────────────

interface Props {
  pick:     PickWithRelations | null
  userTier: 'free' | 'vip'
  onClose:  () => void
}

export function ScannerSheet({ pick, userTier, onClose }: Props) {
  const isVIP = userTier === 'vip'

  useEffect(() => {
    if (!pick) return
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [pick, onClose])

  useEffect(() => {
    document.body.style.overflow = pick ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [pick])

  if (!pick) return null

  const flag  = COMPETITION_FLAGS[pick.fixture.competition.slug] ?? '🌍'
  const score = pick.analysis_data?.confidence_score ?? null
  const isTop = score != null && score >= 7

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-slate-950/75 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Panel */}
      <div className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-[400px] bg-slate-950 border-l border-slate-800 shadow-2xl flex flex-col">

        {/* Header */}
        <div className={cn(
          'shrink-0 px-4 pt-4 pb-3 border-b',
          isTop ? 'border-green-500/20 bg-green-500/5' : 'border-slate-800',
        )}>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              {/* Competition + kickoff line */}
              <div className="flex items-center gap-1.5 mb-2">
                <span className="text-sm">{flag}</span>
                <span className="text-xs text-slate-500 truncate">{pick.fixture.competition.name}</span>
                <span className="text-slate-700 text-xs">·</span>
                <Clock className="w-3 h-3 text-slate-600 shrink-0" />
                <span className="text-xs text-slate-500 shrink-0">{koLabel(pick.fixture.kickoff_at)}</span>
              </div>

              {/* Teams */}
              <div className="space-y-0.5">
                <p className="text-sm font-bold text-white leading-snug truncate">
                  {pick.fixture.home_team}
                </p>
                <p className="text-xs text-slate-500 leading-snug truncate pl-0.5">
                  vs {pick.fixture.away_team}
                </p>
              </div>

              {/* Market + top pick badge */}
              <div className="flex items-center gap-2 mt-2">
                <span className="text-[11px] bg-slate-800 border border-slate-700/50 text-slate-400 rounded px-1.5 py-0.5 font-medium">
                  {MARKET_LABEL[pick.market] ?? pick.market}
                </span>
                {isTop && (
                  <span className="text-[11px] bg-green-500/15 border border-green-500/25 text-green-400 rounded px-1.5 py-0.5 font-semibold">
                    ⚡ Top Pick
                  </span>
                )}
              </div>
            </div>

            <button
              onClick={onClose}
              className="shrink-0 rounded-lg p-1.5 text-slate-500 hover:text-white hover:bg-slate-800 transition-colors mt-0.5"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-4 pt-4 pb-6 space-y-0">

          {/* Quick-scan strip */}
          <SummaryStrip pick={pick} isVIP={isVIP} />

          {/* Full PickCard */}
          <PickCard pick={pick} userTier={userTier} />

          {/* Upgrade CTA — free users only */}
          {!isVIP && (
            <div className="mt-4 rounded-xl border border-amber-400/20 bg-amber-400/5 p-4">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-amber-400/15 flex items-center justify-center shrink-0">
                  <Zap className="w-4 h-4 text-amber-400" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-amber-300 mb-1">
                    Unlock the full picture
                  </p>
                  <p className="text-xs text-slate-500 leading-relaxed mb-3">
                    AI Score, Pick direction, Projection, Hit Rate, edge analysis and full reasoning — all behind VIP.
                  </p>
                  <Link
                    href="/pricing"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 active:bg-amber-500 text-slate-900 text-xs font-bold px-3 py-1.5 transition-colors"
                  >
                    <Zap className="w-3 h-3" />
                    Go VIP
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
