import { TrendingUp, Target, BarChart2, Calendar, Activity } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { ModelStatsSlice } from '@/lib/supabase/queries'

interface Props {
  allTime: ModelStatsSlice | null
  last30:  ModelStatsSlice | null
}

function Card({
  icon, label, value, sub, color, dim = false,
}: {
  icon: React.ReactNode
  label: string
  value: string
  sub?: string
  color: string
  dim?: boolean
}) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3 flex items-center gap-3">
      <div className={cn('shrink-0', dim ? 'text-slate-600' : color)}>{icon}</div>
      <div className="min-w-0">
        <div className={cn('text-xl font-bold leading-tight', dim ? 'text-slate-600' : color)}>
          {value}
        </div>
        <div className="text-xs text-slate-400 truncate">{label}</div>
        {sub && <div className="text-xs text-slate-600 truncate">{sub}</div>}
      </div>
    </div>
  )
}

export function StatsBar({ allTime, last30 }: Props) {
  const noData = !allTime || allTime.totalPicks === 0

  if (noData) {
    return (
      <div className="space-y-2">
        <p className="text-xs text-slate-600 uppercase tracking-widest font-medium">Model performance</p>
        <div className="rounded-xl border border-dashed border-slate-800 bg-slate-900/30 px-5 py-4 flex items-center gap-3">
          <Activity className="w-4 h-4 text-slate-700 shrink-0" />
          <p className="text-xs text-slate-600">
            Win rate, ROI, and pick counts will appear here once the first picks are graded.
          </p>
        </div>
      </div>
    )
  }

  const winRateVal = last30 && last30.totalPicks > 0
    ? `${last30.winRate}%`
    : allTime && allTime.totalPicks > 0
      ? `${allTime.winRate}%`
      : '—'

  const roiVal = allTime && allTime.totalPicks > 0
    ? `${allTime.roi >= 0 ? '+' : ''}${allTime.roi}%`
    : '—'

  const totalVal = allTime ? allTime.totalPicks.toLocaleString() : '—'
  const wlpSub   = allTime && allTime.totalPicks > 0
    ? `${allTime.wins}W · ${allTime.losses}L · ${allTime.pushes}P`
    : undefined

  const monthVal = last30 && last30.totalPicks > 0
    ? `${last30.wins}W`
    : '—'
  const monthSub = last30 && last30.totalPicks > 0
    ? `${last30.totalPicks} picks · ${last30.losses}L`
    : undefined

  return (
    <div className="space-y-2">
      <p className="text-xs text-slate-600 uppercase tracking-widest font-medium">Model performance</p>
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <Card
        icon={<Target className="w-4 h-4" />}
        label="Win Rate"
        value={winRateVal}
        sub={last30 && last30.totalPicks > 0 ? 'Last 30 days' : 'All-time'}
        color="text-green-400"
        dim={noData}
      />
      <Card
        icon={<TrendingUp className="w-4 h-4" />}
        label="ROI"
        value={roiVal}
        sub="All-time"
        color={allTime && allTime.roi < 0 ? 'text-red-400' : 'text-blue-400'}
        dim={noData}
      />
      <Card
        icon={<BarChart2 className="w-4 h-4" />}
        label="Total Graded"
        value={totalVal}
        sub={wlpSub}
        color="text-slate-300"
        dim={noData}
      />
      <Card
        icon={<Calendar className="w-4 h-4" />}
        label="This Month"
        value={monthVal}
        sub={monthSub}
        color="text-amber-400"
        dim={noData || !last30 || last30.totalPicks === 0}
      />
    </div>
    </div>
  )
}
