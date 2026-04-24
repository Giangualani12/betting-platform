import { Target, TrendingUp, BarChart2, Trophy, XCircle, Minus, Calendar, Lock, Zap } from 'lucide-react'
import Link from 'next/link'
import { getPerformanceSnapshots, getCurrentUser } from '@/lib/supabase/queries'
import { cn } from '@/lib/utils'

export const revalidate = 300

// ── helpers ────────────────────────────────────────────────────

type Snapshot = Awaited<ReturnType<typeof getPerformanceSnapshots>>[number]

function aggregate(rows: Snapshot[]) {
  const wins   = rows.reduce((s, r) => s + r.wins,   0)
  const losses = rows.reduce((s, r) => s + r.losses, 0)
  const pushes = rows.reduce((s, r) => s + r.pushes, 0)
  const total  = rows.reduce((s, r) => s + r.total_picks, 0)
  const graded = wins + losses + pushes
  const winRate = graded > 0 ? (wins / graded) * 100 : null
  const profit  = rows.reduce((s, r) => s + (r.roi ?? 0) * (r.wins + r.losses + r.pushes), 0)
  const roi     = graded > 0 ? (profit / graded) * 100 : null
  return { wins, losses, pushes, total, graded, winRate, roi }
}

function cutoffDate(daysBack: number) {
  const d = new Date()
  d.setDate(d.getDate() - daysBack)
  return d.toISOString().slice(0, 10)
}

function fmtPct(n: number | null) {
  if (n == null) return '—'
  return `${n.toFixed(1)}%`
}

function fmtRoi(n: number | null) {
  if (n == null) return '—'
  const s = n.toFixed(1)
  return n >= 0 ? `+${s}%` : `${s}%`
}

// ── sub-components ─────────────────────────────────────────────

function StatCard({
  icon, label, value, sub, color, dim = false,
}: {
  icon:  React.ReactNode
  label: string
  value: string
  sub?:  string
  color: string
  dim?:  boolean
}) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3 flex items-center gap-3">
      <div className={cn('shrink-0', dim ? 'text-slate-700' : color)}>{icon}</div>
      <div className="min-w-0">
        <div className={cn('text-xl font-bold leading-tight', dim ? 'text-slate-600' : color)}>{value}</div>
        <div className="text-xs text-slate-400 truncate">{label}</div>
        {sub && <div className="text-xs text-slate-600 truncate">{sub}</div>}
      </div>
    </div>
  )
}

function SportCard({ emoji, sport, data, period }: {
  emoji:  string
  sport:  string
  data:   ReturnType<typeof aggregate>
  period: string
}) {
  const roiColor = data.roi == null ? 'text-slate-500' : data.roi >= 0 ? 'text-blue-400' : 'text-red-400'
  const wrColor  = data.winRate == null ? 'text-slate-500' : data.winRate >= 55 ? 'text-green-400' : 'text-slate-300'

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-lg">{emoji}</span>
        <span className="text-sm font-semibold text-white">{sport}</span>
        <span className="ml-auto text-xs text-slate-600">{period}</span>
      </div>
      {data.total > 0 ? (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <div className={cn('text-lg font-bold', wrColor)}>{fmtPct(data.winRate)}</div>
            <div className="text-xs text-slate-500">Win rate</div>
          </div>
          <div>
            <div className={cn('text-lg font-bold', roiColor)}>{fmtRoi(data.roi)}</div>
            <div className="text-xs text-slate-500">ROI</div>
          </div>
          <div>
            <div className="text-base font-semibold text-slate-300">{data.total}</div>
            <div className="text-xs text-slate-500">Picks</div>
          </div>
          <div>
            <div className="text-xs font-medium mt-1">
              <span className="text-green-400">{data.wins}W</span>
              <span className="text-slate-700"> · </span>
              <span className="text-red-400">{data.losses}L</span>
              <span className="text-slate-700"> · </span>
              <span className="text-slate-500">{data.pushes}P</span>
            </div>
            <div className="text-xs text-slate-600">Record</div>
          </div>
        </div>
      ) : (
        <p className="text-xs text-slate-600">No graded picks yet.</p>
      )}
    </div>
  )
}

