-- ============================================================
-- FIX: Picks deduplication and data integrity
-- ============================================================

-- ── Step 1: normalize prediction values ──────────────────────
-- The seed (0002) used 'over_2.5' / 'under_2.5' as prediction values.
-- The engine always emits plain 'over' / 'under'.
-- Normalize everything to the engine's canonical form so the dedup key
-- (fixture_id, market, prediction) is consistent across all sources.

update picks
set prediction = 'over'
where market = 'over_under_2.5' and prediction = 'over_2.5';

update picks
set prediction = 'under'
where market = 'over_under_2.5' and prediction = 'under_2.5';

-- ── Step 2: remove duplicate picks ───────────────────────────
-- Keep exactly one pick per (fixture_id, market, prediction).
-- Selection priority: approved > pending > rejected, then highest confidence,
-- then lowest id (earliest) as final tiebreak.

delete from picks
where id not in (
  select distinct on (fixture_id, market, prediction) id
  from picks
  order by
    fixture_id,
    market,
    prediction,
    case status
      when 'approved' then 0
      when 'pending'  then 1
      else                 2
    end,
    confidence desc,
    id asc
);

-- ── Step 3: add partial unique index ─────────────────────────
-- Prevents future duplicate pending/approved picks at the DB level.
-- Partial (WHERE status IN ...) so a rejected pick does not block
-- the engine from regenerating a fresh pick for the same slot.

create unique index if not exists picks_unique_active
  on picks (fixture_id, market, prediction)
  where status in ('pending', 'approved');
