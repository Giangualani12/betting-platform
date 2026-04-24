'use client'

import { useState, useMemo } from 'react'
import { cn } from '@/lib/utils'
import { PickRow } from './PickRow'
import type { AdminPick } from '@/lib/supabase/queries'

type StatusFilter = '' | 'pending' | 'approved' | 'rejected'
type SportFilter  = '' | 'football' | 'basketball'
type TierFilter   = '' | 'free' | 'vip'

interface Props {
  picks: AdminPick[]
}

function FilterPill({
  label,
  active,
  onClick,
  count,
}: {
  label: string
  active: boolean
  onClick: () => void
  count?: number
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors',
        active
          ? 'bg-blue-600/20 border-blue-500/40 text-blue-400'
          : 'border-slate-700 text-slate-400 hover:text-white hover:border-slate-600'
      )}
    >
      {label}
      {count !== undefined && (
        <span className={cn(
          'rounded-full px-1.5 py-0.5 text-[10px] font-bold',
          active ? 'bg-blue-500/30 text-blue-300' : 'bg-slate-800 text-slate-500'
        )}>
          {count}
        </span>
      )}
    </button>
  )
}

export function PicksTable({ picks }: Props) {
  const [status, setStatus] = useState<StatusFilter>('')
  const [sport,  setSport]  = useState<SportFilter>('')
  const [tier,   setTier]   = useState<TierFilter>('')

  const counts = useMemo(() => ({
    pending:    picks.filter(p => p.status === 'pending').length,
    approved:   picks.filter(p => p.status === 'approved').length,
    rejected:   picks.filter(p => p.status === 'rejected').length,
    football:   picks.filter(p => p.sport === 'football').length,
    basketball: picks.filter(p => p.sport === 'basketball').length,
    free:       picks.filter(p => p.tier_required === 'free').length,
    vip:        picks.filter(p => p.tier_required === 'vip').length,
  }), [picks])

  const filtered = useMemo(() => picks.filter(p => {
    if (status && p.status !== status)          return false
    if (sport  && p.sport  !== sport)           return false
    if (tier   && p.tier_required !== tier)     return false
    return true
  }), [picks, status, sport, tier])

  return (
    <div className="space-y-4">
      {/* Filter bar */}
      <div className="flex flex-wrap gap-4">
        {/* Status */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs text-slate-600 font-medium uppercase tracking-wide">Status</span>
          <FilterPill label="All"      active={status === ''}         onClick={() => setStatus('')}         count={picks.length} />
          <FilterPill label="Pending"  active={status === 'pending'}  onClick={() => setStatus('pending')}  count={counts.pending} />
          <FilterPill label="Approved" active={status === 'approved'} onClick={() => setStatus('approved')} count={counts.approved} />
          <FilterPill label="Rejected" active={status === 'rejected'} onClick={() => setStatus('rejected')} count={counts.rejected} />
        </div>

        {/* Sport */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs text-slate-600 font-medium uppercase tracking-wide">Sport</span>
          <FilterPill label="All"        active={sport === ''}           onClick={() => setSport('')} />
          <FilterPill label="⚽ Football" active={sport === 'football'}   onClick={() => setSport('football')}   count={counts.football} />
          <FilterPill label="🏀 NBA"      active={sport === 'basketball'} onClick={() => setSport('basketball')} count={counts.basketball} />
        </div>

        {/* Tier */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs text-slate-600 font-medium uppercase tracking-wide">Tier</span>
          <FilterPill label="All"      active={tier === ''}    onClick={() => setTier('')} />
          <FilterPill label="Free"     active={tier === 'free'} onClick={() => setTier('free')} count={counts.free} />
          <FilterPill label="⚡ VIP"   active={tier === 'vip'}  onClick={() => setTier('vip')}  count={counts.vip} />
        </div>
      </div>

      {/* Result count */}
      <p className="text-xs text-slate-600">
        Showing <span className="text-slate-400 font-semibold">{filtered.length}</span> of {picks.length} picks
      </p>

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900/40 py-12 text-center">
          <p className="text-slate-500 text-sm">No picks match the current filters.</p>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900/80 text-xs font-semibold text-slate-400 uppercase tracking-wide">
                  <th className="px-4 py-3">Fixture</th>
                  <th className="px-3 py-3">Market / Pick</th>
                  <th className="px-3 py-3">Conf / Edge</th>
                  <th className="px-3 py-3 hidden md:table-cell">Odds</th>
                  <th className="px-3 py-3">Tier</th>
                  <th className="px-3 py-3">Result</th>
                  <th className="px-3 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(pick => (
                  <PickRow key={pick.id} pick={pick} />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
