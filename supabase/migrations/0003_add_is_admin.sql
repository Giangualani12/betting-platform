-- ============================================================
-- Add is_admin to profiles
-- Run in Supabase SQL Editor after 0001_initial_schema.sql
-- ============================================================

alter table profiles
  add column if not exists is_admin boolean not null default false;

-- Mark your user as admin (replace with your real user ID):
-- UPDATE profiles SET is_admin = true WHERE email = 'your@email.com';
