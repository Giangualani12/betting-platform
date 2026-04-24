import { Zap } from 'lucide-react'
import { PickFeed } from '@/components/picks/PickFeed'
import { StatsBar } from '@/components/dashboard/StatsBar'
import { VIPBanner } from '@/components/dashboard/VIPBanner'
import { getApprovedPicks, getCurrentUser, getModelStats } from '@/lib/supabase/queries'
import { curateDashboardPicks } from '@/lib/supabase/curate'

export const revalidate = 60

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ upgraded?: string }>
}) {
  const [picks, user, modelStats, params] = await Promise.all([
    getApprovedPicks(),
    getCurrentUser(),
    getModelStats(),
    searchParams,
  ])

  const justUpgraded = params.upgraded === '1'

  // Curate before splitting: one best pick per fixture, sorted by edge DESC
  const curated   = curateDashboardPicks(picks)
  const userTier  = user?.tier ?? 'free'
  const freePicks = curated.filter(p => p.tier_required === 'free')
  const vipPicks  = curated.filter(p => p.tier_required === 'vip')

  // What each tier actually sees
  const visiblePicks = userTier === 'vip' ? curated        : freePicks.slice(0, 5)
  const teaserPicks  = userTier === 'vip' ? []             : vipPicks.slice(0, 3)

  // Real VIP count drives the banner FOMO number — not the teaser slice
  const totalVipCount = vipPicks.length

  const today = new Date().toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long',
  })

  return (
    <div className="space-y-6">
      {/* Upgrade confirmation banner */}
      {justUpgraded && (
        <div className="flex items-center gap-3 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3">
          <Zap className="w-4 h-4 text-amber-400 shrink-0" />
          <p className="text-sm font-semibold text-amber-300">
            Welcome to VIP — all picks and premium features are now unlocked.
          </p>
        </div>
      )}

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Today's Picks</h1>
          <div className="flex items-center gap-3 mt-1">
            <p className="text-sm text-slate-400">{today}</p>
            {userTier === 'vip' && picks.length > 0 && (
              <>
                <span className="text-slate-700">·</span>
                <span className="text-xs text-slate-500">
                  {picks.length} pick{picks.length !== 1 ? 's' : ''}
                </span>
              </>
            )}
          </div>
          {/* Free-user pick split — badges make the free/locked ratio immediately visible */}
          {userTier === 'free' && picks.length > 0 && (
            <div className="flex items-center gap-2 mt-2">
              <span className="inline-flex items-center rounded-full bg-slate-800/80 border border-slate-700/60 text-slate-300 text-xs font-medium px-2.5 py-0.5">
                {Math.min(freePicks.length, 5)} free picks
              </span>
              {totalVipCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/10 border border-amber-400/25 text-amber-400 text-xs font-semibold px-2.5 py-0.5">
                  <Zap className="w-2.5 h-2.5" />
                  {totalVipCount} locked
                </span>
              )}
            </div>
          )}
        </div>
        <div className="flex items-center gap-1.5 text-xs text-slate-500 bg-slate-900/80 border border-slate-800 rounded-lg px-3 py-1.5 shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
          Model live
        </div>
      </div>

      {/* Model-wide stats — trust signal for all users */}
      <StatsBar allTime={modelStats?.allTime ?? null} last30={modelStats?.last30 ?? null} />

      {/* VIP upsell — data-driven, shown above the feed so it frames context */}
      {userTier === 'free' && totalVipCount > 0 && (
        <VIPBanner
          lockedCount={totalVipCount}
          recentRoi={modelStats?.last30?.roi ?? null}
          recentWinRate={modelStats?.last30?.winRate ?? null}
        />
      )}

      {/* Pick feed */}
      <PickFeed
        picks={visiblePicks}
        teaserPicks={teaserPicks}
        totalVipCount={totalVipCount}
        userTier={userTier}
      />
    </div>
  )
}
