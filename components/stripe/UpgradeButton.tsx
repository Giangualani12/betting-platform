'use client'

import { useState } from 'react'
import { Zap } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Props {
  annual?: boolean
  className?: string
  children?: React.ReactNode
}

export function UpgradeButton({ annual = false, className, children }: Props) {
  const [loading, setLoading] = useState(false)

  async function handleClick() {
    setLoading(true)
    try {
      const res  = await fetch('/api/stripe/checkout', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ annual }),
      })
      const data = await res.json()

      if (!res.ok) {
        alert(data.error ?? 'Something went wrong. Please try again.')
        return
      }

      if (data.url) window.location.href = data.url
    } catch {
      alert('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <button
      onClick={handleClick}
      disabled={loading}
      className={cn(
        'flex items-center justify-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 active:bg-amber-500 text-slate-900 text-sm font-bold py-3 transition-colors disabled:opacity-70 disabled:cursor-not-allowed',
        className,
      )}
    >
      {loading ? (
        <span className="w-4 h-4 border-2 border-slate-900/30 border-t-slate-900 rounded-full animate-spin" />
      ) : (
        <Zap className="w-4 h-4" />
      )}
      {loading ? 'Redirecting…' : (children ?? 'Upgrade to VIP')}
    </button>
  )
}
