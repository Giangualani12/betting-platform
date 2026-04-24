import { Zap, Brain, TrendingUp, ShieldCheck, BarChart2, Target } from 'lucide-react'
import { UpgradeButton } from '@/components/stripe/UpgradeButton'

const BENEFITS = [
  { icon: Brain,       text: 'Full AI reasoning on every pick' },
  { icon: TrendingUp,  text: 'Stake recommendations (Kelly-sized)' },
  { icon: ShieldCheck, text: 'Edge score + model probability' },
  { icon: BarChart2,   text: 'Full track record & ROI history' },
]

interface Props {
  lockedCount?: number
  recentRoi?: number | null      // percentage, e.g. +12.4
  recentWinRate?: number | null  // percentage, e.g. 61.2
}

export function VIPBanner({ lockedCount = 0, recentRoi, recentWinRate }: Props) {
  const hasStats = (recentRoi != null && recentRoi > 0) || (recentWinRate != null && recentWinRate > 0)

  return (
    <div className="relative rounded-2xl overflow-hidden border border-amber-500/30 bg-slate-900">
      {/* Layered background glow */}
      <div className="absolute inset-0 bg-gradient-to-br from-amber-500/12 via-amber-500/4 to-transparent pointer-events-none" />
      <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-amber-400/70 to-transparent" />
      {/* Corner radial — gives depth without being garish */}
      <div className="absolute -top-10 -right-10 w-48 h-48 rounded-full bg-amber-400/6 blur-2xl pointer-events-none" />

      <div className="relative p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-start gap-5">

          {/* Left: headline + stat pills + benefits */}
          <div className="flex-1 min-w-0">

            <div className="flex items-center gap-2 mb-3">
              <div className="w-6 h-6 rounded-md bg-amber-400/20 flex items-center justify-center">
                <Zap className="w-3.5 h-3.5 text-amber-400" />
              </div>
              <span className="text-xs font-bold text-amber-400 uppercase tracking-widest">VIP Access</span>
            </div>

            <h3 className="text-white font-bold text-lg leading-tight mb-2">
              {lockedCount > 0
                ? `${lockedCount} premium pick${lockedCount !== 1 ? 's' : ''} locked today`
                : "You're on the free plan"}
            </h3>

            {/* Stat pills — shown when real data is available */}
            {hasStats ? (
              <div className="flex items-center gap-2 mb-4 flex-wrap">
                {recentWinRate != null && recentWinRate > 0 && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-green-500/10 border border-green-500/20 text-green-400 text-xs font-bold px-2.5 py-1">
                    <Target className="w-2.5 h-2.5" />
                    {recentWinRate.toFixed(1)}% win rate
                  </span>
                )}
                {recentRoi != null && recentRoi > 0 && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-bold px-2.5 py-1">
                    <TrendingUp className="w-2.5 h-2.5" />
                    +{recentRoi.toFixed(1)}% ROI
                  </span>
                )}
                <span className="text-xs text-slate-600">· last 30 days</span>
              </div>
            ) : (
              <p className="text-slate-400 text-sm mb-4">
                VIP members see everything — full AI analysis, stake sizes, and every premium pick.
              </p>
            )}

            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {BENEFITS.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-2 text-xs text-slate-300">
                  <Icon className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  {text}
                </li>
              ))}
            </ul>
          </div>

          {/* Right: CTA */}
          <div className="shrink-0 flex flex-col items-stretch sm:items-end gap-2.5 sm:min-w-[172px]">
            <UpgradeButton className="px-5 shadow-lg shadow-amber-400/20">
              Upgrade to VIP
            </UpgradeButton>
            <div className="flex items-center justify-center sm:justify-end gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 shrink-0" />
              <p className="text-xs text-slate-500">Cancel anytime</p>
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}
