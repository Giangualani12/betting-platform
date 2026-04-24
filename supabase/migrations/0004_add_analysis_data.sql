alter table picks add column if not exists analysis_data jsonb default null;

comment on column picks.analysis_data is
  'Pre-computed stats analysis. Shape: PickAnalysis (see lib/supabase/types.ts). Null until computeAnalysis() is run.';
