import Link from 'next/link'
import { Check, X, Zap, Brain, TrendingUp, Bell, ShieldCheck, BarChart2, Lock } from 'lucide-react'
import { UpgradeButton } from '@/components/stripe/UpgradeButton'

const FREE_FEATURES = [
  { label: '5 free picks per day',          included: true },
  { label: 'Confidence score per pick',      included: true },
  { label: 'Competition & kickoff info',     included: true },
  { label: 'Basic market labels',            included: true },
  { label: 'Full AI reasoning',              included: false },
  { label: 'Stake recommendations',         included: false },
  { label: 'All picks unlocked',             included: false },
  { label: 'Edge score & model probability', included: false },
  { label: 'Push alerts before lines move',  included: false },
  { label: 'Track Record access (full)',      included: false },
]

const VIP_FEATURES = [
  { icon: Zap,         label: 'All picks — every sport, every day' },
  { icon: Brain,       label: 'Full AI reasoning on every pick' },
  { icon: TrendingUp,  label: 'Kelly-sized stake recommendations' },
  { icon: ShieldCheck, label: 'Edge score + model probability' },
  { icon: Bell,        label: 'Push alerts before lines move' },
  { icon: BarChart2,   label: 'Full track record & ROI' },
  { icon: Lock,        label: 'Priority access to new sports & markets' },
]

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-slate-950">
      {/* Nav */}
      <header className="border-b border-slate-800/60 bg-slate-950/80 backdrop-blur-md sticky top-0 z-40">
        <div className="mx-auto max-w-5xl px-4 h-14 flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-white text-sm tracking-tight">
              EdgeBet <span className="text-blue-400">AI</span>
            </span>
          </Link>
          <Link href="/dashboard" className="text-sm text-slate-400 hover:text-white transition-colors">
            ← Back to picks
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-4 py-16 sm:py-24">

        {/* Hero */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-4 py-1.5 text-xs font-semibold text-amber-400 mb-6">
            <Zap className="w-3.5 h-3.5" />
            Simple, transparent pricing
          </div>
          <h1 className="text-3xl sm:text-5xl font-bold text-white tracking-tight mb-4">
            Bet smarter.<br className="hidden sm:block" />
            <span className="text-blue-400"> Not harder.</span>
          </h1>
          <p className="text-slate-400 text-base sm:text-lg max-w-xl mx-auto">
            Start free. Upgrade when you're ready to unlock the full AI intelligence layer.
          </p>
        </div>

        {/* Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto mb-16">

          {/* Free */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 flex flex-col">
            <div className="mb-6">
              <div className="text-sm font-semibold text-slate-400 uppercase tracking-widest mb-2">Free</div>
              <div className="flex items-end gap-1 mb-1">
                <span className="text-4xl font-bold text-white">$0</span>
                <span className="text-slate-400 mb-1">/month</span>
              </div>
              <p className="text-sm text-slate-500">No credit card required. Always free.</p>
            </div>

            <ul className="space-y-2.5 flex-1 mb-8">
              {FREE_FEATURES.map(f => (
                <li key={f.label} className="flex items-start gap-2.5 text-sm">
                  {f.included
                    ? <Check className="w-4 h-4 text-green-400 shrink-0 mt-0.5" />
                    : <X className="w-4 h-4 text-slate-700 shrink-0 mt-0.5" />}
                  <span className={f.included ? 'text-slate-300' : 'text-slate-600'}>
                    {f.label}
                  </span>
                </li>
              ))}
            </ul>

            <Link
              href="/auth/signup"
              className="block text-center rounded-xl border border-slate-700 text-slate-300 hover:text-white hover:border-slate-600 text-sm font-semibold py-2.5 transition-colors"
            >
              Get started free
            </Link>
          </div>

          {/* VIP */}
          <div className="relative rounded-2xl overflow-hidden flex flex-col">
            {/* glow border */}
            <div className="absolute inset-0 rounded-2xl border border-amber-500/40 pointer-events-none z-10" />
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-amber-400/80 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-br from-amber-500/8 via-slate-900 to-slate-900" />

            <div className="relative z-0 p-6 flex flex-col flex-1">
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-2">
                  <div className="text-sm font-semibold text-amber-400 uppercase tracking-widest">VIP</div>
                  <span className="rounded-full bg-amber-400/15 text-amber-400 text-xs font-bold px-2 py-0.5 ring-1 ring-amber-400/30">
                    RECOMMENDED
                  </span>
                </div>
                <div className="flex items-end gap-1 mb-1">
                  <span className="text-4xl font-bold text-white">$29</span>
                  <span className="text-slate-400 mb-1">/month</span>
                </div>
                <p className="text-sm text-slate-500">Or $19/mo billed annually. Cancel anytime.</p>
              </div>

              <ul className="space-y-3 flex-1 mb-8">
                {VIP_FEATURES.map(({ icon: Icon, label }) => (
                  <li key={label} className="flex items-start gap-2.5 text-sm">
                    <div className="w-5 h-5 rounded-md bg-amber-400/15 flex items-center justify-center shrink-0 mt-0.5">
                      <Icon className="w-3 h-3 text-amber-400" />
                    </div>
                    <span className="text-slate-200">{label}</span>
                  </li>
                ))}
              </ul>

              <UpgradeButton>Upgrade to VIP — $29/mo</UpgradeButton>
            </div>
          </div>
        </div>

        {/* Feature comparison table */}
        <div className="max-w-3xl mx-auto mb-16">
          <h2 className="text-lg font-bold text-white text-center mb-6">Full comparison</h2>
          <div className="rounded-2xl border border-slate-800 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900">
                  <th className="px-5 py-3 text-left text-slate-400 font-medium">Feature</th>
                  <th className="px-4 py-3 text-center text-slate-400 font-medium">Free</th>
                  <th className="px-4 py-3 text-center text-amber-400 font-semibold">VIP</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { feature: 'Daily picks',              free: '5 picks',    vip: 'All picks' },
                  { feature: 'Sports covered',           free: 'Limited',    vip: 'Football + NBA' },
                  { feature: 'Confidence score',         free: true,         vip: true },
                  { feature: 'AI reasoning',             free: false,        vip: true },
                  { feature: 'Stake recommendations',   free: false,        vip: true },
                  { feature: 'Edge score',               free: false,        vip: true },
                  { feature: 'Model probability',        free: false,        vip: true },
                  { feature: 'Push alerts',              free: false,        vip: true },
                  { feature: 'Full track record',        free: false,        vip: true },
                ].map((row, i) => (
                  <tr key={row.feature} className={`border-t border-slate-800/60 ${i % 2 === 0 ? 'bg-slate-900/20' : ''}`}>
                    <td className="px-5 py-3 text-slate-300">{row.feature}</td>
                    <td className="px-4 py-3 text-center">
                      {typeof row.free === 'boolean'
                        ? row.free
                          ? <Check className="w-4 h-4 text-green-400 mx-auto" />
                          : <X className="w-4 h-4 text-slate-700 mx-auto" />
                        : <span className="text-slate-400 text-xs">{row.free}</span>}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {typeof row.vip === 'boolean'
                        ? row.vip
                          ? <Check className="w-4 h-4 text-amber-400 mx-auto" />
                          : <X className="w-4 h-4 text-slate-700 mx-auto" />
                        : <span className="text-amber-400 text-xs font-medium">{row.vip}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* FAQ */}
        <div className="max-w-xl mx-auto space-y-4">
          {[
            { q: 'Can I cancel anytime?', a: 'Yes. Cancel from your account settings. Access continues until the end of your billing period.' },
            { q: 'Is the free tier really free?', a: 'Yes, permanently. No card, no trial — just sign up and get 5 picks a day.' },
            { q: 'How accurate are the picks?', a: 'The model targets positive expected value, not guaranteed wins. All picks show confidence scores and edge percentages.' },
            { q: 'When do I get access after upgrading?', a: 'Immediately — your account is upgraded as soon as your payment is confirmed. No waiting.' },
          ].map(({ q, a }) => (
            <div key={q} className="rounded-xl border border-slate-800 bg-slate-900/40 p-4">
              <p className="text-sm font-semibold text-white mb-1">{q}</p>
              <p className="text-sm text-slate-400 leading-relaxed">{a}</p>
            </div>
          ))}
        </div>

      </div>
    </div>
  )
}
