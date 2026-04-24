'use client'

import Image from 'next/image'
import { useState } from 'react'
import { getTeamLogo } from '@/lib/team-logos'

interface Props {
  teamName: string
  size?: number
}

// Deterministic colour from team name for fallback initials
function teamColor(name: string): string {
  const colors = [
    'bg-blue-600', 'bg-red-600', 'bg-green-600', 'bg-purple-600',
    'bg-amber-600', 'bg-cyan-600', 'bg-rose-600', 'bg-indigo-600',
  ]
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash)
  return colors[Math.abs(hash) % colors.length]
}

export function TeamCrest({ teamName, size = 24 }: Props) {
  const [errored, setErrored] = useState(false)
  const logoUrl = getTeamLogo(teamName)

  if (!logoUrl || errored) {
    // Initials fallback
    const initials = teamName
      .split(' ')
      .map(w => w[0])
      .slice(0, 2)
      .join('')
      .toUpperCase()

    return (
      <div
        className={`${teamColor(teamName)} rounded-full flex items-center justify-center shrink-0 text-white font-bold`}
        style={{ width: size, height: size, fontSize: size * 0.35 }}
      >
        {initials}
      </div>
    )
  }

  return (
    <div className="shrink-0" style={{ width: size, height: size }}>
      <Image
        src={logoUrl}
        alt={teamName}
        width={size}
        height={size}
        className="object-contain"
        onError={() => setErrored(true)}
        unoptimized  // external CDN images — skip Next.js optimisation
      />
    </div>
  )
}
