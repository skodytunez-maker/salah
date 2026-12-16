BEGIN;

-- No independent read surface. Only authorized, visible messages carry totals.
CREATE TABLE salah_support_private.message_reactions (
  message_id uuid NOT NULL REFERENCES public.support_messages(id) ON DELETE CASCADE,
  actor_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  emoji text NOT NULL CHECK (emoji IN ('👍','❤️','😂','😮','😢','🤲','🔥','👏','😊','💯','🤝','🤍')),
  PRIMARY KEY (message_id, actor_id)
);
ALTER TABLE salah_support_private.message_reactions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE salah_support_private.message_reactions FROM PUBLIC, anon, authenticated;
CREATE INDEX support_reaction_actor ON salah_support_private.message_reactions(actor_id);

CREATE FUNCTION salah_support_private.message_reaction_summary(p_message uuid, p_actor uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $summary$
  SELECT coalesce(jsonb_agg(to_jsonb(r) ORDER BY r.count DESC, r.emoji), '[]'::jsonb)
  FROM (
    SELECT emoji, count(*) AS count, bool_or(actor_id=p_actor) AS mine
    FROM salah_support_private.message_reactions
    WHERE message_id=p_message
    GROUP BY emoji
  ) r;
$summary$;
REVOKE ALL ON FUNCTION salah_support_private.message_reaction_summary(uuid,uuid) FROM PUBLIC, anon, authenticated;

-- Keep the existing session, MFA, application, thread ownership and row locks.
-- Abort the transaction on an unexpected function version instead of replacing
-- its authorization or media logic with an older copy.
DO $patch$
DECLARE
  definition text;
  branch text := $branch$
  IF p_action='react' THEN
    IF NOT (p_args ? 'emoji') OR jsonb_typeof(p_args->'emoji') NOT IN ('string','null')
       OR (p_args->>'emoji') NOT IN ('👍','❤️','😂','😮','😢','🤲','🔥','👏','😊','💯','🤝','🤍')
       OR jsonb_typeof(p_args->'messageId') IS DISTINCT FROM 'string' THEN
      RAISE EXCEPTION 'invalid_parameters' USING ERRCODE='22023';
    END IF;
    mid:=(p_args->>'messageId')::uuid;
    IF NOT EXISTS (
      SELECT 1 FROM public.support_messages m
      WHERE m.id=mid AND m.thread_id=identifier
        AND salah_support_private.chat_visible(m.id,uid)
    ) THEN
      RAISE EXCEPTION 'message_unavailable' USING ERRCODE='42501';
    END IF;
    IF p_args->>'emoji' IS NULL THEN
      DELETE FROM salah_support_private.message_reactions WHERE message_id=mid AND actor_id=uid;
    ELSE
      INSERT INTO salah_support_private.message_reactions AS current_reaction(message_id,actor_id,emoji)
      VALUES (mid,uid,p_args->>'emoji')
      ON CONFLICT (message_id,actor_id) DO UPDATE SET emoji=excluded.emoji
      WHERE current_reaction.emoji IS DISTINCT FROM excluded.emoji;
    END IF;
    RETURN jsonb_build_object('reactions',salah_support_private.message_reaction_summary(mid,uid));
  END IF;
  $branch$;
BEGIN
  definition:=pg_get_functiondef('public.support_chat_request(text,boolean,text,jsonb)'::regprocedure);
  IF strpos(definition,$n$p_action NOT IN('read','reply',$n$)=0
     OR strpos(definition,$n$WHEN 'reply' THEN ARRAY['threadId','messageId','body','replyTo']$n$)=0
     OR strpos(definition,$n$IF target.id IS NULL THEN RAISE EXCEPTION 'conversation_unavailable' USING ERRCODE='42501';END IF;$n$)=0
     OR strpos(definition,$n$IF p_action='reply' THEN$n$)<=strpos(definition,'IF target.id IS NULL') THEN
    RAISE EXCEPTION 'support_reaction_action_anchor_missing';
  END IF;
  definition:=replace(definition,$n$p_action NOT IN('read','reply',$n$,$n$p_action NOT IN('read','react','reply',$n$);
  definition:=replace(definition,$n$WHEN 'reply' THEN ARRAY[$n$,$n$WHEN 'react' THEN ARRAY['threadId','messageId','emoji'] WHEN 'reply' THEN ARRAY[$n$);
  EXECUTE replace(definition,$n$IF p_action='reply' THEN$n$,branch||$n$IF p_action='reply' THEN$n$);

  -- Single-case and grouped reads both enrich the already filtered page here.
  definition:=pg_get_functiondef('salah_support_private.chat_enrich(jsonb,uuid)'::regprocedure);
  IF strpos(definition,$n$'canDeleteEveryone',m.author_id=p_user,$n$)=0 THEN
    RAISE EXCEPTION 'support_reaction_read_anchor_missing';
  END IF;
  EXECUTE replace(definition,$n$'canDeleteEveryone',m.author_id=p_user,$n$,
    $n$'canDeleteEveryone',m.author_id=p_user,'reactions',salah_support_private.message_reaction_summary(m.id,p_user),$n$);
END;
$patch$;

COMMIT;
