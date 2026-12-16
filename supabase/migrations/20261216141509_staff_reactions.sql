BEGIN;

-- Reactions are state on a message, never messages, unread events or pushes.
CREATE TABLE salah_staff_private.chat_reactions (
 message_id uuid NOT NULL REFERENCES salah_staff_private.chat_messages(id) ON DELETE CASCADE,
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 emoji text NOT NULL CHECK (emoji IN ('👍','❤️','😂','😮','😢','🤲','🔥','👏','😊','💯','🤝','🤍')),
 PRIMARY KEY (message_id,user_id)
);
CREATE INDEX staff_chat_reactions_user ON salah_staff_private.chat_reactions(user_id);
ALTER TABLE salah_staff_private.chat_reactions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON salah_staff_private.chat_reactions FROM PUBLIC,anon,authenticated;

-- Only the private dispatcher calls this for a visible, non-redacted message.
CREATE FUNCTION salah_staff_private.chat_reaction_summary(p_message uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path='' AS $$
 SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY t.count DESC,t.emoji COLLATE "C"),'[]'::jsonb)
 FROM (
  SELECT emoji,count(*) AS count,bool_or(user_id=auth.uid()) AS mine
  FROM salah_staff_private.chat_reactions WHERE message_id=p_message GROUP BY emoji
 ) t
$$;

-- Keep the existing participant checks, read receipts, pagination, visibility
-- version and attachment filtering in the original dispatcher.
ALTER FUNCTION salah_staff_private.chat_request(text,jsonb) RENAME TO chat_request_before_reactions;
CREATE FUNCTION salah_staff_private.chat_request(p_action text,p_args jsonb DEFAULT '{}'::jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE
 actor_id uuid;
 target_id uuid;
 chosen text;
 room salah_staff_private.chat_rooms%ROWTYPE;
 result jsonb;
 rows_with_reactions jsonb;
BEGIN
 IF p_action='chat.react' THEN
  actor_id:=(salah_staff_private.actor()->>'id')::uuid;
  IF jsonb_typeof(p_args) IS DISTINCT FROM 'object' OR NOT (p_args ? 'emoji')
     OR p_args-ARRAY['roomId','messageId','emoji']::text[] <> '{}'::jsonb THEN
   RAISE EXCEPTION 'invalid_parameters' USING ERRCODE='22023';
  END IF;
  target_id:=(p_args->>'messageId')::uuid;
  chosen:=p_args->>'emoji';
  -- Lock in the same order as chat.delete / chat.clear. Even the owner may
  -- only react in a direct room where they are one of the two participants.
  SELECT * INTO room FROM salah_staff_private.chat_rooms
   WHERE id=(p_args->>'roomId')::uuid AND (kind='team' OR actor_id IN (participant_a,participant_b))
   FOR UPDATE;
  IF room.id IS NULL OR NOT EXISTS(
   SELECT 1 FROM salah_staff_private.chat_messages m
   WHERE m.id=target_id AND m.room_id=room.id AND NOT m.redacted
     AND m.message_sequence>greatest(room.history_cutoff,coalesce((
      SELECT cutoff FROM salah_staff_private.chat_room_history WHERE room_id=room.id AND user_id=actor_id
     ),0))
     AND NOT EXISTS(SELECT 1 FROM salah_staff_private.chat_hidden_messages h
                    WHERE h.message_id=m.id AND h.user_id=actor_id)
  ) THEN RAISE EXCEPTION 'message_unavailable' USING ERRCODE='42501'; END IF;
  IF chosen IS NULL THEN
   DELETE FROM salah_staff_private.chat_reactions WHERE message_id=target_id AND user_id=actor_id;
  ELSE
   INSERT INTO salah_staff_private.chat_reactions AS current_reaction(message_id,user_id,emoji)
   VALUES(target_id,actor_id,chosen)
   ON CONFLICT(message_id,user_id) DO UPDATE SET emoji=excluded.emoji
    WHERE current_reaction.emoji IS DISTINCT FROM excluded.emoji;
  END IF;
  RETURN jsonb_build_object('reactions',salah_staff_private.chat_reaction_summary(target_id));
 END IF;

 result:=salah_staff_private.chat_request_before_reactions(p_action,p_args);
 IF p_action='chat.read' THEN
  SELECT coalesce(jsonb_agg(
    CASE WHEN (m->>'redacted')::boolean THEN m ELSE
     m||jsonb_build_object('reactions',salah_staff_private.chat_reaction_summary((m->>'id')::uuid))
    END ORDER BY n
   ),'[]'::jsonb) INTO rows_with_reactions
  FROM jsonb_array_elements(result->'messages') WITH ORDINALITY AS visible(m,n);
  result:=jsonb_set(result,'{messages}',rows_with_reactions);
 ELSIF p_action='chat.delete' AND p_args->>'scope'='everyone' THEN
  DELETE FROM salah_staff_private.chat_reactions WHERE message_id=(result->>'messageId')::uuid;
 ELSIF p_action='chat.clear' AND p_args->>'scope'='everyone' THEN
  DELETE FROM salah_staff_private.chat_reactions r
   USING salah_staff_private.chat_messages m,salah_staff_private.chat_rooms c
   WHERE c.id=(result->>'roomId')::uuid AND m.room_id=c.id AND r.message_id=m.id
    AND m.message_sequence<=c.history_cutoff;
 END IF;
 RETURN result;
END;$$;

REVOKE ALL ON FUNCTION salah_staff_private.chat_request(text,jsonb),
 salah_staff_private.chat_request_before_reactions(text,jsonb),
 salah_staff_private.chat_reaction_summary(uuid) FROM PUBLIC,anon,authenticated;
COMMIT;
