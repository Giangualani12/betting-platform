import { Topbar } from '@/components/layout/Topbar'
import { getCurrentUser } from '@/lib/supabase/queries'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser()

  return (
    <div className="min-h-screen bg-slate-950">
      <Topbar userTier={user?.tier ?? 'free'} userEmail={user?.email} />
      <main className="mx-auto max-w-7xl px-4 py-6">
        {children}
      </main>
    </div>
  )
}
