begin;
alter table public.research_requests add column if not exists tracking_hash text unique, add column if not exists reference text unique, add column if not exists private_notes text, add column if not exists decision_message text, add column if not exists completion_date date, add column if not exists notification_state text, add column if not exists report_path text;
alter table public.research_requests enable row level security;
revoke all on public.research_requests from anon, authenticated;
grant all on public.research_requests to service_role;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values ('research-reports','research-reports',false,2000000,array['application/pdf']) on conflict(id) do nothing;
commit;
