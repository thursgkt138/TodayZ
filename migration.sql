-- Run after existing V2 tables have been created.
begin;
alter table public.analyst_applications add column if not exists status text default 'pending', add column if not exists professional_bio text, add column if not exists photo_path text, add column if not exists publish_consent boolean not null default false;
alter table public.research_requests add column if not exists status text default 'new';
create table if not exists public.todayz_topics(id uuid primary key default gen_random_uuid(),title text not null,sector text,description text,status text default 'open');
alter table public.todayz_topics enable row level security;
alter table public.analyst_applications enable row level security;
alter table public.research_requests enable row level security;
revoke all on public.analyst_applications,public.research_requests,public.todayz_topics from anon,authenticated;
grant all on public.analyst_applications,public.research_requests,public.todayz_topics to service_role;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values ('analyst-photos','analyst-photos',false,1000000,array['image/jpeg','image/png','image/webp']) on conflict(id) do nothing;
commit;
