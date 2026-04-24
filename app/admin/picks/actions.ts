'use server'

import { revalidatePath } from 'next/cache'
import { updatePickField, computeAndStoreAnalysis } from '@/lib/supabase/queries'

export async function updateStatus(pickId: number, status: string) {
  const { error } = await updatePickField(pickId, 'status', status)
  if (!error) {
    revalidatePath('/admin/picks')
    if (status === 'approved') {
      try {
        await computeAndStoreAnalysis(pickId)
      } catch (err) {
        // Non-fatal — approval succeeded, analysis will be null until re-triggered
        console.error('[analysis] compute failed for pick', pickId, err)
      }
    }
  }
  return { error }
}

export async function updateTier(pickId: number, tier: string) {
  const { error } = await updatePickField(pickId, 'tier_required', tier)
  if (!error) {
    revalidatePath('/admin/picks')
    revalidatePath('/dashboard')
  }
  return { error }
}
