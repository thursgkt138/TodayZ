begin;

alter table public.analyst_applications
  add column if not exists expertise text,
  add column if not exists photo_url text,
  add column if not exists profile_consent boolean not null default false,
  add column if not exists approval_status text not null default 'pending'
    check (approval_status in ('pending', 'approved', 'rejected'));

alter table public.analyst_applications enable row level security;
revoke all on public.analyst_applications from anon, authenticated;

commit;
