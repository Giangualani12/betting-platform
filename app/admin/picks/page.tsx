import { getAdminPicks } from '@/lib/supabase/queries'
import { PicksTable } from '@/components/admin/PicksTable'
import { LayoutList } from 'lucide-react'

export const revalidate = 0

export default async function AdminPicksPage() {
  const picks = await getAdminPicks()

  const pending  = picks.filter(p => p.status === 'pending').length
  const approved = picks.filter(p => p.status === 'approved').length
  const rejected = picks.filter(p => p.status === 'rejected').length

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <LayoutList className="w-5 h-5 text-blue-400" />
            Picks Management
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Review, approve, and configure picks before they go live.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs shrink-0">
          <span className="px-2 py-1 rounded-lg bg-amber-500/15 text-amber-400 font-semibold">
            {pending} pending
          </span>
          <span className="px-2 py-1 rounded-lg bg-green-500/15 text-green-400 font-semibold">
            {approved} approved
          </span>
          <span className="px-2 py-1 rounded-lg bg-red-500/15 text-red-400 font-semibold">
            {rejected} rejected
          </span>
        </div>
      </div>

      {picks.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/40 py-16 text-center">
          <p className="text-slate-500 text-sm">No picks in the database yet.</p>
        </div>
      ) : (
        <PicksTable picks={picks} />
      )}

      <p className="text-xs text-slate-700 text-center">
        Changes take effect immediately.
      </p>
    </div>
  )
}
