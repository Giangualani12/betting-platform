import Link from 'next/link'
import { Zap } from 'lucide-react'
import { getScannerPicks, getCurrentUser } from '@/lib/supabase/queries'
import { ScannerTabs } from '@/components/scanner/ScannerTabs'

export const revalidate = 60

function GateStrip() {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-amber-500/25 bg-amber-500/5 px-4 py-3">
      <div className="flex items-center gap-2.5 min-w-0">
        <Zap className="w-4 h-4 text-amber-400 shrink-0" />
        <p className="text-sm text-slate-400 truncate">
          <span className="font-semibold text-amber-300">VIP unlocks</span>
          {' '}Pick direction, AI Score, Projection, and Hit Rate across Football and NBA.
        </p>
      </div>
      <Link
        href="/pricing"
        className="shrink-0 flex items-center gap-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 active:bg-amber-500 text-slate-900 text-xs font-bold px-3 py-1.5 transition-colors"
      >
        Upgrade →
      </Link>
    </div>
  )
}

export default async function ScannerPage() {
  const [picks, user] = await Promise.all([
    getScannerPicks(),
    getCurrentUser(),
  ])

  const userTier       = user?.tier ?? 'free'
  const footballPicks  = picks.filter(p => p.sport === 'football')
  const nbaPicks       = picks.filter(p => p.sport === 'basketball')

  return (
    <div className="space-y-6">

      {/* Page header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Scanner</h1>
          <p className="text-sm text-slate-500 mt-1">
            Data-dense analysis on every upcoming pick
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-600 shrink-0 mt-1">
          <span>{footballPicks.length} football</span>
          {nbaPicks.length > 0 && (
            <>
              <span>·</span>
              <span>{nbaPicks.length} NBA</span>
            </>
          )}
        </div>
      </div>

      {/* VIP gate — free users only */}
      {userTier === 'free' && <GateStrip />}

      {/* Sport tabs + table */}
      <ScannerTabs
        footballPicks={footballPicks}
        nbaPicks={nbaPicks}
        userTier={userTier}
      />

    </div>
  )
}
