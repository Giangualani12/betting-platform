import { redirect } from 'next/navigation'
import { Settings, User, CreditCard, Zap, Shield } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { SignOutButton } from '@/components/settings/SignOutButton'
import { ManageSubscriptionButton } from '@/components/stripe/ManageSubscriptionButton'
import Link from 'next/link'

export const revalidate = 0

async function getSettingsData() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: profile } = await supabase
    .from('profiles')
    .select('tier, is_admin, subscription_status, created_at')
    .eq('id', user.id)
    .single<{
      tier: 'free' | 'vip'
      is_admin: boolean
      subscription_status: string
      created_at: string
    }>()

  return {
    id:                 user.id,
    email:              user.email ?? '',
    memberSince:        profile?.created_at ?? user.created_at,
    tier:               profile?.tier ?? 'free' as 'free' | 'vip',
    isAdmin:            profile?.is_admin ?? false,
    subscriptionStatus: profile?.subscription_status ?? 'inactive',
  }
}

function Section({ title, icon, children }: {
  title: string
  icon: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 overflow-hidden">
      <div className="flex items-center gap-2.5 px-5 py-4 border-b border-slate-800">
        <span className="text-slate-400">{icon}</span>
        <h2 className="text-sm font-semibold text-white">{title}</h2>
      </div>
      <div className="px-5 py-4">{children}</div>
    </div>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-slate-800/60 last:border-0">
      <span className="text-sm text-slate-400">{label}</span>
      <span className="text-sm text-white">{children}</span>
    </div>
  )
}

export default async function SettingsPage() {
  const data = await getSettingsData()
  if (!data) redirect('/auth/login?redirectTo=/settings')

  const memberSince = new Date(data.memberSince).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'long', year: 'numeric',
  })

  const shortId = data.id.slice(-8).toUpperCase()

  return (
    <div className="max-w-2xl space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
          <Settings className="w-5 h-5 text-slate-400" />
          Settings
        </h1>
        <p className="mt-1 text-sm text-slate-400">Manage your account and preferences.</p>
      </div>

      {/* Account */}
      <Section title="Account" icon={<User className="w-4 h-4" />}>
        <Row label="Email">{data.email}</Row>
        <Row label="Account ID">
          <span className="font-mono text-xs text-slate-400">…{shortId}</span>
        </Row>
        <Row label="Member since">{memberSince}</Row>
        <Row label="Plan">
          {data.tier === 'vip' ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/15 text-amber-400 text-xs font-semibold px-2.5 py-1 ring-1 ring-amber-400/30">
              <Zap className="w-3 h-3" /> VIP
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full bg-slate-700/60 text-slate-300 text-xs font-semibold px-2.5 py-1 ring-1 ring-slate-600/40">
              Free
            </span>
          )}
        </Row>
        {data.isAdmin && (
          <Row label="Role">
            <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 text-red-400 text-xs font-semibold px-2.5 py-1 ring-1 ring-red-500/30">
              <Shield className="w-3 h-3" /> Admin
            </span>
          </Row>
        )}
      </Section>

      {/* Billing */}
      <Section title="Billing &amp; Subscription" icon={<CreditCard className="w-4 h-4" />}>
        {data.tier === 'vip' ? (
          <div className="space-y-3">
            <Row label="Status">
              <span className="text-green-400 text-xs font-semibold capitalize">
                {data.subscriptionStatus}
              </span>
            </Row>
            <div className="flex items-center justify-between pt-1">
              <p className="text-xs text-slate-500">
                Cancel, update payment method, or view invoices.
              </p>
              <ManageSubscriptionButton />
            </div>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm text-slate-300 font-medium">You're on the Free plan</p>
              <p className="text-xs text-slate-500 mt-0.5">
                Upgrade to VIP for access to all picks and premium features.
              </p>
            </div>
            <Link
              href="/pricing"
              className="shrink-0 flex items-center gap-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-900 text-xs font-bold px-4 py-2 transition-colors"
            >
              <Zap className="w-3.5 h-3.5" />
              Upgrade to VIP
            </Link>
          </div>
        )}
      </Section>

      {/* Sign out */}
      <Section title="Session" icon={<Settings className="w-4 h-4" />}>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-slate-300">Sign out of your account</p>
            <p className="text-xs text-slate-500 mt-0.5">You'll be redirected to the login page.</p>
          </div>
          <SignOutButton />
        </div>
      </Section>
    </div>
  )
}
