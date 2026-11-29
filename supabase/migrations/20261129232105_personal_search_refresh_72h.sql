alter table public.places_search_cache
 add column if not exists auto_refresh_attempt_at timestamptz,
 add column if not exists auto_refresh_at timestamptz,
 add column if not exists auto_refresh_new_count integer check (auto_refresh_new_count >= 0),
 add column if not exists auto_refresh_status text check (auto_refresh_status in ('running','ok','unsupported','failed'));
create or replace function public.claim_due_places_refresh()
returns setof public.places_search_cache language sql security invoker set search_path='' as $$
 with candidate as (
   select c.user_id,c.location_key,c.segment
   from public.places_search_cache c
   join public.private_access a on a.user_id=c.user_id
   where c.checked_at <= now()-interval '72 hours'
     and (c.auto_refresh_attempt_at is null or c.auto_refresh_attempt_at <= now()-interval '72 hours')
   order by c.checked_at asc,c.location_key,c.segment
   for update of c skip locked limit 1
 )
 update public.places_search_cache c
 set auto_refresh_attempt_at=now(),auto_refresh_status='running'
 from candidate d
 where c.user_id=d.user_id and c.location_key=d.location_key and c.segment=d.segment
 returning c.*;
$$;
revoke all on function public.claim_due_places_refresh() from public,anon,authenticated;
grant execute on function public.claim_due_places_refresh() to service_role;
-- Keep current project and monthly ceilings. Allow one scheduled search per hour
-- and up to six additional manual geocode/places requests per day.
update public.search_provider_budget_limits set daily_user=30
where provider='geoapify' and operation in ('geocode','places') and daily_project>=30 and daily_user=5;
notify pgrst,'reload schema';