'use client'

import { useState } from 'react'
import { CreditCard } from 'lucide-react'

export function ManageSubscriptionButton() {
  const [loading, setLoading] = useState(false)

  async function handleClick() {
    setLoading(true)
    try {
      const res  = await fetch('/api/stripe/portal', { method: 'POST' })
      const data = await res.json()

      if (!res.ok) {
        alert(data.error ?? 'Could not open billing portal.')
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
      className="shrink-0 flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/60 hover:bg-slate-700 text-slate-300 text-xs font-semibold px-4 py-2 transition-colors disabled:opacity-60"
    >
      {loading ? (
        <span className="w-3.5 h-3.5 border-2 border-slate-500 border-t-slate-300 rounded-full animate-spin" />
      ) : (
        <CreditCard className="w-3.5 h-3.5" />
      )}
      {loading ? 'Opening…' : 'Manage subscription'}
    </button>
  )
}
