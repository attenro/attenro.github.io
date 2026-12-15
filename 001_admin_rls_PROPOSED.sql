-- PROPOSED, NOT APPLIED. Review against your real schema first; back up before running.
-- Goal: only the admin account can read all of user_directory; users can read/write only their own row.
alter table public.user_directory add column if not exists created_at timestamptz not null default now();
alter table public.user_directory enable row level security;
create policy "own row read"  on public.user_directory for select to authenticated using (user_id = auth.uid());
create policy "own row write" on public.user_directory for insert to authenticated with check (user_id = auth.uid());
create policy "own row upd"   on public.user_directory for update to authenticated using (user_id = auth.uid());
create policy "admin read all" on public.user_directory for select to authenticated using ((auth.jwt()->>'email') = 'singhdaksh2212@gmail.com');
-- Rollback: drop policy "own row read","own row write","own row upd","admin read all" on public.user_directory;
