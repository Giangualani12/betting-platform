import { cn } from '@/lib/utils'

interface Props {
  children: React.ReactNode
  variant?: 'default' | 'green' | 'amber' | 'red' | 'blue' | 'gold'
  className?: string
}

const variants = {
  default: 'bg-slate-700 text-slate-300',
  green:   'bg-green-500/15 text-green-400 ring-1 ring-green-500/30',
  amber:   'bg-amber-500/15 text-amber-400 ring-1 ring-amber-500/30',
  red:     'bg-red-500/15 text-red-400 ring-1 ring-red-500/30',
  blue:    'bg-blue-500/15 text-blue-400 ring-1 ring-blue-500/30',
  gold:    'bg-amber-400/15 text-amber-300 ring-1 ring-amber-400/40',
}

export function Badge({ children, variant = 'default', className }: Props) {
  return (
    <span className={cn(
      'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold',
      variants[variant], className
    )}>
      {children}
    </span>
  )
}
