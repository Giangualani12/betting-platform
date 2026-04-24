// Upserts normalized fixtures into Supabase.
// Deduplication is handled by the UNIQUE constraint on fixtures.external_id.
// On conflict we update status and scores (in case a game goes live or finishes).

import { createRawAdminClient } from '@/lib/supabase/admin'
import type { NormalizedFixture, IngestResult } from './types'

export async function storeFixtures(
  fixtures: NormalizedFixture[],
  competitionSlug: string
): Promise<IngestResult> {
  if (fixtures.length === 0) {
    return { competition: competitionSlug, inserted: 0, skipped: 0, error: null }
  }

  const supabase = createRawAdminClient()

  const rows = fixtures.map(f => ({
    external_id:    f.externalId,
    competition_id: f.competitionDbId,
    home_team:      f.homeTeam,
    away_team:      f.awayTeam,
    kickoff_at:     f.kickoffAt,
    status:         f.status,
    home_score:     f.homeScore,
    away_score:     f.awayScore,
  }))

  // upsert: insert new rows, update status+scores for existing ones
  const { data, error } = await supabase
    .from('fixtures')
    .upsert(rows, {
      onConflict: 'external_id',
      ignoreDuplicates: false,   // we want to update status/scores
    })
    .select('id')

  if (error) {
    return { competition: competitionSlug, inserted: 0, skipped: 0, error: error.message }
  }

  return {
    competition: competitionSlug,
    inserted: data?.length ?? 0,
    skipped:  fixtures.length - (data?.length ?? 0),
    error:    null,
  }
}
