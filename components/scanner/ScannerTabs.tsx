'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'
import { ScannerTable } from './ScannerTable'
import type { PickWithRelations } from '@/lib/supabase/picks-types'

type Sport = 'football' | 'basketball'

interface TabDef {
  id:     Sport
  emoji:  string
  label:  string
  picks:  PickWithRelations[]
}

interface Props {
  footballPicks: PickWithRelations[]
  nbaPicks:      PickWithRelations[]
  userTier:      'free' | 'vip'
}

export function ScannerTabs({ footballPicks, nbaPicks, userTier }: Props) {
  const [active, setActive] = useState<Sport>('football')

  const tabs: TabDef[] = [
    { id: 'football',    emoji: '⚽', label: 'Football', picks: footballPicks },
    { id: 'basketball',  emoji: '🏀', label: 'NBA',      picks: nbaPicks      },
  ]

  const current = tabs.find(t => t.id === active)!

  return (
    <div className="space-y-4">

      {/* Tab bar */}
      <div className="flex items-center gap-1">
        {tabs.map(tab => {
          const isActive = active === tab.id
          return (
            <button
              key={tab.id}
              onClick={() => setActive(tab.id)}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors',
                isActive
                  ? 'bg-blue-600/20 text-blue-400'
                  : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800/60',
              )}
            >
              <span>{tab.emoji}</span>
              {tab.label}
              <span className={cn(
                'text-[10px] rounded px-1.5 py-0.5 tabular-nums',
                isActive
                  ? 'bg-blue-500/20 text-blue-400'
                  : tab.picks.length > 0
                    ? 'bg-slate-800 text-slate-500'
                    : 'text-slate-700',
              )}>
                {tab.picks.length}
              </span>
            </button>
          )
        })}
      </div>

      {/* Table for the active sport */}
      <ScannerTable
        picks={current.picks}
        userTier={userTier}
        sport={active}
      />

    </div>
  )
}
