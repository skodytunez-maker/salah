-- An explicitly selected zero-day audience includes active accounts.
ALTER TABLE salah_return_private.campaigns DROP CONSTRAINT campaigns_days_check, ADD CONSTRAINT campaigns_days_check CHECK(days IN (0,7,14,30));
CREATE OR REPLACE FUNCTION salah_return_private.request(p_owner uuid, p_session uuid, p_action text, p_input jsonb, p_now timestamp with time zone DEFAULT clock_timestamp())
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare cid uuid;item salah_return_private.campaigns%rowtype;n integer;total integer;
begin
 if p_owner<>'dc1eb1cc-6f8f-472f-a937-735fbfbba4b7'::uuid or not exists(select 1 from auth.sessions s join auth.users u on u.id=s.user_id where s.id=p_session and s.user_id=p_owner and(s.not_after is null or s.not_after>p_now)and u.email_confirmed_at is not null and not coalesce(u.is_anonymous,false)and(u.banned_until is null or u.banned_until<=p_now))or not exists(select 1 from auth.mfa_factors where user_id=p_owner and factor_type='totp'and status='verified')then raise exception'owner_only'using errcode='42501';end if;
 if p_action not in('preview','queue','status','cancel')then raise exception'invalid_action'using errcode='22023';end if;
 insert into salah_return_private.limits values(p_owner,floor(extract(epoch from p_now)/60)::bigint,1)on conflict(user_id,minute)do update set hits=limits.hits+1 where limits.hits<30 returning hits into n;
 if n is null then raise exception'try_later'using errcode='P0429';end if;
 cid=(p_input->>'id')::uuid;perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(cid::text,442));
 select * into item from salah_return_private.campaigns where id=cid for update;
 if p_action='preview'then
  if item.id is not null then if item.body is distinct from btrim(p_input->>'body')or item.days is distinct from(p_input->>'days')::smallint then raise exception'preview_changed'using errcode='40001';end if;return salah_return_private.report(cid,p_now);end if;
  if(p_input->>'days')::integer not in(0,7,14,30)or length(btrim(p_input->>'body'))not between 5 and 180 then raise exception'invalid_input'using errcode='22023';end if;
  select count(*)into total from auth.users u where u.id<>p_owner and u.email_confirmed_at is not null and not coalesce(u.is_anonymous,false)and(u.banned_until is null or u.banned_until<=p_now)and greatest(coalesce((select max(a.last_seen)from public.app_presence a where a.user_id=u.id and a.app='salah'),u.created_at),coalesce(u.last_sign_in_at,u.created_at))<=p_now-make_interval(days=>(p_input->>'days')::integer);
  insert into salah_return_private.campaigns(id,created_by,body,days,inactive,created_at,expires_at)values(cid,p_owner,btrim(p_input->>'body'),(p_input->>'days')::smallint,total,p_now,p_now+interval'10 minutes');
  insert into salah_return_private.recipients(campaign_id,user_id,channel,source_id,time_zone,activity_at)
  select cid,(a->>'user')::uuid,a->>'channel',(a->>'device')::uuid,a->>'timeZone',(a->>'lastVisit')::timestamptz from salah_return_private.audience((p_input->>'days')::integer,p_now)a;
  return salah_return_private.report(cid,p_now);
 end if;
 if item.id is null or item.created_by<>p_owner then raise exception'unknown_campaign'using errcode='42501';end if;
 if p_action='queue'and item.state='draft'then
  if item.expires_at<=p_now then raise exception'preview_expired'using errcode='40001';end if;
  update salah_return_private.campaigns set state=case when exists(select 1 from salah_return_private.recipients where campaign_id=cid)then'queued'else'complete'end,expires_at=p_now+interval'24 hours'where id=cid;
 elsif p_action='cancel'and item.state in('draft','queued')then
  update salah_return_private.campaigns set state='cancelled'where id=cid;
  update salah_return_private.recipients set state='skipped'where campaign_id=cid and state in('pending','retry');
 end if;
 return salah_return_private.report(cid,p_now);
end;
$function$
;
CREATE OR REPLACE FUNCTION salah_return_private.job_details(p_job uuid, p_token uuid, p_now timestamp with time zone)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
 select a||jsonb_build_object('id',j.id,'body',c.body,'days',c.days,'activityAt',j.activity_at,'campaignExpires',c.expires_at)
 from salah_return_private.recipients j join salah_return_private.campaigns c on c.id=j.campaign_id
 join salah_return_private.receipts r on r.user_id=j.user_id and r.claim_job=j.id and r.claim_token=p_token and r.claim_until>p_now
 join lateral salah_return_private.audience(c.days,p_now,j.user_id)a on(a->>'device')::uuid=j.source_id and a->>'channel'=j.channel
 where j.id=p_job and j.claim_token=p_token and j.state='sending'and c.state='queued'and c.expires_at>p_now and(c.days=0 or (a->>'lastVisit')::timestamptz<=j.activity_at);
$function$
;
