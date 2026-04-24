'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'
import { updateStatus, updateTier } from '@/app/admin/picks/actions'
import type { AdminPick } from '@/lib/supabase/queries'

const MARKET_LABEL: Record<string, string> = {
  '1x2':            'Result',
  'over_under_2.5': 'O/U 2.5',
  'btts':           'BTTS',
  'moneyline':      'ML',
  'spread':         'Spread',
  'total_points':   'Total',
}

const RESULT_STYLES: Record<string, string> = {
  win:  'bg-green-500/15 text-green-400 ring-green-500/30',
  loss: 'bg-red-500/15 text-red-400 ring-red-500/30',
  push: 'bg-slate-500/15 text-slate-300 ring-slate-500/30',
  void: 'bg-slate-700/40 text-slate-500 ring-slate-700/30',
}

interface Props { pick: AdminPick }

export function PickRow({ pick }: Props) {
  const [busy, setBusy] = useState(false)

  async function doStatus(status: string) {
    setBusy(true)
    await updateStatus(pick.id, status)
    setBusy(false)
  }

  async function doTier(tier: string) {
    setBusy(true)
    await updateTier(pick.id, tier)
    setBusy(false)
  }

  const kickoff = new Date(pick.fixture.kickoff_at).toLocaleString('en-GB', {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  })

  const edgePct = pick.edge != null ? `${(pick.edge * 100).toFixed(1)}%` : '—'

  return (
    <tr className={cn(
      'border-t border-slate-800/60 text-sm transition-colors',
      busy ? 'opacity-40 pointer-events-none' : 'hover:bg-slate-800/20'
    )}>

      {/* Fixture */}
      <td className="px-4 py-3 min-w-[180px]">
        <div className="font-medium text-white leading-snug">
          {pick.fixture.home_team} <span className="text-slate-600 text-xs">vs</span> {pick.fixture.away_team}
        </div>
        <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
          <span>{pick.fixture.competition.name}</span>
          <span className="text-slate-700">·</span>
          <span>{kickoff}</span>
          <span className={cn(
            'text-xs font-semibold',
            pick.sport === 'football' ? 'text-blue-400' : 'text-amber-400'
          )}>
            {pick.sport === 'football' ? '⚽' : '🏀'}
          </span>
        </div>
      </td>

      {/* Market / Prediction */}
      <td className="px-3 py-3 min-w-[100px]">
        <div className="text-xs text-slate-500">{MARKET_LABEL[pick.market] ?? pick.market}</div>
        <div className="font-semibold text-white">{pick.prediction}</div>
        {pick.line != null && <div className="text-xs text-slate-600">line {pick.line}</div>}
      </td>

      {/* Confidence + Edge */}
      <td className="px-3 py-3 whitespace-nowrap">
        <div className={cn(
          'font-bold',
          pick.confidence >= 80 ? 'text-green-400'
            : pick.confidence >= 65 ? 'text-amber-400'
            : 'text-slate-300'
        )}>
          {pick.confidence}%
        </div>
        <div className="text-xs text-slate-500">
          edge <span className={pick.edge != null && pick.edge >= 0.05 ? 'text-blue-400' : 'text-slate-400'}>
            {edgePct}
          </span>
        </div>
      </td>

      {/* Odds */}
      <td className="px-3 py-3 hidden md:table-cell whitespace-nowrap">
        <span className="text-slate-300">{pick.decimal_odds?.toFixed(2) ?? '—'}</span>
      </td>

      {/* Tier toggle */}
      <td className="px-3 py-3">
        <div className="flex rounded-lg overflow-hidden border border-slate-700 w-fit text-xs font-semibold">
          {(['free', 'vip'] as const).map(t => (
            <button
              key={t}
              disabled={busy}
              onClick={() => doTier(t)}
              className={cn(
                'px-2.5 py-1 transition-colors',
                pick.tier_required === t
                  ? t === 'vip' ? 'bg-amber-400 text-slate-900' : 'bg-blue-600 text-white'
                  : 'text-slate-500 hover:text-white'
              )}
            >
              {t === 'vip' ? '⚡' : 'Free'}
            </button>
          ))}
        </div>
      </td>

      {/* Result */}
      <td className="px-3 py-3">
        {pick.result ? (
          <span className={cn(
            'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ring-1 capitalize',
            RESULT_STYLES[pick.result] ?? 'text-slate-500'
          )}>
            {pick.result}
          </span>
        ) : (
          <span className="text-xs text-slate-700">ungraded</span>
        )}
      </td>

      {/* Status + actions */}
      <td className="px-3 py-3 min-w-[160px]">
        <div className="flex flex-col gap-1.5">
          <div className="flex gap-1 flex-wrap">
            <button
              disabled={busy || pick.status === 'approved'}
              onClick={() => doStatus('approved')}
              className={cn(
                'text-xs px-2.5 py-1 rounded-md font-semibold border transition-colors',
                pick.status === 'approved'
                  ? 'border-green-500/50 bg-green-500/15 text-green-400 cursor-default'
                  : 'border-green-500/30 text-green-400 hover:bg-green-500/10'
              )}
            >
              ✓ Approve
            </button>
            <button
              disabled={busy || pick.status === 'rejected'}
              onClick={() => doStatus('rejected')}
              className={cn(
                'text-xs px-2.5 py-1 rounded-md font-semibold border transition-colors',
                pick.status === 'rejected'
                  ? 'border-red-500/50 bg-red-500/15 text-red-400 cursor-default'
                  : 'border-red-500/30 text-red-400 hover:bg-red-500/10'
              )}
            >
              ✗ Reject
            </button>
            {pick.status !== 'pending' && (
              <button
                disabled={busy}
                onClick={() => doStatus('pending')}
                className="text-xs px-2.5 py-1 rounded-md border border-slate-700 text-slate-500 hover:text-slate-300 transition-colors"
              >
                Pending
              </button>
            )}
          </div>
        </div>
      </td>
    </tr>
  )
}
