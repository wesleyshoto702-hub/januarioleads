CREATE OR REPLACE FUNCTION public.claim_due_places_refresh()
 RETURNS SETOF places_search_cache
 LANGUAGE sql
 SET search_path TO ''
AS $function$
 with candidate as (
   select c.user_id,c.location_key,c.segment
   from public.places_search_cache c
   join public.private_access a on a.user_id=c.user_id
   where c.checked_at <= now()-interval '240 hours'
     and (c.auto_refresh_attempt_at is null or c.auto_refresh_attempt_at <= now()-interval '240 hours')
   order by c.checked_at asc,c.location_key,c.segment
   for update of c skip locked limit 1
 )
 update public.places_search_cache c
 set auto_refresh_attempt_at=now(),auto_refresh_status='running'
 from candidate d
 where c.user_id=d.user_id and c.location_key=d.location_key and c.segment=d.segment
 returning c.*;
$function$;
revoke all on function public.claim_due_places_refresh() from public,anon,authenticated;
grant execute on function public.claim_due_places_refresh() to service_role;