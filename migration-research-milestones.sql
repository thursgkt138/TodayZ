begin;

-- Apply after migration-research-queue.sql.
alter table public.research_requests
  add column if not exists milestone_excluded boolean not null default false;

commit;
