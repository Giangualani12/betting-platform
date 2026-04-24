import type { Pick as DBPick, Fixture, Competition } from './types'

// Shape returned by the dashboard query (picks + joined relations)
export type PickWithRelations = Omit<DBPick, 'fixture_id'> & {
  fixture: Omit<Fixture, 'competition_id' | 'raw_data' | 'created_at'> & {
    competition: {
      id: Competition['id']
      slug: Competition['slug']
      name: Competition['name']
      sport: Competition['sport']
      country: Competition['country']
    }
  }
}
