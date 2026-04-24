import Stripe from 'stripe'

let _stripe: Stripe | null = null

// Lazy singleton — never initializes at module load time.
// Called only inside request handlers so STRIPE_SECRET_KEY is available at runtime.
export function getStripe(): Stripe {
  if (_stripe) return _stripe
  const key = process.env.STRIPE_SECRET_KEY
  if (!key) throw new Error('STRIPE_SECRET_KEY is not configured')
  _stripe = new Stripe(key, { apiVersion: '2026-03-25.dahlia' })
  return _stripe
}
