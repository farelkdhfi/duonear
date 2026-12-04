BEGIN;

-- Per-user UTC daily usage survives deletion of conversations.
CREATE TABLE public.ai_assistant_daily_usage (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  usage_day date NOT NULL,
  message_count integer NOT NULL CHECK (message_count >= 0),
  PRIMARY KEY (user_id, usage_day)
);
ALTER TABLE public.ai_assistant_daily_usage ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.ai_assistant_daily_usage FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_assistant_daily_usage TO service_role;

-- Preserve usage already consumed today before this migration.
INSERT INTO public.ai_assistant_daily_usage (user_id, usage_day, message_count)
SELECT c.user_id, (now() AT TIME ZONE 'UTC')::date, count(*)::integer
FROM public.ai_assistant_messages m
JOIN public.ai_assistant_conversations c ON c.id = m.conversation_id
WHERE m.role = 'user'
  AND m.created_at >= date_trunc('day', now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC'
GROUP BY c.user_id;

CREATE FUNCTION public.reserve_ai_assistant_message(
  p_user_id uuid, p_conversation_id uuid, p_content text
) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_relationship uuid;
  v_limit integer;
  v_used integer;
  v_day date := (now() AT TIME ZONE 'UTC')::date;
BEGIN
  IF p_content IS NULL OR btrim(p_content) = '' THEN
    RETURN 'INVALID_MESSAGE';
  END IF;
  SELECT c.relationship_id INTO v_relationship
  FROM public.ai_assistant_conversations c
  JOIN public.relationship_members rm ON rm.relationship_id = c.relationship_id
    AND rm.user_id = p_user_id
  WHERE c.id = p_conversation_id AND c.user_id = p_user_id
  FOR UPDATE OF c;
  IF NOT FOUND THEN RETURN 'FORBIDDEN'; END IF;

  SELECT CASE sp.plan_type::text WHEN 'pro' THEN 20 WHEN 'plus' THEN 5 ELSE 0 END
  INTO v_limit
  FROM public.subscriptions s JOIN public.subscription_plans sp ON sp.id = s.plan_id
  WHERE s.relationship_id = v_relationship
    AND ((s.status = 'active' AND s.current_period_end > now())
      OR (s.status = 'trialing' AND s.trial_ends_at > now()));
  IF coalesce(v_limit, 0) = 0 THEN RETURN 'PLAN_REQUIRED'; END IF;

  -- ON CONFLICT locks the single counter row and rechecks the limit.
  -- A failed message insert rolls back the counter increment too.
  INSERT INTO public.ai_assistant_daily_usage AS quota_row (user_id, usage_day, message_count)
  VALUES (p_user_id, v_day, 1)
  ON CONFLICT (user_id, usage_day) DO UPDATE
    SET message_count = quota_row.message_count + 1
    WHERE quota_row.message_count < v_limit
  RETURNING message_count INTO v_used;
  IF NOT FOUND THEN RETURN 'DAILY_LIMIT_REACHED'; END IF;
  INSERT INTO public.ai_assistant_messages (conversation_id, role, content)
  VALUES (p_conversation_id, 'user', p_content);
  RETURN 'OK';
END;
$$;
REVOKE ALL ON FUNCTION public.reserve_ai_assistant_message(uuid, uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_ai_assistant_message(uuid, uuid, text) TO service_role;

CREATE OR REPLACE FUNCTION public.get_ai_assistant_messages_sent_today()
RETURNS integer LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  SELECT coalesce((SELECT message_count FROM public.ai_assistant_daily_usage
    WHERE user_id = auth.uid() AND usage_day = (now() AT TIME ZONE 'UTC')::date), 0);
$$;
REVOKE ALL ON FUNCTION public.get_ai_assistant_messages_sent_today() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_ai_assistant_messages_sent_today() TO authenticated;
COMMIT;
