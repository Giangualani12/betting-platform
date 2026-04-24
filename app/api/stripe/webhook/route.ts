import { NextResponse } from 'next/server'
import { getStripe } from '@/lib/stripe'
import { createRawAdminClient } from '@/lib/supabase/admin'
import type Stripe from 'stripe'

export const dynamic = 'force-dynamic'

async function upsertSubscription(
  supabaseUserId: string,
  customerId: string,
  sub: Stripe.Subscription,
) {
  const supabase = createRawAdminClient()
  const isActive = sub.status === 'active' || sub.status === 'trialing'

  await supabase
    .from('profiles')
    .update({
      tier:                    isActive ? 'vip' : 'free',
      stripe_customer_id:      customerId,
      stripe_subscription_id:  sub.id,
      subscription_status:     sub.status,
    })
    .eq('id', supabaseUserId)
}

export async function POST(req: Request) {
  const body      = await req.text()
  const signature = req.headers.get('stripe-signature')

  if (!signature) {
    return NextResponse.json({ error: 'Missing signature' }, { status: 400 })
  }

  let event: Stripe.Event
  try {
    event = getStripe().webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!,
    )
  } catch {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session
        if (session.mode !== 'subscription') break
        const userId = session.metadata?.supabase_user_id
        if (!userId || !session.subscription || !session.customer) break

        const sub = await getStripe().subscriptions.retrieve(session.subscription as string)
        await upsertSubscription(userId, session.customer as string, sub)
        break
      }

      case 'customer.subscription.updated':
      case 'customer.subscription.deleted': {
        const sub = event.data.object as Stripe.Subscription
        const userId = sub.metadata?.supabase_user_id
        if (!userId) break
        await upsertSubscription(userId, sub.customer as string, sub)
        break
      }
    }
  } catch (err) {
    console.error('[stripe webhook] handler error:', err)
    return NextResponse.json({ error: 'Handler failed' }, { status: 500 })
  }

  return NextResponse.json({ received: true })
}
