import { BarChart2, Globe, Dumbbell, Zap } from 'lucide-react'
import Link from 'next/link'
import { PickCard } from './PickCard'
import type { PickWithRelations } from '@/lib/supabase/picks-types'

interface Props {
  picks:         PickWithRelations[]
  teaserPicks?:  PickWithRelations[]
  totalVipCount?: number
  userTier?:     'free' | 'vip'
}

function SportSection({
  icon, label, picks, userTier, sport,
}: {
  icon:     React.ReactNode
  label:    string
  picks:    PickWithRelations[]
  userTier: 'free' | 'vip'
  sport:    'football' | 'basketball'
}) {
  return (
    <section>
      <div className="flex items-center gap-3 mb-4">
        <div className={`flex items-center justify-center w-8 h-8 rounded-lg ${
          sport === 'football' ? 'bg-blue-500/15' : 'bg-amber-400/15'
        }`}>
          <span className={sport === 'football' ? 'text-blue-400' : 'text-amber-400'}>
            {icon}
          </span>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-white">{label}</h2>
          <p className="text-xs text-slate-500">{picks.length} pick{picks.length !== 1 ? 's' : ''} today</p>
        </div>
        <div className={`ml-auto h-px flex-1 ${
          sport === 'football'
            ? 'bg-gradient-to-r from-blue-500/30 to-transparent'
            : 'bg-gradient-to-r from-amber-400/30 to-transparent'
        }`} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {picks.map(pick => (
          <PickCard key={pick.id} pick={pick} userTier={userTier} />
        ))}
      </div>
    </section>
  )
}

function VIPTeaserSection({
  teaserPicks,
  totalVipLocked,
}: {
  teaserPicks:    PickWithRelations[]
  totalVipLocked: number
}) {
  const extraCount = totalVipLocked - teaserPicks.length

  return (
    <section>
      {/* Centered separator — visually breaks free picks from VIP picks */}
      <div className="flex items-center gap-3 mb-6">
        <div className="h-px flex-1 bg-gradient-to-r from-transparent via-slate-800 to-transparent" />
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-400/70 uppercase tracking-widest">
          <Zap className="w-3 h-3" />
          VIP Picks
        </span>
        <div className="h-px flex-1 bg-gradient-to-r from-transparent via-slate-800 to-transparent" />
      </div>

      {/* Section header */}
      <div className="flex items-center gap-3 mb-4">
        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-amber-400/20 ring-1 ring-amber-400/15">
          <Zap className="w-4 h-4 text-amber-400" />
        </div>
        <div>
          <h2 className="text-sm font-semibold text-white">Premium Picks</h2>
          <p className="text-xs text-amber-400/60">
            Showing {teaserPicks.length} of {totalVipLocked} — unlock all with VIP
          </p>
        </div>
        <div className="ml-auto h-px flex-1 bg-gradient-to-r from-amber-500/25 to-transparent" />
        <Link
          href="/pricing"
          className="shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-amber-400/30 bg-amber-400/10 hover:bg-amber-400/20 text-amber-400 text-xs font-semibold px-3 py-1.5 transition-colors"
        >
          Unlock all →
        </Link>
      </div>

      {/* Teaser cards — always locked */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {teaserPicks.map(pick => (
          <PickCard key={pick.id} pick={pick} userTier="free" />
        ))}
      </div>

      {/* Extra picks footer — copy explains the value, not just the count */}
      {extraCount > 0 && (
        <div className="mt-4 rounded-xl border border-amber-500/20 bg-gradient-to-r from-amber-500/8 to-transparent px-4 py-3.5 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-white">
              +{extraCount} more premium pick{extraCount !== 1 ? 's' : ''} today
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              Full AI reasoning, edge score, and stake size on every one
            </p>
          </div>
          <Link
            href="/pricing"
            className="shrink-0 flex items-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-900 text-xs font-bold px-3.5 py-2 transition-colors shadow-sm shadow-amber-400/20"
          >
            <Zap className="w-3 h-3" />
            Go VIP
          </Link>
        </div>
      )}
    </section>
  )
}

export function PickFeed({ picks, teaserPicks = [], totalVipCount, userTier = 'free' }: Props) {
  const football   = picks.filter(p => p.sport === 'football')
  const basketball = picks.filter(p => p.sport === 'basketball')
  const hasPicks   = picks.length > 0
  const hasTeasers = teaserPicks.length > 0

  if (!hasPicks && !hasTeasers) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900/40 flex flex-col items-center justify-center py-20 px-4 text-center">
        <div className="w-12 h-12 rounded-xl bg-slate-800 flex items-center justify-center mb-4">
          <BarChart2 className="w-6 h-6 text-slate-600" />
        </div>
        <p className="text-white font-semibold mb-1">No picks published yet</p>
        <p className="text-slate-500 text-sm max-w-xs">
          Today's picks will appear here once the model runs and picks are approved. Check back soon.
        </p>
      </div>
    )
  }

  // Real total drives "Showing X of N" in the teaser section header
  const totalVipLocked = totalVipCount ?? teaserPicks.length

  return (
    <div className="space-y-10">
      {football.length > 0 && (
        <SportSection
          icon={<Globe className="w-4 h-4" />}
          label="Football"
          picks={football}
          userTier={userTier}
          sport="football"
        />
      )}

      {basketball.length > 0 && (
        <SportSection
          icon={<Dumbbell className="w-4 h-4" />}
          label="NBA"
          picks={basketball}
          userTier={userTier}
          sport="basketball"
        />
      )}

      {hasTeasers && (
        <VIPTeaserSection
          teaserPicks={teaserPicks}
          totalVipLocked={totalVipLocked}
        />
      )}
    </div>
  )
}
