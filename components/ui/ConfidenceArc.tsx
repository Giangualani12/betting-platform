'use client'

interface Props {
  value: number  // 0–100
  size?: number
}

export function ConfidenceArc({ value, size = 56 }: Props) {
  const r = (size / 2) - 6
  const circ = 2 * Math.PI * r
  const arc = circ * 0.75
  const fill = arc * (value / 100)
  const gap = arc - fill

  const color = value >= 80 ? '#22c55e' : value >= 65 ? '#f59e0b' : '#ef4444'

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="rotate-[135deg]">
      <circle
        cx={size / 2} cy={size / 2} r={r}
        fill="none" stroke="#1e293b" strokeWidth={5}
        strokeDasharray={`${arc} ${circ - arc}`}
        strokeLinecap="round"
      />
      <circle
        cx={size / 2} cy={size / 2} r={r}
        fill="none" stroke={color} strokeWidth={5}
        strokeDasharray={`${fill} ${gap + (circ - arc)}`}
        strokeLinecap="round"
        style={{ transition: 'stroke-dasharray 0.6s ease' }}
      />
      <text
        x={size / 2} y={size / 2 + 5}
        textAnchor="middle"
        fill={color}
        fontSize={size * 0.22}
        fontWeight="700"
        style={{ transform: `rotate(-135deg)`, transformOrigin: `${size/2}px ${size/2}px` }}
      >
        {value}%
      </text>
    </svg>
  )
}
