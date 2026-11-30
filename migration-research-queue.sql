begin;

alter table public.research_requests
  add column queue_number bigint unique check (queue_number > 0);

create table public.research_request_queue (
  singleton boolean primary key default true check (singleton),
  last_number bigint not null default 0 check (last_number >= 0)
);

insert into public.research_request_queue default values;
alter table public.research_request_queue enable row level security;
revoke all on public.research_request_queue from public, anon, authenticated;
grant select, update on public.research_request_queue to service_role;

create function public.assign_research_queue_number()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- The counter update locks this row until the request insert commits.
  update public.research_request_queue
    set last_number = last_number + 1
    where singleton
    returning last_number into strict new.queue_number;
  return new;
end;
$$;

revoke all on function public.assign_research_queue_number() from public, anon, authenticated;
grant execute on function public.assign_research_queue_number() to service_role;

create trigger assign_research_queue_number
before insert on public.research_requests
for each row execute function public.assign_research_queue_number();

commit;