function CompetitionCard({ name, sport, total, wins, losses, pushes, winRate, roi }: {
  name:     string
  sport:    string | null | undefined
  total:    number
  wins:     number
  losses:   number
  pushes:   number
  winRate:  number | null
  roi:      number | null
}) {
  const roiColor = roi == null ? 'text-slate-500' : roi >= 0 ? 'text-blue-400' : 'text-red-400'
  const wrColor  = winRate == null ? 'text-slate-500' : winRate >= 55 ? 'text-green-400' : 'text-slate-300'
  const emoji    = sport === 'football' ? '⚽' : sport === 'basketball' ? '🏀' : '📊'

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-base">{emoji}</span>
        <span className="text-sm font-semibold text-white truncate capitalize">{name.replace(/-/g, ' ')}</span>
      </div>
      {total > 0 ? (
        <div className="grid grid-cols-2 gap-2">
          <div>
            <div className={cn('text-base font-bold', wrColor)}>{fmtPct(winRate)}</div>
            <div className="text-xs text-slate-500">Win rate</div>
          </div>
          <div>
            <div className={cn('text-base font-bold', roiColor)}>{fmtRoi(roi)}</div>
            <div className="text-xs text-slate-500">ROI</div>
          </div>
          <div className="col-span-2">
            <div className="text-xs text-slate-600 mt-1">
              <span className="text-green-400">{wins}W</span>
              <span className="text-slate-700"> · </span>
              <span className="text-red-400">{losses}L</span>
              <span className="text-slate-700"> · </span>
              <span className="text-slate-500">{pushes}P</span>
              <span className="text-slate-700"> · </span>
              <span>{total} picks</span>
            </div>
          </div>
        </div>
      ) : (
        <p className="text-xs text-slate-600">No graded picks yet.</p>
      )}
    </div>
  )
}

function SnapshotRow({ s }: { s: Snapshot }) {
  const wr  = s.win_rate != null ? s.win_rate * 100 : null
  const roi = s.roi      != null ? s.roi      * 100 : null
  return (
    <tr className="hover:bg-slate-800/30 transition-colors">
      <td className="px-5 py-3 text-slate-300 font-mono text-xs">{s.date}</td>
      <td className="px-5 py-3 text-slate-400 capitalize">{s.sport ?? 'All'}</td>
      <td className="px-5 py-3 text-right text-slate-300">{s.total_picks}</td>
      <td className="px-5 py-3 text-right">
        <span className="text-green-400">{s.wins}</span>
        <span className="text-slate-700"> / </span>
        <span className="text-red-400">{s.losses}</span>
        <span className="text-slate-700"> / </span>
        <span className="text-slate-400">{s.pushes}</span>
      </td>
      <td className="px-5 py-3 text-right">
        <span className={cn('font-medium', wr != null && wr >= 55 ? 'text-green-400' : 'text-slate-300')}>
          {fmtPct(wr)}
        </span>
      </td>
      <td className="px-5 py-3 text-right">
        <span className={cn(
          'font-medium',
          roi == null ? 'text-slate-500' : roi > 0 ? 'text-green-400' : roi < 0 ? 'text-red-400' : 'text-slate-300'
        )}>
          {fmtRoi(roi)}
        </span>
      </td>
    </tr>
  )
}

// ── page ───────────────────────────────────────────────────────

const FREE_HISTORY_DAYS = 14

