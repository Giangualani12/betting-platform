import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/supabase/queries'
import Link from 'next/link'
import { Zap, LayoutList } from 'lucide-react'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser()

  if (!user) redirect('/auth/login?redirectTo=/admin/picks')
  if (!user.isAdmin) redirect('/dashboard')

  return (
    <div className="min-h-screen bg-slate-950">
      <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-950/90 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 flex items-center justify-between h-14">
          <Link href="/dashboard" className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-white text-sm">
              EdgeBet <span className="text-blue-400">AI</span>
            </span>
          </Link>

          <nav className="flex items-center gap-1">
            <Link
              href="/admin/picks"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <LayoutList className="w-3.5 h-3.5" />
              Picks
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 hidden sm:block">{user.email}</span>
            <span className="rounded-full bg-red-500/15 text-red-400 text-xs font-semibold px-2 py-0.5 ring-1 ring-red-500/30">
              Admin
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>
    </div>
  )
}
