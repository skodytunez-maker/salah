-- Preserve existing listening streaks over the December service outage.
DO $guard$
BEGIN
 IF pg_get_functiondef('salah_competition_private.award_streak(uuid,date)'::regprocedure) IS DISTINCT FROM $old$CREATE OR REPLACE FUNCTION salah_competition_private.award_streak(p_user uuid, p_today date)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
 declare first_day date; d date; heard date[]; protected date[]:='{}'; current_days integer:=0; best_days integer:=0; reserves integer:=3; refill_days integer:=0; series_start date; milestone record;
 begin
 select array_agg(a.day order by a.day)into heard from salah_competition_private.award_activity(p_user)a where a.day<=p_today;
 if heard is null then heard:='{}';end if;
 first_day:=heard[1];
 if first_day is not null then
 for d in select generate_series(first_day,p_today,interval '1 day')::date loop
  if d=any(heard)then
   if current_days=0 then series_start:=d;end if;
   current_days:=current_days+1;best_days:=greatest(best_days,current_days);refill_days:=refill_days+1;
   if refill_days=7 then reserves:=3;refill_days:=0;end if;
   for milestone in select * from(values('streak7',7),('streak30',30),('streak100',100),('streak200',200),('streak365',365))m(kind,needed)where needed=current_days loop
    insert into salah_competition_private.awards(user_id,kind,starts_on,ends_on)values(p_user,milestone.kind,series_start,d)on conflict do nothing;
   end loop;
  elsif d<p_today and current_days>0 then
   if reserves>0 then reserves:=reserves-1;protected:=array_append(protected,d);
   else current_days:=0;refill_days:=0;reserves:=3;series_start:=null;end if;
  end if;
 end loop;end if;
 return jsonb_build_object('current',current_days,'best',best_days,'today',p_today=any(heard),'days',coalesce((select jsonb_agg(x order by x)from unnest(heard)x where x>=p_today-6),'[]'::jsonb),'freezes',reserves,'refillDays',refill_days,'protectedDays',coalesce((select jsonb_agg(x order by x)from unnest(protected)x where x>=p_today-6),'[]'::jsonb));
 end;$function$
$old$ AND pg_get_functiondef('salah_competition_private.award_streak(uuid,date)'::regprocedure) IS DISTINCT FROM $new$CREATE OR REPLACE FUNCTION salah_competition_private.award_streak(p_user uuid, p_today date)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
 declare first_day date; d date; heard date[]; protected date[]:='{}'; current_days integer:=0; best_days integer:=0; reserves integer:=3; refill_days integer:=0; series_start date; milestone record;
 begin
 select array_agg(a.day order by a.day)into heard from salah_competition_private.award_activity(p_user)a where a.day<=p_today;
 if heard is null then heard:='{}';end if;
 first_day:=heard[1];
 if first_day is not null then
 for d in select generate_series(first_day,p_today,interval '1 day')::date loop
  if d=any(heard)then
   if current_days=0 then series_start:=d;end if;
   current_days:=current_days+1;best_days:=greatest(best_days,current_days);refill_days:=refill_days+1;
   if refill_days=7 then reserves:=3;refill_days:=0;end if;
   for milestone in select * from(values('streak7',7),('streak30',30),('streak100',100),('streak200',200),('streak365',365))m(kind,needed)where needed=current_days loop
    insert into salah_competition_private.awards(user_id,kind,starts_on,ends_on)values(p_user,milestone.kind,series_start,d)on conflict do nothing;
   end loop;
  elsif d<p_today and current_days>0 then
   if d between date '2026-12-25' and date '2026-12-28' then
    protected:=array_append(protected,d);
   elsif reserves>0 then reserves:=reserves-1;protected:=array_append(protected,d);
   else current_days:=0;refill_days:=0;reserves:=3;series_start:=null;end if;
  end if;
 end loop;end if;
 return jsonb_build_object('current',current_days,'best',best_days,'today',p_today=any(heard),'days',coalesce((select jsonb_agg(x order by x)from unnest(heard)x where x>=p_today-6),'[]'::jsonb),'freezes',reserves,'refillDays',refill_days,'protectedDays',coalesce((select jsonb_agg(x order by x)from unnest(protected)x where x>=p_today-6),'[]'::jsonb));
 end;$function$
$new$ THEN RAISE EXCEPTION 'Streak function changed'; END IF;
END $guard$;
CREATE OR REPLACE FUNCTION salah_competition_private.award_streak(p_user uuid, p_today date)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
 declare first_day date; d date; heard date[]; protected date[]:='{}'; current_days integer:=0; best_days integer:=0; reserves integer:=3; refill_days integer:=0; series_start date; milestone record;
 begin
 select array_agg(a.day order by a.day)into heard from salah_competition_private.award_activity(p_user)a where a.day<=p_today;
 if heard is null then heard:='{}';end if;
 first_day:=heard[1];
 if first_day is not null then
 for d in select generate_series(first_day,p_today,interval '1 day')::date loop
  if d=any(heard)then
   if current_days=0 then series_start:=d;end if;
   current_days:=current_days+1;best_days:=greatest(best_days,current_days);refill_days:=refill_days+1;
   if refill_days=7 then reserves:=3;refill_days:=0;end if;
   for milestone in select * from(values('streak7',7),('streak30',30),('streak100',100),('streak200',200),('streak365',365))m(kind,needed)where needed=current_days loop
    insert into salah_competition_private.awards(user_id,kind,starts_on,ends_on)values(p_user,milestone.kind,series_start,d)on conflict do nothing;
   end loop;
  elsif d<p_today and current_days>0 then
   if d between date '2026-12-25' and date '2026-12-28' then
    protected:=array_append(protected,d);
   elsif reserves>0 then reserves:=reserves-1;protected:=array_append(protected,d);
   else current_days:=0;refill_days:=0;reserves:=3;series_start:=null;end if;
  end if;
 end loop;end if;
 return jsonb_build_object('current',current_days,'best',best_days,'today',p_today=any(heard),'days',coalesce((select jsonb_agg(x order by x)from unnest(heard)x where x>=p_today-6),'[]'::jsonb),'freezes',reserves,'refillDays',refill_days,'protectedDays',coalesce((select jsonb_agg(x order by x)from unnest(protected)x where x>=p_today-6),'[]'::jsonb));
 end;$function$
;