export default async function PerformancePage() {
  const [snapshots, user] = await Promise.all([
    getPerformanceSnapshots(),
    getCurrentUser(),
  ])

  const isVip   = user?.tier === 'vip'
  const hasData = snapshots.length > 0

  const cutoff30 = cutoffDate(30)
  const cutoff14 = cutoffDate(FREE_HISTORY_DAYS)

  // ── data slices ──────────────────────────────────────────────

  const recent30 = snapshots.filter(s => s.date >= cutoff30)

  // All-time by sport (VIP)
  const football   = snapshots.filter(s => s.sport === 'football')
  const basketball = snapshots.filter(s => s.sport === 'basketball')

  // Last-30-day by sport (free users)
  const football30   = recent30.filter(s => s.sport === 'football')
  const basketball30 = recent30.filter(s => s.sport === 'basketball')

  // Competition breakdown (VIP) — rows where competition is set
  const compRows = snapshots.filter(s => s.competition != null && s.competition !== '')
  const compGroups = compRows.reduce<Record<string, Snapshot[]>>((acc, row) => {
    const key = row.competition!
    if (!acc[key]) acc[key] = []
    acc[key].push(row)
    return acc
  }, {})
  const competitionStats = Object.entries(compGroups)
    .map(([name, rows]) => ({ name, sport: rows[0]?.sport, ...aggregate(rows) }))
    .sort((a, b) => b.total - a.total)

  // ── aggregates ───────────────────────────────────────────────

  const allTimeAgg    = aggregate(snapshots)
  const recentAgg     = aggregate(recent30)
  const footballAgg   = aggregate(football)
  const nbaAgg        = aggregate(basketball)
  const footballAgg30 = aggregate(football30)
  const nbaAgg30      = aggregate(basketball30)

  // History table
  const historyRows    = isVip ? snapshots : snapshots.filter(s => s.date >= cutoff14)
  const hiddenRowCount = isVip ? 0 : Math.max(0, snapshots.length - historyRows.length)

  return (
    <div className="space-y-8">

      {/* ── Header ───────────────────────────────────────────── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <h1 className="text-2xl font-bold text-white tracking-tight">Track Record</h1>
            {isVip && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/15 text-amber-400 text-xs font-semibold px-2.5 py-0.5 ring-1 ring-amber-400/25">
                <Zap className="w-3 h-3" /> VIP
              </span>
            )}
          </div>
          <p className="text-sm text-slate-400">
            {hasData
              ? isVip
                ? `${allTimeAgg.total} picks graded · full history · all competitions`
                : `Last ${FREE_HISTORY_DAYS} days shown · upgrade for full history`
              : 'Track record will appear here once picks are graded'}
          </p>
        </div>
        {!isVip && hasData && (
          <Link
            href="/pricing"
            className="shrink-0 flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/5 hover:bg-amber-500/10 text-amber-400 text-xs font-semibold px-3 py-1.5 transition-colors"
          >
            <Zap className="w-3 h-3" />
            Go VIP
          </Link>
        )}
      </div>

      {/* ── Last 30 days — all users (primary trust signal) ──── */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-slate-500" />
          <h2 className="text-sm font-semibold text-slate-300">Last 30 Days</h2>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatCard
            icon={<Target className="w-4 h-4" />}
            label="Win Rate"
            value={fmtPct(recentAgg.winRate)}
            sub={`${recentAgg.graded} graded`}
            color="text-green-400"
            dim={recentAgg.total === 0}
          />
          <StatCard
            icon={<TrendingUp className="w-4 h-4" />}
            label="ROI"
            value={fmtRoi(recentAgg.roi)}
            sub="per pick"
            color={recentAgg.roi != null && recentAgg.roi < 0 ? 'text-red-400' : 'text-blue-400'}
            dim={recentAgg.total === 0}
          />
          <StatCard
            icon={<BarChart2 className="w-4 h-4" />}
            label="Picks"
            value={recentAgg.total > 0 ? String(recentAgg.total) : '—'}
            sub={recentAgg.total > 0 ? `${recentAgg.wins}W · ${recentAgg.losses}L · ${recentAgg.pushes}P` : undefined}
            color="text-slate-300"
            dim={recentAgg.total === 0}
          />
          <StatCard
            icon={<Trophy className="w-4 h-4" />}
            label="Wins"
            value={recentAgg.total > 0 ? String(recentAgg.wins) : '—'}
            sub={recentAgg.graded > 0 ? `of ${recentAgg.graded} graded` : undefined}
            color="text-amber-400"
            dim={recentAgg.total === 0}
          />
        </div>
      </div>

      {/* ── All-time summary — all users (secondary trust signal) */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-300">All-Time</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatCard
            icon={<Target className="w-4 h-4" />}
            label="Win Rate"
            value={fmtPct(allTimeAgg.winRate)}
            sub="All sports"
            color="text-green-400"
            dim={!hasData}
          />
          <StatCard
            icon={<TrendingUp className="w-4 h-4" />}
            label="ROI"
            value={fmtRoi(allTimeAgg.roi)}
            sub="per pick"
            color={allTimeAgg.roi != null && allTimeAgg.roi < 0 ? 'text-red-400' : 'text-blue-400'}
            dim={!hasData}
          />
          <StatCard
            icon={<BarChart2 className="w-4 h-4" />}
            label="Total Picks"
            value={hasData ? allTimeAgg.total.toLocaleString() : '—'}
            sub={hasData ? `${allTimeAgg.wins}W · ${allTimeAgg.losses}L · ${allTimeAgg.pushes}P` : undefined}
            color="text-slate-300"
            dim={!hasData}
          />
          <StatCard
            icon={<Trophy className="w-4 h-4" />}
            label="Wins"
            value={hasData ? String(allTimeAgg.wins) : '—'}
            sub={allTimeAgg.graded > 0 ? `of ${allTimeAgg.graded} graded` : undefined}
            color="text-amber-400"
            dim={!hasData}
          />
        </div>

        {allTimeAgg.graded > 0 && (
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 space-y-3">
            <div className="flex items-center gap-5 text-sm">
              <span className="flex items-center gap-1.5 text-green-400">
                <Trophy className="w-3.5 h-3.5" /> {allTimeAgg.wins} Wins
              </span>
              <span className="flex items-center gap-1.5 text-red-400">
                <XCircle className="w-3.5 h-3.5" /> {allTimeAgg.losses} Losses
              </span>
              <span className="flex items-center gap-1.5 text-slate-400">
                <Minus className="w-3.5 h-3.5" /> {allTimeAgg.pushes} Pushes
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-800 overflow-hidden flex">
              {allTimeAgg.wins > 0 && (
                <div className="h-full bg-green-500" style={{ width: `${(allTimeAgg.wins / allTimeAgg.graded) * 100}%` }} />
              )}
              {allTimeAgg.losses > 0 && (
                <div className="h-full bg-red-500" style={{ width: `${(allTimeAgg.losses / allTimeAgg.graded) * 100}%` }} />
              )}
              {allTimeAgg.pushes > 0 && (
                <div className="h-full bg-slate-500" style={{ width: `${(allTimeAgg.pushes / allTimeAgg.graded) * 100}%` }} />
              )}
            </div>
          </div>
        )}
      </div>

      {/* ── By Sport ─────────────────────────────────────────────
          Free:  last 30 days  (trust signal with time-limited context)
          VIP:   all-time      (deeper longitudinal view)             */}
      {hasData && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-slate-300">By Sport</h2>
            <span className="text-xs text-slate-600">
              · {isVip ? 'All-time' : 'Last 30 days'}
            </span>
            {!isVip && (
              <Link
                href="/pricing"
                className="ml-auto text-xs text-amber-500/60 hover:text-amber-400 transition-colors"
              >
                All-time with VIP →
              </Link>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <SportCard
              emoji="⚽"
              sport="Football"
              data={isVip ? footballAgg : footballAgg30}
              period={isVip ? 'All-time' : 'Last 30 days'}
            />
            <SportCard
              emoji="🏀"
              sport="NBA"
              data={isVip ? nbaAgg : nbaAgg30}
              period={isVip ? 'All-time' : 'Last 30 days'}
            />
          </div>
        </div>
      )}

      {/* ── By Competition ───────────────────────────────────────
          Free:  locked teaser  (makes VIP value tangible)
          VIP:   full per-competition breakdown                       */}
      {hasData && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-slate-300">By Competition</h2>
            {!isVip && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/10 text-amber-400 text-xs font-semibold px-2 py-0.5 ring-1 ring-amber-400/20">
                <Zap className="w-2.5 h-2.5" /> VIP
              </span>
            )}
          </div>

          {isVip ? (
            competitionStats.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {competitionStats.map(c => (
                  <CompetitionCard
                    key={c.name}
                    name={c.name}
                    sport={c.sport}
                    total={c.total}
                    wins={c.wins}
                    losses={c.losses}
                    pushes={c.pushes}
                    winRate={c.winRate}
                    roi={c.roi}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-slate-800 bg-slate-900/40 px-5 py-4">
                <p className="text-xs text-slate-600">
                  Per-competition breakdown will appear once competition-level snapshots are generated.
                </p>
              </div>
            )
          ) : (
            // Locked teaser for free users
            <div className="relative rounded-xl border border-slate-800 overflow-hidden">
              {/* Blurred placeholder — layout only, no claimed stats */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 p-4 select-none pointer-events-none blur-sm opacity-40">
                {[
                  { name: 'Premier League', emoji: '⚽', wr: '—', roi: '—' },
                  { name: 'La Liga',        emoji: '⚽', wr: '—', roi: '—' },
                  { name: 'NBA',            emoji: '🏀', wr: '—', roi: '—' },
                ].map(c => (
                  <div key={c.name} className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <span className="text-base">{c.emoji}</span>
                      <span className="text-sm font-semibold text-white">{c.name}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <div className="text-base font-bold text-green-400">{c.wr}</div>
                        <div className="text-xs text-slate-500">Win rate</div>
                      </div>
                      <div>
                        <div className="text-base font-bold text-blue-400">{c.roi}</div>
                        <div className="text-xs text-slate-500">ROI</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Lock overlay */}
              <div className="absolute inset-0 bg-slate-950/75 flex flex-col items-center justify-center gap-3 px-4 py-8 backdrop-blur-[1px]">
                <div className="w-10 h-10 rounded-xl bg-amber-400/10 flex items-center justify-center border border-amber-400/20">
                  <Lock className="w-4 h-4 text-amber-400" />
                </div>
                <div className="text-center">
                  <p className="text-sm font-semibold text-white">Per-competition breakdown</p>
                  <p className="text-xs text-slate-500 mt-1 max-w-xs">
                    VIP members see win rate &amp; ROI broken down by each league and tournament.
                  </p>
                </div>
                <Link
                  href="/pricing"
                  className="flex items-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-900 text-xs font-bold px-4 py-2 transition-colors"
                >
                  <Zap className="w-3 h-3" />
                  Upgrade to VIP
                </Link>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Daily History ─────────────────────────────────────────
          Free:  last 14 days + lock gate
          VIP:   full history                                         */}
      {hasData ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-300">
              Daily History
              {!isVip && (
                <span className="ml-2 text-xs font-normal text-slate-600">
                  · last {FREE_HISTORY_DAYS} days
                </span>
              )}
            </h2>
            {isVip && (
              <span className="text-xs text-slate-600">{snapshots.length} days total</span>
            )}
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/60 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-xs text-slate-500 uppercase tracking-wide">
                    <th className="px-5 py-3 text-left">Date</th>
                    <th className="px-5 py-3 text-left">Sport</th>
                    <th className="px-5 py-3 text-right">Picks</th>
                    <th className="px-5 py-3 text-right">W / L / P</th>
                    <th className="px-5 py-3 text-right">Win Rate</th>
                    <th className="px-5 py-3 text-right">ROI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {historyRows.map(s => <SnapshotRow key={s.id} s={s} />)}
                </tbody>
              </table>
            </div>

            {/* Free tier gate */}
            {!isVip && hiddenRowCount > 0 && (
              <div className="border-t border-slate-800 px-5 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-slate-900/80">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-amber-400/10 flex items-center justify-center shrink-0">
                    <Lock className="w-4 h-4 text-amber-400" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">
                      {hiddenRowCount} more day{hiddenRowCount !== 1 ? 's' : ''} of history
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      VIP members see the full daily breakdown going back to day one.
                    </p>
                  </div>
                </div>
                <Link
                  href="/pricing"
                  className="shrink-0 flex items-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-900 text-sm font-bold px-4 py-2 transition-colors"
                >
                  <Zap className="w-3.5 h-3.5" />
                  Upgrade to VIP
                </Link>
              </div>
            )}

            {/* Free tier — all history fits in the window */}
            {!isVip && hiddenRowCount === 0 && snapshots.length > 0 && (
              <div className="border-t border-slate-800 px-5 py-3 flex items-center justify-between gap-4 bg-slate-900/40">
                <p className="text-xs text-slate-600">Showing all available history</p>
              </div>
            )}
          </div>
        </div>
      ) : (
        <EmptyState />
      )}
    </div>
  )
}

function EmptyState() {
  return (
    <div className="rounded-xl border border-dashed border-slate-700 bg-slate-900/30 px-6 py-14 flex flex-col items-center text-center gap-4">
      <div className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center">
        <BarChart2 className="w-6 h-6 text-slate-500" />
      </div>
      <div>
        <p className="text-white font-semibold">No track record data yet</p>
        <p className="mt-1 text-sm text-slate-500 max-w-sm">
          Once picks are graded and snapshots are generated, your win rate, ROI, and daily history will appear here.
        </p>
      </div>
    </div>
  )
}
