'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { BarChart2, Home, Menu, ScanLine, Settings, X, Zap, LogOut } from 'lucide-react'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'

const NAV = [
  { href: '/dashboard',             label: "Today's Picks", icon: Home,      exact: true  },
  { href: '/scanner',               label: 'Scanner',       icon: ScanLine,  exact: true  },
  { href: '/dashboard/performance', label: 'Track Record',  icon: BarChart2, exact: false },
  { href: '/settings',              label: 'Settings',      icon: Settings,  exact: true  },
]

interface Props {
  userTier?: 'free' | 'vip'
  userEmail?: string
}

export function Topbar({ userTier = 'free', userEmail }: Props) {
  const pathname   = usePathname()
  const router     = useRouter()
  const [mobileOpen, setMobileOpen] = useState(false)

  async function handleLogout() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/auth/login')
    router.refresh()
  }

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-950/90 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 flex items-center justify-between h-14">
          <Link href="/dashboard" className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-white text-sm tracking-tight">
              EdgeBet <span className="text-blue-400">AI</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {NAV.map(item => {
              const active = item.exact ? pathname === item.href : pathname.startsWith(item.href)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm transition-colors',
                    active
                      ? 'bg-blue-600/20 text-blue-400'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  )}
                >
                  <item.icon className="w-3.5 h-3.5" />
                  {item.label}
                </Link>
              )
            })}
          </nav>

          <div className="flex items-center gap-2">
            {userTier === 'free' && (
              <Link
                href="/pricing"
                className="hidden sm:flex items-center gap-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-900 text-xs font-bold px-3 py-1.5 transition-colors"
              >
                <Zap className="w-3 h-3" />
                Go VIP
              </Link>
            )}
            {userTier === 'vip' && (
              <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-amber-400/15 text-amber-400 text-xs font-semibold px-2.5 py-1 ring-1 ring-amber-400/30">
                ⚡ VIP
              </span>
            )}
            {userEmail && (
              <span className="hidden md:block text-xs text-slate-500 max-w-[140px] truncate">
                {userEmail}
              </span>
            )}
            <button
              onClick={handleLogout}
              title="Sign out"
              className="hidden md:flex items-center rounded-lg p-1.5 text-slate-500 hover:text-red-400 hover:bg-slate-800 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
            <button
              className="md:hidden rounded-lg p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              onClick={() => setMobileOpen(v => !v)}
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-30 bg-slate-950/95 backdrop-blur-md pt-14">
          <nav className="flex flex-col gap-1 p-4">
            {NAV.map(item => {
              const active = item.exact ? pathname === item.href : pathname.startsWith(item.href)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    'flex items-center gap-3 px-4 py-3 rounded-xl text-sm transition-colors',
                    active ? 'bg-blue-600/20 text-blue-400' : 'text-slate-300 hover:bg-slate-800'
                  )}
                >
                  <item.icon className="w-4 h-4" />
                  {item.label}
                </Link>
              )
            })}
            <Link
              href="/pricing"
              onClick={() => setMobileOpen(false)}
              className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-amber-400 text-slate-900 text-sm font-bold px-4 py-3"
            >
              <Zap className="w-4 h-4" />
              Upgrade to VIP
            </Link>
            <button
              onClick={handleLogout}
              className="mt-2 flex items-center justify-center gap-2 rounded-xl border border-slate-800 text-slate-400 text-sm px-4 py-3 hover:text-red-400 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Sign out
            </button>
          </nav>
        </div>
      )}
    </>
  )
}
