import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/supabase/queries'
import { Topbar } from '@/components/layout/Topbar'

export default async function SettingsLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser()
  if (!user) redirect('/auth/login?redirectTo=/settings')

  return (
    <div className="min-h-screen bg-slate-950">
      <Topbar userTier={user.tier} userEmail={user.email} />
      <main className="mx-auto max-w-7xl px-4 py-6">
        {children}
      </main>
    </div>
  )
}
