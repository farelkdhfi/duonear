


SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;


CREATE SCHEMA IF NOT EXISTS "public";


ALTER SCHEMA "public" OWNER TO "pg_database_owner";


COMMENT ON SCHEMA "public" IS 'standard public schema';



CREATE TYPE "public"."activity_type" AS ENUM (
    'goal_created',
    'goal_updated',
    'goal_deleted',
    'saving_added',
    'saving_deleted',
    'checkin_added',
    'checkin_updated',
    'plan_created',
    'plan_updated',
    'plan_deleted',
    'checklist_completed',
    'checklist_uncompleted',
    'note_created',
    'note_updated',
    'note_deleted'
);


ALTER TYPE "public"."activity_type" OWNER TO "postgres";


CREATE TYPE "public"."ai_assistant_message_role" AS ENUM (
    'user',
    'assistant'
);


ALTER TYPE "public"."ai_assistant_message_role" OWNER TO "postgres";


CREATE TYPE "public"."ai_persona" AS ENUM (
    'formal',
    'lembut',
    'kasar',
    'lebay'
);


ALTER TYPE "public"."ai_persona" OWNER TO "postgres";


CREATE TYPE "public"."debate_message_role" AS ENUM (
    'user',
    'ai'
);


ALTER TYPE "public"."debate_message_role" OWNER TO "postgres";


CREATE TYPE "public"."debate_status" AS ENUM (
    'active',
    'resolved',
    'archived',
    'pending_verdict'
);


ALTER TYPE "public"."debate_status" OWNER TO "postgres";


CREATE TYPE "public"."draw_difficulty" AS ENUM (
    'easy',
    'medium',
    'hard'
);


ALTER TYPE "public"."draw_difficulty" OWNER TO "postgres";


CREATE TYPE "public"."draw_round_status" AS ENUM (
    'choosing',
    'drawing',
    'guessed',
    'timeout'
);


ALTER TYPE "public"."draw_round_status" OWNER TO "postgres";


CREATE TYPE "public"."draw_session_status" AS ENUM (
    'active',
    'ended'
);


ALTER TYPE "public"."draw_session_status" OWNER TO "postgres";


CREATE TYPE "public"."goal_category" AS ENUM (
    'wedding',
    'house',
    'vacation',
    'education',
    'business',
    'savings',
    'personal',
    'other'
);


ALTER TYPE "public"."goal_category" OWNER TO "postgres";


CREATE TYPE "public"."mood_type" AS ENUM (
    'happy',
    'neutral',
    'sad',
    'tired',
    'stressed'
);


ALTER TYPE "public"."mood_type" OWNER TO "postgres";


CREATE TYPE "public"."notification_type" AS ENUM (
    'qna_waiting_answer',
    'qna_completed'
);


ALTER TYPE "public"."notification_type" OWNER TO "postgres";


CREATE TYPE "public"."payment_status" AS ENUM (
    'pending',
    'paid',
    'expired',
    'failed'
);


ALTER TYPE "public"."payment_status" OWNER TO "postgres";


CREATE TYPE "public"."planner_event_category" AS ENUM (
    'relationship',
    'finance',
    'birthday',
    'anniversary',
    'travel',
    'health',
    'work',
    'other'
);


ALTER TYPE "public"."planner_event_category" OWNER TO "postgres";


CREATE TYPE "public"."qna_category" AS ENUM (
    'love_and_us',
    'deep_talk',
    'future',
    'memories',
    'fun_and_random'
);


ALTER TYPE "public"."qna_category" OWNER TO "postgres";


CREATE TYPE "public"."qna_session_status" AS ENUM (
    'pending',
    'completed'
);


ALTER TYPE "public"."qna_session_status" OWNER TO "postgres";


CREATE TYPE "public"."subscription_plan_type" AS ENUM (
    'free',
    'premium',
    'plus',
    'pro'
);


ALTER TYPE "public"."subscription_plan_type" OWNER TO "postgres";


CREATE TYPE "public"."subscription_status" AS ENUM (
    'trialing',
    'active',
    'expired',
    'canceled'
);


ALTER TYPE "public"."subscription_status" OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."_expire_draw_round_if_due"("p_round_id" "uuid") RETURNS "void"
    LANGUAGE "sql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  update public.draw_rounds
  set status = 'timeout', ended_at = now()
  where id = p_round_id and status = 'drawing' and ends_at < now();
$$;


ALTER FUNCTION "public"."_expire_draw_round_if_due"("p_round_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."_pick_draw_choices"("p_relationship_id" "uuid") RETURNS "uuid"[]
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_ids uuid[] := '{}';
  v_id uuid;
  v_diff public.draw_difficulty;
  v_missing integer;
begin
  foreach v_diff in array array['easy','medium','hard']::public.draw_difficulty[] loop
    v_id := null;

    select w.id into v_id
    from public.draw_words w
    where w.is_active
      and w.difficulty = v_diff
      and w.id <> all(v_ids)
      and not exists (
        select 1 from public.draw_solved_words s
        where s.relationship_id = p_relationship_id and s.word_id = w.id
      )
    order by random()
    limit 1;

    if v_id is not null then
      v_ids := v_ids || v_id;
    end if;
  end loop;

  v_missing := 3 - coalesce(array_length(v_ids, 1), 0);

  if v_missing > 0 then
    v_ids := v_ids || coalesce((
      select array_agg(t.id) from (
        select w.id
        from public.draw_words w
        where w.is_active
          and w.id <> all(v_ids)
          and not exists (
            select 1 from public.draw_solved_words s
            where s.relationship_id = p_relationship_id and s.word_id = w.id
          )
        order by random()
        limit v_missing
      ) t
    ), '{}');
  end if;

  if coalesce(array_length(v_ids, 1), 0) = 0 then
    raise exception 'ALL_WORDS_SOLVED';
  end if;

  return v_ids;
end;
$$;


ALTER FUNCTION "public"."_pick_draw_choices"("p_relationship_id" "uuid") OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "public"."payments" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "order_id" "text" NOT NULL,
    "relationship_id" "uuid",
    "user_id" "uuid",
    "plan_type" "public"."subscription_plan_type" NOT NULL,
    "duration_days" integer DEFAULT 30 NOT NULL,
    "amount" integer NOT NULL,
    "status" "public"."payment_status" DEFAULT 'pending'::"public"."payment_status" NOT NULL,
    "provider" "text" DEFAULT 'mayar'::"text" NOT NULL,
    "mayar_invoice_id" "text",
    "mayar_transaction_id" "text",
    "payment_url" "text",
    "expires_at" timestamp with time zone NOT NULL,
    "paid_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "payments_amount_check" CHECK (("amount" > 0)),
    CONSTRAINT "payments_plan_type_check" CHECK (("plan_type" = ANY (ARRAY['plus'::"public"."subscription_plan_type", 'pro'::"public"."subscription_plan_type"])))
);


ALTER TABLE "public"."payments" OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."activate_paid_plan"("p_payment_id" "uuid") RETURNS "public"."payments"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_pay public.payments;
  v_sub public.subscriptions;
  v_plan_id uuid;
  v_current_type public.subscription_plan_type;
  v_base timestamptz := now();
  v_new_end timestamptz;
begin
  select * into v_pay from public.payments where id = p_payment_id for update;

  if v_pay.id is null then raise exception 'PAYMENT_NOT_FOUND'; end if;
  if v_pay.status = 'paid' then return v_pay; end if;  -- sudah diproses
  if v_pay.relationship_id is null then raise exception 'RELATIONSHIP_GONE'; end if;

  select id into v_plan_id from public.subscription_plans where plan_type = v_pay.plan_type;

  select * into v_sub from public.subscriptions
  where relationship_id = v_pay.relationship_id for update;

  if v_sub.id is not null then
    select plan_type into v_current_type from public.subscription_plans where id = v_sub.plan_id;

    -- perpanjang paket yang sama: sambung dari akhir periode berjalan
    if v_sub.status = 'active'
       and v_current_type = v_pay.plan_type
       and v_sub.current_period_end > now() then
      v_base := v_sub.current_period_end;
    end if;
  end if;

  v_new_end := v_base + make_interval(days => v_pay.duration_days);

  insert into public.subscriptions (
    relationship_id, plan_id, status, current_period_end,
    payment_provider, payment_reference
  ) values (
    v_pay.relationship_id, v_plan_id, 'active', v_new_end, v_pay.provider, v_pay.order_id
  )
  on conflict (relationship_id) do update
  set plan_id = excluded.plan_id,
      status = 'active',
      current_period_end = excluded.current_period_end,
      trial_ends_at = null,
      expiry_warning_shown_at = null,   -- supaya peringatan H-1 muncul lagi untuk periode baru
      payment_provider = excluded.payment_provider,
      payment_reference = excluded.payment_reference;

  update public.payments
  set status = 'paid', paid_at = now()
  where id = p_payment_id
  returning * into v_pay;

  return v_pay;
end;
$$;


ALTER FUNCTION "public"."activate_paid_plan"("p_payment_id" "uuid") OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."screen_time_tracking" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "relationship_id" "uuid" NOT NULL,
    "total_seconds" bigint DEFAULT 0 NOT NULL,
    "icon_theme" "text" DEFAULT 'flame'::"text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "screen_time_tracking_icon_theme_check" CHECK (("icon_theme" = ANY (ARRAY['flame'::"text", 'heart'::"text", 'star'::"text", 'moon'::"text"])))
);


ALTER TABLE "public"."screen_time_tracking" OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."add_screen_time"("p_seconds" integer) RETURNS "public"."screen_time_tracking"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_relationship_id uuid;
  v_row public.screen_time_tracking;
begin
  -- validasi: jangan terima nilai aneh (heartbeat kita cuma kirim maks 35 detik per call)
  if p_seconds <= 0 or p_seconds > 60 then
    raise exception 'Invalid seconds value';
  end if;

  select rm.relationship_id into v_relationship_id
  from public.relationship_members rm
  where rm.user_id = auth.uid()
  limit 1;

  if v_relationship_id is null then
    raise exception 'User is not part of any relationship';
  end if;

  insert into public.screen_time_tracking (relationship_id, total_seconds)
  values (v_relationship_id, p_seconds)
  on conflict (relationship_id) do update
  set total_seconds = screen_time_tracking.total_seconds + p_seconds
  returning * into v_row;

  return v_row;
end;
$$;


ALTER FUNCTION "public"."add_screen_time"("p_seconds" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."cancel_pending_relationship"() RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_relationship_id uuid;
  v_member_count integer;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  select rm.relationship_id into v_relationship_id
  from public.relationship_members rm
  where rm.user_id = auth.uid()
  limit 1;

  if v_relationship_id is null then
    raise exception 'User is not part of any relationship';
  end if;

  select count(*) into v_member_count
  from public.relationship_members
  where relationship_id = v_relationship_id;

  -- hanya boleh membatalkan kalau pasangan belum bergabung
  if v_member_count > 1 then
    raise exception 'PARTNER_ALREADY_JOINED';
  end if;

  delete from public.relationships
  where id = v_relationship_id;
end;
$$;


ALTER FUNCTION "public"."cancel_pending_relationship"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."check_debate_message_limit"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_user_message_count integer;
  v_max_messages integer;
begin
  if new.role != 'user' then
    return new;
  end if;

  select max_messages into v_max_messages
  from public.debates
  where id = new.debate_id;

  select count(*) into v_user_message_count
  from public.debate_messages
  where debate_id = new.debate_id
    and role = 'user';

  if v_user_message_count >= v_max_messages then
    update public.debates
    set status = 'pending_verdict'
    where id = new.debate_id
      and status = 'active';
  end if;

  return new;
end;
$$;


ALTER FUNCTION "public"."check_debate_message_limit"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."check_relationship_member_limit"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  member_count integer;
begin
  select count(*)
  into member_count
  from public.relationship_members
  where relationship_id = new.relationship_id;

  if member_count >= 2 then
    raise exception 'This relationship already has two members';
  end if;

  return new;
end;
$$;


ALTER FUNCTION "public"."check_relationship_member_limit"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."choose_draw_word"("p_round_id" "uuid", "p_word_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_round public.draw_rounds;
begin
  select * into v_round from public.draw_rounds where id = p_round_id for update;

  if v_round.id is null then raise exception 'Round not found'; end if;
  if v_round.drawer_id <> auth.uid() then raise exception 'Only the drawer can choose'; end if;
  if v_round.status <> 'choosing' then raise exception 'Word already chosen'; end if;
  if not (p_word_id = any(v_round.choice_word_ids)) then raise exception 'Invalid word choice'; end if;

  update public.draw_rounds
  set word_id = p_word_id,
      status = 'drawing',
      started_at = now(),
      ends_at = now() + interval '60 seconds'
  where id = p_round_id;
end;
$$;


ALTER FUNCTION "public"."choose_draw_word"("p_round_id" "uuid", "p_word_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_free_subscription"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_free_plan_id uuid;
begin
  select id into v_free_plan_id
  from public.subscription_plans
  where plan_type = 'free';

  insert into public.subscriptions (
    relationship_id,
    plan_id,
    status
  ) values (
    new.id,
    v_free_plan_id,
    'active'
  );

  return new;
end;
$$;


ALTER FUNCTION "public"."create_free_subscription"() OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."relationships" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "relationship_name" "text" NOT NULL,
    "invite_code" "text" NOT NULL,
    "started_at" "date",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."relationships" OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_relationship"("p_relationship_name" "text", "p_started_at" "date" DEFAULT NULL::"date") RETURNS "public"."relationships"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_relationship public.relationships;
  v_invite_code text;
begin

  -- User harus login
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;


  -- User tidak boleh sudah punya relationship
  if exists (
    select 1
    from public.relationship_members
    where user_id = auth.uid()
  ) then
    raise exception 'User already belongs to a relationship';
  end if;


  -- Generate invite code
  v_invite_code := upper(
    substr(
      replace(gen_random_uuid()::text, '-', ''),
      1,
      8
    )
  );


  -- Create relationship
  insert into public.relationships (
    relationship_name,
    invite_code,
    started_at
  )
  values (
    p_relationship_name,
    v_invite_code,
    p_started_at
  )
  returning *
  into v_relationship;


  -- Add creator as first member
  insert into public.relationship_members (
    relationship_id,
    user_id
  )
  values (
    v_relationship.id,
    auth.uid()
  );


  return v_relationship;

end;
$$;


ALTER FUNCTION "public"."create_relationship"("p_relationship_name" "text", "p_started_at" "date") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."delete_my_relationship"("p_confirmation_name" "text") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_relationship_id uuid;
  v_name text;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  select rm.relationship_id, r.relationship_name
  into v_relationship_id, v_name
  from public.relationship_members rm
  join public.relationships r on r.id = rm.relationship_id
  where rm.user_id = auth.uid()
  limit 1;

  if v_relationship_id is null then
    raise exception 'User is not part of any relationship';
  end if;

  if lower(trim(p_confirmation_name)) <> lower(trim(v_name)) then
    raise exception 'CONFIRMATION_MISMATCH';
  end if;

  -- cascade menghapus members, goals, savings, dst
  delete from public.relationships
  where id = v_relationship_id;
end;
$$;


ALTER FUNCTION "public"."delete_my_relationship"("p_confirmation_name" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."delete_qna_session"("p_session_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_relationship_id uuid;
begin
  select rm.relationship_id into v_relationship_id
  from public.relationship_members rm
  where rm.user_id = auth.uid()
  limit 1;

  if v_relationship_id is null then
    raise exception 'User is not part of any relationship';
  end if;

  delete from public.qna_sessions
  where id = p_session_id
    and relationship_id = v_relationship_id;
end;
$$;


ALTER FUNCTION "public"."delete_qna_session"("p_session_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."end_draw_session"() RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_rel uuid;
  v_session_id uuid;
begin
  select rm.relationship_id into v_rel
  from public.relationship_members rm where rm.user_id = auth.uid() limit 1;

  select s.id into v_session_id
  from public.draw_sessions s where s.relationship_id = v_rel and s.status = 'active';

  if v_session_id is null then return; end if;

  update public.draw_rounds
  set status = 'timeout', ended_at = now()
  where session_id = v_session_id and status in ('choosing', 'drawing');

  update public.draw_sessions set status = 'ended', ended_at = now() where id = v_session_id;
end;
$$;


ALTER FUNCTION "public"."end_draw_session"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."enforce_free_plan_on_expiry"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_free_plan_id uuid;
begin
  if new.status in ('expired', 'canceled') then
    select id into v_free_plan_id
    from public.subscription_plans
    where plan_type = 'free';

    new.plan_id := v_free_plan_id;
  end if;

  return new;
end;
$$;


ALTER FUNCTION "public"."enforce_free_plan_on_expiry"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."expire_draw_round"("p_round_id" "uuid") RETURNS "public"."draw_round_status"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_rel uuid;
  v_status public.draw_round_status;
begin
  select r.relationship_id into v_rel from public.draw_rounds r where r.id = p_round_id;

  if v_rel is null or not public.is_relationship_member(v_rel) then
    raise exception 'Unauthorized';
  end if;

  perform public._expire_draw_round_if_due(p_round_id);

  select r.status into v_status from public.draw_rounds r where r.id = p_round_id;
  return v_status;
end;
$$;


ALTER FUNCTION "public"."expire_draw_round"("p_round_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."expire_stale_subscriptions"() RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_free_plan_id uuid;
begin
  select id into v_free_plan_id
  from public.subscription_plans
  where plan_type = 'free';

  -- expire semua trial yang sudah lewat
  update public.subscriptions
  set status = 'expired',
      plan_id = v_free_plan_id
  where status = 'trialing'
    and trial_ends_at < now();

  -- expire semua premium (active) yang periodenya sudah lewat
  update public.subscriptions
  set status = 'expired',
      plan_id = v_free_plan_id
  where status = 'active'
    and current_period_end is not null
    and current_period_end < now();
end;
$$;


ALTER FUNCTION "public"."expire_stale_subscriptions"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_active_qna_session"() RETURNS TABLE("session_id" "uuid", "question_id" "uuid", "question_text" "text", "category" "public"."qna_category", "status" "public"."qna_session_status", "my_answer" "text", "my_submitted_at" timestamp with time zone, "partner_has_answered" boolean, "created_at" timestamp with time zone)
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_relationship_id uuid;
  v_current_user_id uuid := auth.uid();
  v_session record;
begin
  select rm.relationship_id into v_relationship_id
  from public.relationship_members rm
  where rm.user_id = v_current_user_id
  limit 1;

  if v_relationship_id is null then
    return;
  end if;

  select qs.*, q.question_text as q_text
  into v_session
  from public.qna_sessions qs
  join public.qna_questions q on q.id = qs.question_id
  where qs.relationship_id = v_relationship_id
    and qs.status = 'pending';

  if v_session.id is null then
    return;
  end if;

  return query
  select
    v_session.id,
    v_session.question_id,
    v_session.q_text,
    v_session.category,
    v_session.status,
    case
      when v_session.answer_user_a_id = v_current_user_id then v_session.answer_user_a_text
      when v_session.answer_user_b_id = v_current_user_id then v_session.answer_user_b_text
      else null
    end,
    case
      when v_session.answer_user_a_id = v_current_user_id then v_session.answer_user_a_submitted_at
      when v_session.answer_user_b_id = v_current_user_id then v_session.answer_user_b_submitted_at
      else null
    end,
    -- partner_has_answered: true kalau ada slot terisi yang BUKAN user ini
    (
      (v_session.answer_user_a_id is not null and v_session.answer_user_a_id != v_current_user_id)
      or
      (v_session.answer_user_b_id is not null and v_session.answer_user_b_id != v_current_user_id)
    ),
    v_session.created_at;
end;
$$;


ALTER FUNCTION "public"."get_active_qna_session"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_ai_assistant_messages_sent_today"() RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_count integer;
begin
  select count(*)::integer into v_count
  from public.ai_assistant_messages m
  join public.ai_assistant_conversations c on c.id = m.conversation_id
  where c.user_id = auth.uid()
    and m.role = 'user'
    and m.created_at >= date_trunc('day', now());

  return v_count;
end;
$$;


ALTER FUNCTION "public"."get_ai_assistant_messages_sent_today"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_checkin_edit_count_today"("p_relationship_id" "uuid", "p_date" "date") RETURNS integer
    LANGUAGE "sql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  select count(*)::integer
  from public.daily_checkin_history
  where user_id = auth.uid()
    and relationship_id = p_relationship_id
    and checkin_date = p_date;
$$;


ALTER FUNCTION "public"."get_checkin_edit_count_today"("p_relationship_id" "uuid", "p_date" "date") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_current_draw_round"() RETURNS TABLE("round_id" "uuid", "session_id" "uuid", "round_number" integer, "drawer_id" "uuid", "status" "public"."draw_round_status", "is_drawer" boolean, "started_at" timestamp with time zone, "ends_at" timestamp with time zone, "server_now" timestamp with time zone, "secret_word" "text", "guessed_by" "uuid")
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
#variable_conflict use_column
declare
  v_rel uuid;
  v_session_id uuid;
  v_round_id uuid;
begin
  select rm.relationship_id into v_rel
  from public.relationship_members rm where rm.user_id = auth.uid() limit 1;

  if v_rel is null then return; end if;

  select s.id into v_session_id
  from public.draw_sessions s where s.relationship_id = v_rel and s.status = 'active';

  if v_session_id is null then return; end if;

  select r.id into v_round_id
  from public.draw_rounds r where r.session_id = v_session_id
  order by r.round_number desc limit 1;

  perform public._expire_draw_round_if_due(v_round_id);

  return query
  select
    r.id, r.session_id, r.round_number, r.drawer_id, r.status,
    (r.drawer_id = auth.uid()),
    r.started_at, r.ends_at, now(),
    case
      when r.status in ('guessed', 'timeout') then w.word
      when r.status = 'drawing' and r.drawer_id = auth.uid() then w.word
      else null
    end,
    r.guessed_by
  from public.draw_rounds r
  left join public.draw_words w on w.id = r.word_id
  where r.id = v_round_id;
end;
$$;


ALTER FUNCTION "public"."get_current_draw_round"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_debate_rooms_created_this_month"("p_relationship_id" "uuid") RETURNS integer
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  select count(*)::integer
  from public.debates
  where relationship_id = p_relationship_id
    and created_at >= date_trunc('month', now());
$$;


ALTER FUNCTION "public"."get_debate_rooms_created_this_month"("p_relationship_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_draw_chemistry"() RETURNS TABLE("total_points" bigint, "correct_count" integer, "words_total" integer, "words_remaining" integer)
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
#variable_conflict use_column
declare
  v_rel uuid;
  v_total integer;
  v_solved integer;
begin
  select rm.relationship_id into v_rel
  from public.relationship_members rm where rm.user_id = auth.uid() limit 1;

  if v_rel is null then return; end if;

  select count(*)::integer into v_total from public.draw_words w where w.is_active;

  select count(*)::integer into v_solved
  from public.draw_solved_words s
  join public.draw_words w on w.id = s.word_id and w.is_active
  where s.relationship_id = v_rel;

  return query
  select
    coalesce(c.total_points, 0),
    coalesce(c.correct_count, 0),
    v_total,
    v_total - v_solved
  from (select 1) x
  left join public.relationship_chemistry c on c.relationship_id = v_rel;
end;
$$;


ALTER FUNCTION "public"."get_draw_chemistry"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_draw_choices"("p_round_id" "uuid") RETURNS TABLE("word_id" "uuid", "word" "text", "difficulty" "public"."draw_difficulty")
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
#variable_conflict use_column
declare
  v_round public.draw_rounds;
begin
  select * into v_round from public.draw_rounds where id = p_round_id;

  if v_round.id is null then raise exception 'Round not found'; end if;
  if not public.is_relationship_member(v_round.relationship_id) then raise exception 'Unauthorized'; end if;
  if v_round.drawer_id <> auth.uid() then raise exception 'Only the drawer can see the choices'; end if;
  if v_round.status <> 'choosing' then raise exception 'Word already chosen'; end if;

  return query
  select w.id, w.word, w.difficulty
  from public.draw_words w
  where w.id = any(v_round.choice_word_ids)
  order by random();
end;
$$;


ALTER FUNCTION "public"."get_draw_choices"("p_round_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_draw_clue"("p_round_id" "uuid") RETURNS TABLE("pattern" "text", "hint_level" integer, "next_hint_in_ms" integer)
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
#variable_conflict use_column
declare
  v_round public.draw_rounds;
  v_word text;
  v_idx integer[] := '{}';
  v_n integer;
  v_i integer;
  v_ch text;
  v_elapsed numeric;
  v_level integer := 0;
  v_pos1 integer;
  v_pos2 integer;
  v_hash bigint;
  v_pattern text := '';
  v_next integer := null;
begin
  select * into v_round from public.draw_rounds where id = p_round_id;

  if v_round.id is null then raise exception 'Round not found'; end if;
  if not public.is_relationship_member(v_round.relationship_id) then raise exception 'Unauthorized'; end if;
  if v_round.drawer_id = auth.uid() then raise exception 'The drawer does not get clues'; end if;

  perform public._expire_draw_round_if_due(p_round_id);
  select * into v_round from public.draw_rounds where id = p_round_id;

  if v_round.status <> 'drawing' then return; end if;

  select lower(trim(w.word)) into v_word from public.draw_words w where w.id = v_round.word_id;

  for v_i in 1..length(v_word) loop
    if substr(v_word, v_i, 1) ~ '[[:alnum:]]' then
      v_idx := v_idx || v_i;
    end if;
  end loop;

  v_n := coalesce(array_length(v_idx, 1), 0);
  v_elapsed := extract(epoch from (now() - v_round.started_at));

  if v_n >= 2 then
    v_level := 1;
    v_pos1 := v_idx[1];
  end if;

  if v_n >= 4 then
    v_hash := abs(('x' || substr(md5(p_round_id::text), 1, 8))::bit(32)::bigint);
    v_pos2 := v_idx[2 + (v_hash % (v_n - 1))::integer];

    if v_elapsed >= 30 then
      v_level := 2;
    else
      v_next := ceil((30 - v_elapsed) * 1000)::integer;
    end if;
  end if;

  for v_i in 1..length(v_word) loop
    v_ch := substr(v_word, v_i, 1);

    if v_ch !~ '[[:alnum:]]' then
      v_pattern := v_pattern || v_ch;
    elsif (v_level >= 1 and v_i = v_pos1) or (v_level >= 2 and v_i = v_pos2) then
      v_pattern := v_pattern || v_ch;
    else
      v_pattern := v_pattern || '_';
    end if;
  end loop;

  return query select v_pattern, v_level, v_next;
end;
$$;


ALTER FUNCTION "public"."get_draw_clue"("p_round_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_mood_summary"("p_relationship_id" "uuid", "p_since" "date" DEFAULT '1900-01-01'::"date") RETURNS TABLE("mood" "public"."mood_type", "count" bigint)
    LANGUAGE "sql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  select
    dc.mood,
    count(*) as count
  from public.daily_checkins dc
  where dc.relationship_id = p_relationship_id
    and dc.checkin_date >= p_since
    and exists (
      select 1 from public.relationship_members rm
      where rm.relationship_id = p_relationship_id
        and rm.user_id = auth.uid()
    )
  group by dc.mood
  order by count desc;
$$;


ALTER FUNCTION "public"."get_mood_summary"("p_relationship_id" "uuid", "p_since" "date") OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."notifications" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "relationship_id" "uuid" NOT NULL,
    "recipient_id" "uuid" NOT NULL,
    "type" "public"."notification_type" NOT NULL,
    "title" "text" NOT NULL,
    "body" "text",
    "reference_id" "uuid",
    "reference_type" "text",
    "is_read" boolean DEFAULT false NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."notifications" OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_my_notifications"("p_limit" integer DEFAULT 20) RETURNS SETOF "public"."notifications"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  select *
  from public.notifications
  where recipient_id = auth.uid()
  order by created_at desc
  limit p_limit;
$$;


ALTER FUNCTION "public"."get_my_notifications"("p_limit" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_my_relationship"() RETURNS TABLE("relationship_id" "uuid", "relationship_name" "text", "invite_code" "text", "started_at" "date", "member_count" bigint)
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  select
    r.id as relationship_id,
    r.relationship_name,
    r.invite_code,
    r.started_at,
    count(rm.id) as member_count
  from public.relationships r
  join public.relationship_members rm
    on rm.relationship_id = r.id
  where r.id in (
    select relationship_id
    from public.relationship_members
    where user_id = auth.uid()
  )
  group by
    r.id,
    r.relationship_name,
    r.invite_code,
    r.started_at;
$$;


ALTER FUNCTION "public"."get_my_relationship"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_my_relationship_details"() RETURNS "jsonb"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  select jsonb_build_object(
    'relationship', jsonb_build_object(
      'id', r.id,
      'name', r.relationship_name,
      'invite_code', r.invite_code,
      'started_at', r.started_at
    ),

    'members', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object(
            'user_id', p.id,
            'username', p.username,
            'display_name', p.display_name,
            'avatar_url', p.avatar_url,
            'joined_at', rm.joined_at
          )
          order by rm.joined_at
        ),
        '[]'::jsonb
      )
      from public.relationship_members rm
      join public.profiles p
        on p.id = rm.user_id
      where rm.relationship_id = r.id
    )
  )
  from public.relationships r
  where r.id in (
    select relationship_id
    from public.relationship_members
    where user_id = auth.uid()
  )
  limit 1;
$$;


ALTER FUNCTION "public"."get_my_relationship_details"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_my_screen_time"() RETURNS "public"."screen_time_tracking"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_relationship_id uuid;
  v_row public.screen_time_tracking;
begin
  select rm.relationship_id into v_relationship_id
  from public.relationship_members rm
  where rm.user_id = auth.uid()
  limit 1;

  if v_relationship_id is null then
    return null;
  end if;

  select * into v_row
  from public.screen_time_tracking
  where relationship_id = v_relationship_id;

  return v_row;
end;
$$;


ALTER FUNCTION "public"."get_my_screen_time"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_my_subscription"() RETURNS TABLE("subscription_id" "uuid", "relationship_id" "uuid", "status" "public"."subscription_status", "plan_type" "public"."subscription_plan_type", "plan_name" "text", "trial_ends_at" timestamp with time zone, "current_period_end" timestamp with time zone, "max_debate_messages_per_room" integer, "max_debate_rooms_per_month" integer, "max_active_countdowns" integer, "max_mood_edits_per_day" integer, "can_customize_share_template" boolean, "trial_modal_seen" boolean, "has_used_trial" boolean, "expiry_warning_shown_at" timestamp with time zone)
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_relationship_id uuid;
  v_sub record;
  v_free_plan_id uuid;
begin
  select rm.relationship_id into v_relationship_id
  from public.relationship_members rm
  where rm.user_id = auth.uid()
  limit 1;

  if v_relationship_id is null then
    return;
  end if;

  select s.* into v_sub
  from public.subscriptions s
  where s.relationship_id = v_relationship_id;

  if v_sub is null then
    return;
  end if;

  if v_sub.status = 'trialing' and v_sub.trial_ends_at < now() then
    select id into v_free_plan_id
    from public.subscription_plans
    where plan_type = 'free';

    update public.subscriptions
    set status = 'expired',
        plan_id = v_free_plan_id
    where id = v_sub.id;

    select s.* into v_sub
    from public.subscriptions s
    where s.id = v_sub.id;
  end if;

  if v_sub.status = 'active'
     and v_sub.current_period_end is not null
     and v_sub.current_period_end < now() then

    select id into v_free_plan_id
    from public.subscription_plans
    where plan_type = 'free';

    update public.subscriptions
    set status = 'expired',
        plan_id = v_free_plan_id
    where id = v_sub.id;

    select s.* into v_sub
    from public.subscriptions s
    where s.id = v_sub.id;
  end if;

  return query
  select
    v_sub.id,
    v_sub.relationship_id,
    v_sub.status,
    sp.plan_type,
    sp.name,
    v_sub.trial_ends_at,
    v_sub.current_period_end,
    sp.max_debate_messages_per_room,
    sp.max_debate_rooms_per_month,
    sp.max_active_countdowns,
    sp.max_mood_edits_per_day,
    sp.can_customize_share_template,
    v_sub.trial_modal_seen,
    v_sub.has_used_trial,
    v_sub.expiry_warning_shown_at
  from public.subscription_plans sp
  where sp.id = v_sub.plan_id;
end;
$$;


ALTER FUNCTION "public"."get_my_subscription"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_qna_history"("p_limit" integer DEFAULT 20, "p_offset" integer DEFAULT 0) RETURNS TABLE("session_id" "uuid", "question_text" "text", "category" "public"."qna_category", "status" "public"."qna_session_status", "completed_at" timestamp with time zone, "created_at" timestamp with time zone)
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_relationship_id uuid;
begin
  select rm.relationship_id into v_relationship_id
  from public.relationship_members rm
  where rm.user_id = auth.uid()
  limit 1;

  if v_relationship_id is null then
    return;
  end if;

  return query
  select
    qs.id,
    q.question_text,
    qs.category,
    qs.status,
    qs.completed_at,
    qs.created_at
  from public.qna_sessions qs
  join public.qna_questions q on q.id = qs.question_id
  where qs.relationship_id = v_relationship_id
    and qs.status = 'completed'
  order by qs.completed_at desc
  limit p_limit offset p_offset;
end;
$$;


ALTER FUNCTION "public"."get_qna_history"("p_limit" integer, "p_offset" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_qna_session_detail"("p_session_id" "uuid") RETURNS TABLE("session_id" "uuid", "question_text" "text", "category" "public"."qna_category", "status" "public"."qna_session_status", "answer_a_user_id" "uuid", "answer_a_text" "text", "answer_a_submitted_at" timestamp with time zone, "answer_b_user_id" "uuid", "answer_b_text" "text", "answer_b_submitted_at" timestamp with time zone, "completed_at" timestamp with time zone, "created_at" timestamp with time zone)
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_relationship_id uuid;
begin
  select rm.relationship_id into v_relationship_id
  from public.relationship_members rm
  where rm.user_id = auth.uid()
  limit 1;

  if v_relationship_id is null then
    raise exception 'User is not part of any relationship';
  end if;

  return query
  select
    qs.id,
    q.question_text,
    qs.category,
    qs.status,
    case when qs.status = 'completed' then qs.answer_user_a_id else null end,
    case when qs.status = 'completed' then qs.answer_user_a_text else null end,
    case when qs.status = 'completed' then qs.answer_user_a_submitted_at else null end,
    case when qs.status = 'completed' then qs.answer_user_b_id else null end,
    case when qs.status = 'completed' then qs.answer_user_b_text else null end,
    case when qs.status = 'completed' then qs.answer_user_b_submitted_at else null end,
    qs.completed_at,
    qs.created_at
  from public.qna_sessions qs
  join public.qna_questions q on q.id = qs.question_id
  where qs.id = p_session_id
    and qs.relationship_id = v_relationship_id;
end;
$$;


ALTER FUNCTION "public"."get_qna_session_detail"("p_session_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_qna_sessions_created_today"() RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_relationship_id uuid;
  v_count integer;
begin
  select rm.relationship_id into v_relationship_id
  from public.relationship_members rm
  where rm.user_id = auth.uid()
  limit 1;

  if v_relationship_id is null then
    return 0;
  end if;

  select count(*)::integer into v_count
  from public.qna_sessions
  where relationship_id = v_relationship_id
    and created_at >= date_trunc('day', now());

  return v_count;
end;
$$;


ALTER FUNCTION "public"."get_qna_sessions_created_today"() OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."qna_questions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "category" "public"."qna_category" NOT NULL,
    "question_text" "text" NOT NULL,
    "is_active" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."qna_questions" OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_random_qna_question"("p_category" "public"."qna_category") RETURNS "public"."qna_questions"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_relationship_id uuid;
  v_row public.qna_questions;
begin
  select rm.relationship_id into v_relationship_id
  from public.relationship_members rm
  where rm.user_id = auth.uid()
  limit 1;

  if v_relationship_id is null then
    raise exception 'User is not part of any relationship';
  end if;

  -- cek dulu apakah sudah ada sesi pending aktif (tidak boleh mulai sesi baru)
  if exists (
    select 1 from public.qna_sessions
    where relationship_id = v_relationship_id
      and status = 'pending'
  ) then
    raise exception 'Ada sesi Q&A yang masih menunggu jawaban';
  end if;

  select q.* into v_row
  from public.qna_questions q
  where q.category = p_category
    and q.is_active = true
    and q.id not in (
      select qs.question_id
      from public.qna_sessions qs
      where qs.relationship_id = v_relationship_id
    )
  order by random()
  limit 1;

  if v_row.id is null then
    raise exception 'QNA_EXHAUSTED';
  end if;

  return v_row;
end;
$$;


ALTER FUNCTION "public"."get_random_qna_question"("p_category" "public"."qna_category") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_relationship_activities"("p_relationship_id" "uuid", "p_limit" integer DEFAULT 30, "p_before" timestamp with time zone DEFAULT NULL::timestamp with time zone) RETURNS "jsonb"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', a.id,
        'type', a.type,
        'metadata', a.metadata,
        'reference_id', a.reference_id,
        'created_at', a.created_at,
        'actor', jsonb_build_object(
          'id', p.id,
          'display_name', p.display_name,
          'username', p.username,
          'avatar_url', p.avatar_url
        )
      )
      order by a.created_at desc
    ),
    '[]'::jsonb
  )
  from public.activities a
  join public.profiles p
    on p.id = a.actor_id
  where a.relationship_id = p_relationship_id
    and (p_before is null or a.created_at < p_before)
    and a.relationship_id in (
      select relationship_id
      from public.relationship_members
      where user_id = auth.uid()
    )
  limit p_limit;
$$;


ALTER FUNCTION "public"."get_relationship_activities"("p_relationship_id" "uuid", "p_limit" integer, "p_before" timestamp with time zone) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_relationship_notes"("p_relationship_id" "uuid") RETURNS "jsonb"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', n.id,
        'relationship_id', n.relationship_id,
        'created_by', n.created_by,
        'last_edited_by', n.last_edited_by,
        'title', n.title,
        'content', n.content,
        'category', n.category,
        'is_favorite', n.is_favorite,
        'is_pinned', n.is_pinned,
        'created_at', n.created_at,
        'updated_at', n.updated_at,
        'creator', jsonb_build_object(
          'id', creator.id,
          'display_name', creator.display_name,
          'username', creator.username,
          'avatar_url', creator.avatar_url
        ),
        'editor', case
          when editor.id is null then null
          else jsonb_build_object(
            'id', editor.id,
            'display_name', editor.display_name,
            'username', editor.username,
            'avatar_url', editor.avatar_url
          )
        end,
        'checklist_items', (
          select coalesce(
            jsonb_agg(
              jsonb_build_object(
                'id', ci.id,
                'note_id', ci.note_id,
                'content', ci.content,
                'is_completed', ci.is_completed,
                'completed_by', ci.completed_by,
                'completed_at', ci.completed_at,
                'position', ci.position,
                'created_at', ci.created_at,
                'updated_at', ci.updated_at
              )
              order by ci.position
            ),
            '[]'::jsonb
          )
          from public.note_checklist_items ci
          where ci.note_id = n.id
        )
      )
      order by n.is_pinned desc, n.updated_at desc
    ),
    '[]'::jsonb
  )
  from public.notes n
  join public.profiles creator
    on creator.id = n.created_by
  left join public.profiles editor
    on editor.id = n.last_edited_by
  where n.relationship_id = p_relationship_id
    and n.relationship_id in (
      select relationship_id
      from public.relationship_members
      where user_id = auth.uid()
    );
$$;


ALTER FUNCTION "public"."get_relationship_notes"("p_relationship_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_unread_notification_count"() RETURNS integer
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  select count(*)::integer
  from public.notifications
  where recipient_id = auth.uid()
    and is_read = false;
$$;


ALTER FUNCTION "public"."get_unread_notification_count"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."handle_new_user"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
begin

  insert into public.profiles (
    id,
    username,
    display_name
  )
  values (
    new.id,
    new.raw_user_meta_data ->> 'username',
    new.raw_user_meta_data ->> 'display_name'
  );

  return new;

end;
$$;


ALTER FUNCTION "public"."handle_new_user"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."handle_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
begin
  new.updated_at = now();
  return new;
end;
$$;


ALTER FUNCTION "public"."handle_updated_at"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."is_current_user"("p_user_id" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  select p_user_id = auth.uid();
$$;


ALTER FUNCTION "public"."is_current_user"("p_user_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."is_relationship_member"("p_relationship_id" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  select exists (
    select 1
    from public.relationship_members rm
    where rm.relationship_id = p_relationship_id
      and rm.user_id = auth.uid()
  );
$$;


ALTER FUNCTION "public"."is_relationship_member"("p_relationship_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."join_relationship"("p_invite_code" "text") RETURNS "public"."relationships"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_relationship public.relationships;
begin

  -- User harus login
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;


  -- User tidak boleh sudah punya relationship
  if exists (
    select 1
    from public.relationship_members
    where user_id = auth.uid()
  ) then
    raise exception 'User already belongs to a relationship';
  end if;


  -- Cari relationship
  select *
  into v_relationship
  from public.relationships
  where invite_code = upper(trim(p_invite_code));


  if v_relationship.id is null then
    raise exception 'Invalid invite code';
  end if;


  -- Pastikan relationship belum penuh
  if (
    select count(*)
    from public.relationship_members
    where relationship_id = v_relationship.id
  ) >= 2 then
    raise exception 'This relationship already has two members';
  end if;


  -- Add current user
  insert into public.relationship_members (
    relationship_id,
    user_id
  )
  values (
    v_relationship.id,
    auth.uid()
  );


  return v_relationship;

end;
$$;


ALTER FUNCTION "public"."join_relationship"("p_invite_code" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."log_checkin_activity"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
begin
  if tg_op = 'INSERT' then
    insert into public.activities (
      relationship_id, actor_id, type, metadata, reference_id
    )
    values (
      new.relationship_id,
      new.user_id,
      'checkin_added',
      jsonb_build_object(
        'mood', new.mood,
        'energy', new.energy,
        'stress', new.stress
      ),
      new.id
    );

    return new;
  end if;

  if tg_op = 'UPDATE' then
    insert into public.activities (
      relationship_id, actor_id, type, metadata, reference_id
    )
    values (
      new.relationship_id,
      new.user_id,
      'checkin_updated',
      jsonb_build_object(
        'mood', new.mood,
        'energy', new.energy,
        'stress', new.stress
      ),
      new.id
    );

    return new;
  end if;

  return null;
end;
$$;


ALTER FUNCTION "public"."log_checkin_activity"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."log_checkin_history"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
begin
  insert into public.daily_checkin_history (
    checkin_id,
    relationship_id,
    user_id,
    checkin_date,
    mood,
    energy,
    stress,
    liked_today,
    disliked_today,
    needs_from_partner,
    note
  ) values (
    new.id,
    new.relationship_id,
    new.user_id,
    new.checkin_date,
    new.mood,
    new.energy,
    new.stress,
    new.liked_today,
    new.disliked_today,
    new.needs_from_partner,
    new.note
  );

  return new;
end;
$$;


ALTER FUNCTION "public"."log_checkin_history"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."log_checklist_activity"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_relationship_id uuid;
  v_goal_title text;
begin
  -- hanya proses kalau is_completed benar-benar berubah
  if new.is_completed = old.is_completed then
    return new;
  end if;

  select relationship_id, title
  into v_relationship_id, v_goal_title
  from public.goals
  where id = new.goal_id;

  if new.is_completed = true then
    insert into public.activities (
      relationship_id, actor_id, type, metadata, reference_id
    )
    values (
      v_relationship_id,
      coalesce(new.completed_by, auth.uid()),
      'checklist_completed',
      jsonb_build_object(
        'checklist_title', new.title,
        'goal_title', v_goal_title
      ),
      new.goal_id
    );
  else
    insert into public.activities (
      relationship_id, actor_id, type, metadata, reference_id
    )
    values (
      v_relationship_id,
      auth.uid(),
      'checklist_uncompleted',
      jsonb_build_object(
        'checklist_title', new.title,
        'goal_title', v_goal_title
      ),
      new.goal_id
    );
  end if;

  return new;
end;
$$;


ALTER FUNCTION "public"."log_checklist_activity"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."log_goal_activity"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
begin
  if tg_op = 'INSERT' then
    insert into public.activities (
      relationship_id, actor_id, type, metadata, reference_id
    )
    values (
      new.relationship_id,
      new.created_by,
      'goal_created',
      jsonb_build_object(
        'goal_title', new.title,
        'category', new.category,
        'target_amount', new.target_amount
      ),
      new.id
    );

    return new;
  end if;

  if tg_op = 'UPDATE' then
    insert into public.activities (
      relationship_id, actor_id, type, metadata, reference_id
    )
    values (
      new.relationship_id,
      new.created_by,
      'goal_updated',
      jsonb_build_object(
        'goal_title', new.title
      ),
      new.id
    );

    return new;
  end if;

  if tg_op = 'DELETE' then
    -- skip log kalau relationship lagi/udah dihapus (cascade)
    if exists (
      select 1 from public.relationships r
      where r.id = old.relationship_id
    ) then
      insert into public.activities (
        relationship_id, actor_id, type, metadata, reference_id
      )
      values (
        old.relationship_id,
        old.created_by,
        'goal_deleted',
        jsonb_build_object(
          'goal_title', old.title
        ),
        null
      );
    end if;

    return old;
  end if;

  return null;
end;
$$;


ALTER FUNCTION "public"."log_goal_activity"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."log_note_activity"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
begin
  if tg_op = 'INSERT' then
    insert into public.activities (
      relationship_id, actor_id, type, metadata, reference_id
    )
    values (
      new.relationship_id,
      new.created_by,
      'note_created',
      jsonb_build_object(
        'note_title', new.title
      ),
      new.id
    );

    return new;
  end if;

  if tg_op = 'UPDATE' then
    -- hindari log activity kalau cuma is_pinned/is_favorite yang berubah
    if new.title = old.title
       and coalesce(new.content, '') = coalesce(old.content, '') then
      return new;
    end if;

    insert into public.activities (
      relationship_id, actor_id, type, metadata, reference_id
    )
    values (
      new.relationship_id,
      coalesce(new.last_edited_by, auth.uid()),
      'note_updated',
      jsonb_build_object(
        'note_title', new.title
      ),
      new.id
    );

    return new;
  end if;

  if tg_op = 'DELETE' then
    -- skip log kalau relationship lagi/udah dihapus (cascade)
    if exists (
      select 1 from public.relationships r
      where r.id = old.relationship_id
    ) then
      insert into public.activities (
        relationship_id, actor_id, type, metadata, reference_id
      )
      values (
        old.relationship_id,
        old.last_edited_by,
        'note_deleted',
        jsonb_build_object(
          'note_title', old.title
        ),
        null
      );
    end if;

    return old;
  end if;

  return null;
end;
$$;


ALTER FUNCTION "public"."log_note_activity"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."log_plan_activity"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
begin
  if tg_op = 'INSERT' then
    insert into public.activities (
      relationship_id, actor_id, type, metadata, reference_id
    )
    values (
      new.relationship_id,
      new.created_by,
      'plan_created',
      jsonb_build_object(
        'plan_title', new.title,
        'event_date', new.event_date,
        'category', new.category
      ),
      new.id
    );

    return new;
  end if;

  if tg_op = 'UPDATE' then
    insert into public.activities (
      relationship_id, actor_id, type, metadata, reference_id
    )
    values (
      new.relationship_id,
      new.created_by,
      'plan_updated',
      jsonb_build_object(
        'plan_title', new.title,
        'event_date', new.event_date
      ),
      new.id
    );

    return new;
  end if;

  if tg_op = 'DELETE' then
    -- skip log kalau relationship lagi/udah dihapus (cascade)
    if exists (
      select 1 from public.relationships r
      where r.id = old.relationship_id
    ) then
      insert into public.activities (
        relationship_id, actor_id, type, metadata, reference_id
      )
      values (
        old.relationship_id,
        old.created_by,
        'plan_deleted',
        jsonb_build_object(
          'plan_title', old.title,
          'event_date', old.event_date
        ),
        null
      );
    end if;

    return old;
  end if;

  return null;
end;
$$;


ALTER FUNCTION "public"."log_plan_activity"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."log_saving_activity"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_goal_title text;
begin
  select title into v_goal_title
  from public.goals
  where id = coalesce(new.goal_id, old.goal_id);

  if tg_op = 'INSERT' then
    insert into public.activities (
      relationship_id, actor_id, type, metadata, reference_id
    )
    values (
      new.relationship_id,
      new.user_id,
      'saving_added',
      jsonb_build_object(
        'goal_title', v_goal_title,
        'amount', new.amount,
        'note', new.note
      ),
      new.goal_id
    );

    return new;
  end if;

  if tg_op = 'DELETE' then
    -- skip log kalau relationship lagi/udah dihapus (cascade)
    if exists (
      select 1 from public.relationships r
      where r.id = old.relationship_id
    ) then
      insert into public.activities (
        relationship_id, actor_id, type, metadata, reference_id
      )
      values (
        old.relationship_id,
        old.user_id,
        'saving_deleted',
        jsonb_build_object(
          'goal_title', v_goal_title,
          'amount', old.amount
        ),
        old.goal_id
      );
    end if;

    return old;
  end if;

  return null;
end;
$$;


ALTER FUNCTION "public"."log_saving_activity"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."mark_expiry_warning_shown"() RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_relationship_id uuid;
begin
  select rm.relationship_id into v_relationship_id
  from public.relationship_members rm
  where rm.user_id = auth.uid()
  limit 1;

  if v_relationship_id is null then
    return;
  end if;

  update public.subscriptions
  set expiry_warning_shown_at = now()
  where relationship_id = v_relationship_id;
end;
$$;


ALTER FUNCTION "public"."mark_expiry_warning_shown"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."mark_notification_read"("p_notification_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
begin
  update public.notifications
  set is_read = true
  where id = p_notification_id
    and recipient_id = auth.uid();
end;
$$;


ALTER FUNCTION "public"."mark_notification_read"("p_notification_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."mark_trial_modal_seen"() RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_relationship_id uuid;
begin
  select rm.relationship_id into v_relationship_id
  from public.relationship_members rm
  where rm.user_id = auth.uid()
  limit 1;

  if v_relationship_id is null then
    return;
  end if;

  update public.subscriptions
  set trial_modal_seen = true
  where relationship_id = v_relationship_id;
end;
$$;


ALTER FUNCTION "public"."mark_trial_modal_seen"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."next_draw_round"("p_session_id" "uuid") RETURNS TABLE("round_id" "uuid")
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
#variable_conflict use_column
declare
  v_session public.draw_sessions;
  v_last public.draw_rounds;
  v_next_drawer uuid;
  v_new uuid;
begin
  select * into v_session from public.draw_sessions where id = p_session_id for update;

  if v_session.id is null then raise exception 'Session not found'; end if;
  if not public.is_relationship_member(v_session.relationship_id) then raise exception 'Unauthorized'; end if;
  if v_session.status <> 'active' then raise exception 'Session already ended'; end if;

  select * into v_last from public.draw_rounds
  where session_id = p_session_id order by round_number desc limit 1;

  perform public._expire_draw_round_if_due(v_last.id);
  select * into v_last from public.draw_rounds where id = v_last.id;

  -- ronde terakhir belum selesai -> kembalikan yang ada
  if v_last.status in ('choosing', 'drawing') then
    return query select v_last.id;
    return;
  end if;

  select rm.user_id into v_next_drawer
  from public.relationship_members rm
  where rm.relationship_id = v_session.relationship_id and rm.user_id <> v_last.drawer_id
  limit 1;

  insert into public.draw_rounds (session_id, relationship_id, drawer_id, round_number, choice_word_ids)
  values (
    p_session_id, v_session.relationship_id, v_next_drawer,
    v_last.round_number + 1, public._pick_draw_choices(v_session.relationship_id)
  )
  returning id into v_new;

  return query select v_new;
end;
$$;


ALTER FUNCTION "public"."next_draw_round"("p_session_id" "uuid") OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."qna_sessions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "relationship_id" "uuid" NOT NULL,
    "question_id" "uuid" NOT NULL,
    "category" "public"."qna_category" NOT NULL,
    "initiated_by" "uuid" NOT NULL,
    "status" "public"."qna_session_status" DEFAULT 'pending'::"public"."qna_session_status" NOT NULL,
    "answer_user_a_id" "uuid",
    "answer_user_a_text" "text",
    "answer_user_a_submitted_at" timestamp with time zone,
    "answer_user_b_id" "uuid",
    "answer_user_b_text" "text",
    "answer_user_b_submitted_at" timestamp with time zone,
    "completed_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."qna_sessions" OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."reroll_qna_question"("p_session_id" "uuid") RETURNS "public"."qna_sessions"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_relationship_id uuid;
  v_session record;
  v_new_question record;
  v_row public.qna_sessions;
begin
  select rm.relationship_id into v_relationship_id
  from public.relationship_members rm
  where rm.user_id = auth.uid()
  limit 1;

  if v_relationship_id is null then
    raise exception 'User is not part of any relationship';
  end if;

  select * into v_session
  from public.qna_sessions
  where id = p_session_id
    and relationship_id = v_relationship_id;

  if v_session.id is null then
    raise exception 'Session not found';
  end if;

  if v_session.status != 'pending' then
    raise exception 'Hanya sesi pending yang bisa di-reroll';
  end if;

  -- cegah reroll kalau SIAPAPUN (termasuk partner) sudah menjawab
  if v_session.answer_user_a_text is not null or v_session.answer_user_b_text is not null then
    raise exception 'Tidak bisa reroll, sudah ada jawaban yang masuk';
  end if;

  -- cari pertanyaan baru di kategori yang sama, exclude yang sudah pernah di riwayat
  select q.* into v_new_question
  from public.qna_questions q
  where q.category = v_session.category
    and q.is_active = true
    and q.id != v_session.question_id
    and q.id not in (
      select qs.question_id
      from public.qna_sessions qs
      where qs.relationship_id = v_relationship_id
    )
  order by random()
  limit 1;

  if v_new_question.id is null then
    raise exception 'QNA_EXHAUSTED';
  end if;

  update public.qna_sessions
  set question_id = v_new_question.id
  where id = p_session_id
  returning * into v_row;

  return v_row;
end;
$$;


ALTER FUNCTION "public"."reroll_qna_question"("p_session_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."resolve_debate"("p_debate_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_user_message_count integer;
begin
  select count(*) into v_user_message_count
  from public.debate_messages
  where debate_id = p_debate_id
    and role = 'user';

  if v_user_message_count = 0 then
    raise exception 'Tidak bisa menyelesaikan diskusi tanpa ada pesan';
  end if;

  update public.debates
  set status = 'pending_verdict'
  where id = p_debate_id
    and status = 'active'
    and relationship_id in (
      select relationship_id
      from public.relationship_members
      where user_id = auth.uid()
    );
end;
$$;


ALTER FUNCTION "public"."resolve_debate"("p_debate_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."set_screen_time_icon_theme"("p_theme" "text") RETURNS "public"."screen_time_tracking"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_relationship_id uuid;
  v_row public.screen_time_tracking;
begin
  if p_theme not in ('flame', 'heart', 'star', 'moon') then
    raise exception 'Invalid theme';
  end if;

  select rm.relationship_id into v_relationship_id
  from public.relationship_members rm
  where rm.user_id = auth.uid()
  limit 1;

  if v_relationship_id is null then
    raise exception 'User is not part of any relationship';
  end if;

  update public.screen_time_tracking
  set icon_theme = p_theme
  where relationship_id = v_relationship_id
  returning * into v_row;

  return v_row;
end;
$$;


ALTER FUNCTION "public"."set_screen_time_icon_theme"("p_theme" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."set_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
begin
  new.updated_at = now();
  return new;
end;
$$;


ALTER FUNCTION "public"."set_updated_at"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."start_draw_session"() RETURNS TABLE("session_id" "uuid")
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
#variable_conflict use_column
declare
  v_rel uuid;
  v_existing uuid;
  v_new uuid;
begin
  select rm.relationship_id into v_rel
  from public.relationship_members rm where rm.user_id = auth.uid() limit 1;

  if v_rel is null then raise exception 'User is not part of any relationship'; end if;

  if (select count(*) from public.relationship_members rm where rm.relationship_id = v_rel) < 2 then
    raise exception 'PARTNER_REQUIRED';
  end if;

  select s.id into v_existing
  from public.draw_sessions s where s.relationship_id = v_rel and s.status = 'active';

  if v_existing is not null then
    return query select v_existing;
    return;
  end if;

  insert into public.draw_sessions (relationship_id, started_by)
  values (v_rel, auth.uid())
  returning id into v_new;

  -- bisa melempar ALL_WORDS_SOLVED, transaksi ikut batal
  insert into public.draw_rounds (session_id, relationship_id, drawer_id, round_number, choice_word_ids)
  values (v_new, v_rel, auth.uid(), 1, public._pick_draw_choices(v_rel));

  return query select v_new;
end;
$$;


ALTER FUNCTION "public"."start_draw_session"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."start_qna_session"("p_question_id" "uuid") RETURNS "public"."qna_sessions"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_relationship_id uuid;
  v_category public.qna_category;
  v_row public.qna_sessions;
begin
  select rm.relationship_id into v_relationship_id
  from public.relationship_members rm
  where rm.user_id = auth.uid()
  limit 1;

  if v_relationship_id is null then
    raise exception 'User is not part of any relationship';
  end if;

  select category into v_category
  from public.qna_questions
  where id = p_question_id;

  if v_category is null then
    raise exception 'Question not found';
  end if;

  insert into public.qna_sessions (
    relationship_id,
    question_id,
    category,
    initiated_by
  ) values (
    v_relationship_id,
    p_question_id,
    v_category,
    auth.uid()
  )
  returning * into v_row;

  return v_row;
end;
$$;


ALTER FUNCTION "public"."start_qna_session"("p_question_id" "uuid") OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."subscriptions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "relationship_id" "uuid" NOT NULL,
    "plan_id" "uuid" NOT NULL,
    "status" "public"."subscription_status" DEFAULT 'trialing'::"public"."subscription_status" NOT NULL,
    "trial_ends_at" timestamp with time zone,
    "current_period_end" timestamp with time zone,
    "payment_provider" "text",
    "payment_reference" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "trial_modal_seen" boolean DEFAULT false NOT NULL,
    "has_used_trial" boolean DEFAULT false NOT NULL,
    "expiry_warning_shown_at" timestamp with time zone
);


ALTER TABLE "public"."subscriptions" OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."start_trial_manual"() RETURNS "public"."subscriptions"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_relationship_id uuid;
  v_plus_plan_id uuid;
  v_current_sub record;
  v_row public.subscriptions;
begin
  select rm.relationship_id into v_relationship_id
  from public.relationship_members rm
  where rm.user_id = auth.uid()
  limit 1;

  if v_relationship_id is null then
    raise exception 'User is not part of any relationship';
  end if;

  select s.*, sp.plan_type as current_plan_type
  into v_current_sub
  from public.subscriptions s
  join public.subscription_plans sp on sp.id = s.plan_id
  where s.relationship_id = v_relationship_id;

  if v_current_sub.has_used_trial then
    raise exception 'Trial sudah pernah digunakan sebelumnya';
  end if;

  if v_current_sub.status = 'active' and v_current_sub.current_plan_type in ('plus', 'pro') then
    raise exception 'Subscription berbayar sedang aktif';
  end if;

  select id into v_plus_plan_id
  from public.subscription_plans
  where plan_type = 'plus';

  update public.subscriptions
  set plan_id = v_plus_plan_id,
      status = 'trialing',
      trial_ends_at = now() + interval '3 days',
      trial_modal_seen = true,
      has_used_trial = true
  where relationship_id = v_relationship_id
  returning * into v_row;

  return v_row;
end;
$$;


ALTER FUNCTION "public"."start_trial_manual"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."submit_draw_guess"("p_round_id" "uuid", "p_guess" "text") RETURNS "text"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_round public.draw_rounds;
  v_norm text;
  v_word text;
  v_correct boolean;
begin
  select * into v_round from public.draw_rounds where id = p_round_id for update;

  if v_round.id is null then raise exception 'Round not found'; end if;
  if not public.is_relationship_member(v_round.relationship_id) then raise exception 'Unauthorized'; end if;
  if v_round.drawer_id = auth.uid() then raise exception 'The drawer cannot guess'; end if;

  if v_round.status <> 'drawing' then return 'closed'; end if;

  if now() > v_round.ends_at then
    update public.draw_rounds set status = 'timeout', ended_at = now() where id = p_round_id;
    return 'timeout';
  end if;

  v_norm := lower(trim(regexp_replace(coalesce(p_guess, ''), '\s+', ' ', 'g')));
  if v_norm = '' then raise exception 'Guess cannot be empty'; end if;
  if length(v_norm) > 100 then raise exception 'Guess too long'; end if;

  select lower(trim(regexp_replace(w.word, '\s+', ' ', 'g'))) into v_word
  from public.draw_words w where w.id = v_round.word_id;

  v_correct := (v_norm = v_word);

  insert into public.draw_guesses (round_id, relationship_id, user_id, guess_text, is_correct)
  values (p_round_id, v_round.relationship_id, auth.uid(), trim(p_guess), v_correct);

  if v_correct then
    update public.draw_rounds
    set status = 'guessed', guessed_by = auth.uid(), ended_at = now()
    where id = p_round_id;

    insert into public.draw_solved_words (relationship_id, word_id, round_id)
    values (v_round.relationship_id, v_round.word_id, p_round_id)
    on conflict (relationship_id, word_id) do nothing;

    insert into public.relationship_chemistry (relationship_id, total_points, correct_count)
    values (v_round.relationship_id, 20, 1)
    on conflict (relationship_id) do update
    set total_points = public.relationship_chemistry.total_points + 20,
        correct_count = public.relationship_chemistry.correct_count + 1,
        updated_at = now();

    return 'correct';
  end if;

  return 'wrong';
end;
$$;


ALTER FUNCTION "public"."submit_draw_guess"("p_round_id" "uuid", "p_guess" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."submit_qna_answer"("p_session_id" "uuid", "p_answer_text" "text") RETURNS "public"."qna_sessions"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_current_user_id uuid := auth.uid();
  v_session record;
  v_slot text;
  v_row public.qna_sessions;
begin
  if trim(p_answer_text) = '' then
    raise exception 'Jawaban tidak boleh kosong';
  end if;

  select * into v_session
  from public.qna_sessions
  where id = p_session_id;

  if v_session.id is null then
    raise exception 'Session not found';
  end if;

  if v_session.status = 'completed' then
    raise exception 'Sesi ini sudah selesai';
  end if;

  if not exists (
    select 1 from public.relationship_members rm
    where rm.relationship_id = v_session.relationship_id
      and rm.user_id = v_current_user_id
  ) then
    raise exception 'Unauthorized';
  end if;

  -- tentukan slot mana yang dipakai user ini
  select
    case
      when answer_user_a_id = v_current_user_id then 'a'
      when answer_user_b_id = v_current_user_id then 'b'
      when answer_user_a_id is null then 'a'
      when answer_user_b_id is null then 'b'
      else null
    end
  into v_slot
  from public.qna_sessions
  where id = p_session_id;

  if v_slot is null then
    raise exception 'Kedua slot jawaban sudah terisi oleh user lain';
  end if;

  if v_slot = 'a' then
    if v_session.answer_user_a_id is not null and v_session.answer_user_a_id != v_current_user_id then
      raise exception 'Slot sudah terisi oleh user lain';
    end if;

    update public.qna_sessions
    set answer_user_a_id = v_current_user_id,
        answer_user_a_text = trim(p_answer_text),
        answer_user_a_submitted_at = now()
    where id = p_session_id;
  else
    if v_session.answer_user_b_id is not null and v_session.answer_user_b_id != v_current_user_id then
      raise exception 'Slot sudah terisi oleh user lain';
    end if;

    update public.qna_sessions
    set answer_user_b_id = v_current_user_id,
        answer_user_b_text = trim(p_answer_text),
        answer_user_b_submitted_at = now()
    where id = p_session_id;
  end if;

  -- cek apakah kedua slot sudah terisi, kalau iya auto-complete
  select * into v_row
  from public.qna_sessions
  where id = p_session_id;

  if v_row.answer_user_a_text is not null and v_row.answer_user_b_text is not null then
    update public.qna_sessions
    set status = 'completed',
        completed_at = now()
    where id = p_session_id
    returning * into v_row;

    -- kirim notifikasi ke partner bahwa Q&A sudah completed
    insert into public.notifications (relationship_id, recipient_id, type, title, body, reference_id, reference_type)
    select
      v_row.relationship_id,
      rm.user_id,
      'qna_completed',
      'Q&A Selesai!',
      'Kalian berdua sudah menjawab. Lihat jawaban masing-masing sekarang.',
      v_row.id,
      'qna_session'
    from public.relationship_members rm
    where rm.relationship_id = v_row.relationship_id;

  else
    -- kirim notifikasi ke partner bahwa ada Q&A menunggu jawaban
    insert into public.notifications (relationship_id, recipient_id, type, title, body, reference_id, reference_type)
    select
      v_row.relationship_id,
      rm.user_id,
      'qna_waiting_answer',
      'Pasanganmu Menunggu!',
      'Pasanganmu sudah menjawab pertanyaan Q&A. Giliran kamu menjawab sekarang.',
      v_row.id,
      'qna_session'
    from public.relationship_members rm
    where rm.relationship_id = v_row.relationship_id
      and rm.user_id != v_current_user_id;
  end if;

  return v_row;
end;
$$;


ALTER FUNCTION "public"."submit_qna_answer"("p_session_id" "uuid", "p_answer_text" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_relationship"("p_relationship_name" "text", "p_started_at" "date" DEFAULT NULL::"date") RETURNS "public"."relationships"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_relationship_id uuid;
  v_row public.relationships;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  select rm.relationship_id into v_relationship_id
  from public.relationship_members rm
  where rm.user_id = auth.uid()
  limit 1;

  if v_relationship_id is null then
    raise exception 'User is not part of any relationship';
  end if;

  if trim(p_relationship_name) = '' then
    raise exception 'Relationship name cannot be empty';
  end if;

  update public.relationships
  set relationship_name = trim(p_relationship_name),
      started_at = p_started_at,
      updated_at = now()
  where id = v_relationship_id
  returning * into v_row;

  return v_row;
end;
$$;


ALTER FUNCTION "public"."update_relationship"("p_relationship_name" "text", "p_started_at" "date") OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."activities" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "relationship_id" "uuid" NOT NULL,
    "actor_id" "uuid" NOT NULL,
    "type" "public"."activity_type" NOT NULL,
    "metadata" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "reference_id" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."activities" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."ai_assistant_conversations" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "relationship_id" "uuid" NOT NULL,
    "title" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."ai_assistant_conversations" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."ai_assistant_messages" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "conversation_id" "uuid" NOT NULL,
    "role" "public"."ai_assistant_message_role" NOT NULL,
    "content" "text" NOT NULL,
    "tools_used" "text"[],
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."ai_assistant_messages" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."daily_checkin_history" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "checkin_id" "uuid" NOT NULL,
    "relationship_id" "uuid" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "checkin_date" "date" NOT NULL,
    "mood" "public"."mood_type" NOT NULL,
    "energy" integer NOT NULL,
    "stress" integer NOT NULL,
    "liked_today" "text",
    "disliked_today" "text",
    "needs_from_partner" "text",
    "note" "text",
    "changed_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."daily_checkin_history" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."daily_checkins" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "relationship_id" "uuid" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "checkin_date" "date" DEFAULT CURRENT_DATE NOT NULL,
    "mood" "public"."mood_type" NOT NULL,
    "energy" integer NOT NULL,
    "stress" integer NOT NULL,
    "liked_today" "text",
    "disliked_today" "text",
    "needs_from_partner" "text",
    "note" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "daily_checkins_energy_range" CHECK ((("energy" >= 1) AND ("energy" <= 10))),
    CONSTRAINT "daily_checkins_stress_range" CHECK ((("stress" >= 1) AND ("stress" <= 10)))
);


ALTER TABLE "public"."daily_checkins" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."debate_messages" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "debate_id" "uuid" NOT NULL,
    "sender_id" "uuid",
    "role" "public"."debate_message_role" DEFAULT 'user'::"public"."debate_message_role" NOT NULL,
    "content" "text" NOT NULL,
    "ai_analysis" "jsonb",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "is_final_verdict" boolean DEFAULT false NOT NULL,
    "ai_provider" "text"
);

ALTER TABLE ONLY "public"."debate_messages" REPLICA IDENTITY FULL;


ALTER TABLE "public"."debate_messages" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."debates" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "relationship_id" "uuid" NOT NULL,
    "created_by" "uuid" NOT NULL,
    "title" "text" NOT NULL,
    "status" "public"."debate_status" DEFAULT 'active'::"public"."debate_status" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "max_messages" integer DEFAULT 20 NOT NULL,
    "resolved_at" timestamp with time zone,
    "ai_processing_requested_by" "uuid",
    "ai_processing_started_at" timestamp with time zone,
    "ai_persona" "public"."ai_persona" DEFAULT 'formal'::"public"."ai_persona" NOT NULL
);

ALTER TABLE ONLY "public"."debates" REPLICA IDENTITY FULL;


ALTER TABLE "public"."debates" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."draw_guesses" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "round_id" "uuid" NOT NULL,
    "relationship_id" "uuid" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "guess_text" "text" NOT NULL,
    "is_correct" boolean DEFAULT false NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."draw_guesses" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."draw_rounds" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "session_id" "uuid" NOT NULL,
    "relationship_id" "uuid" NOT NULL,
    "drawer_id" "uuid" NOT NULL,
    "round_number" integer NOT NULL,
    "choice_word_ids" "uuid"[] NOT NULL,
    "word_id" "uuid",
    "status" "public"."draw_round_status" DEFAULT 'choosing'::"public"."draw_round_status" NOT NULL,
    "started_at" timestamp with time zone,
    "ends_at" timestamp with time zone,
    "guessed_by" "uuid",
    "ended_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."draw_rounds" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."draw_sessions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "relationship_id" "uuid" NOT NULL,
    "started_by" "uuid" NOT NULL,
    "status" "public"."draw_session_status" DEFAULT 'active'::"public"."draw_session_status" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "ended_at" timestamp with time zone
);


ALTER TABLE "public"."draw_sessions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."draw_solved_words" (
    "relationship_id" "uuid" NOT NULL,
    "word_id" "uuid" NOT NULL,
    "round_id" "uuid",
    "solved_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."draw_solved_words" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."draw_words" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "word" "text" NOT NULL,
    "difficulty" "public"."draw_difficulty" DEFAULT 'medium'::"public"."draw_difficulty" NOT NULL,
    "is_active" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."draw_words" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."goal_checklists" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "goal_id" "uuid" NOT NULL,
    "title" "text" NOT NULL,
    "is_completed" boolean DEFAULT false NOT NULL,
    "completed_by" "uuid",
    "completed_at" timestamp with time zone,
    "position" integer DEFAULT 0 NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."goal_checklists" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."goal_contributions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "goal_id" "uuid" NOT NULL,
    "contributed_by" "uuid" NOT NULL,
    "amount" numeric(15,2) NOT NULL,
    "note" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "goal_contributions_amount_positive" CHECK (("amount" > (0)::numeric))
);


ALTER TABLE "public"."goal_contributions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."goals" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "relationship_id" "uuid" NOT NULL,
    "created_by" "uuid" NOT NULL,
    "title" "text" NOT NULL,
    "description" "text",
    "category" "public"."goal_category" DEFAULT 'other'::"public"."goal_category" NOT NULL,
    "target_amount" numeric(15,2),
    "deadline" "date",
    "cover_image_url" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "goals_target_amount_positive" CHECK ((("target_amount" IS NULL) OR ("target_amount" > (0)::numeric)))
);


ALTER TABLE "public"."goals" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."meetup_countdowns" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "relationship_id" "uuid" NOT NULL,
    "title" "text" NOT NULL,
    "description" "text",
    "location" "text",
    "meetup_date" timestamp with time zone NOT NULL,
    "is_completed" boolean DEFAULT false NOT NULL,
    "completed_at" timestamp with time zone,
    "created_by" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "location_user_a_id" "uuid",
    "location_user_a_text" "text",
    "location_user_b_id" "uuid",
    "location_user_b_text" "text",
    "distance_km" numeric
);


ALTER TABLE "public"."meetup_countdowns" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."note_checklist_items" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "note_id" "uuid" NOT NULL,
    "content" "text" NOT NULL,
    "is_completed" boolean DEFAULT false NOT NULL,
    "completed_by" "uuid",
    "completed_at" timestamp with time zone,
    "position" integer DEFAULT 0 NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."note_checklist_items" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."notes" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "relationship_id" "uuid" NOT NULL,
    "created_by" "uuid" NOT NULL,
    "last_edited_by" "uuid",
    "title" "text" NOT NULL,
    "content" "text",
    "category" "text",
    "is_favorite" boolean DEFAULT false NOT NULL,
    "is_pinned" boolean DEFAULT false NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."notes" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."planner_events" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "relationship_id" "uuid" NOT NULL,
    "created_by" "uuid" NOT NULL,
    "title" "text" NOT NULL,
    "description" "text",
    "event_date" "date" NOT NULL,
    "start_time" time without time zone,
    "end_time" time without time zone,
    "category" "public"."planner_event_category" DEFAULT 'relationship'::"public"."planner_event_category" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "is_all_day" boolean,
    CONSTRAINT "planner_events_time_range" CHECK ((("start_time" IS NULL) OR ("end_time" IS NULL) OR ("end_time" > "start_time")))
);


ALTER TABLE "public"."planner_events" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."profiles" (
    "id" "uuid" NOT NULL,
    "username" "text",
    "display_name" "text",
    "avatar_url" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."profiles" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."relationship_chemistry" (
    "relationship_id" "uuid" NOT NULL,
    "total_points" bigint DEFAULT 0 NOT NULL,
    "correct_count" integer DEFAULT 0 NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "relationship_chemistry_correct_count_check" CHECK (("correct_count" >= 0)),
    CONSTRAINT "relationship_chemistry_total_points_check" CHECK (("total_points" >= 0))
);


ALTER TABLE "public"."relationship_chemistry" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."relationship_members" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "relationship_id" "uuid" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "joined_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."relationship_members" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."savings" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "relationship_id" "uuid" NOT NULL,
    "goal_id" "uuid" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "amount" numeric(15,2) NOT NULL,
    "note" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "savings_amount_positive" CHECK (("amount" > (0)::numeric))
);


ALTER TABLE "public"."savings" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."share_template_preferences" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "relationship_id" "uuid" NOT NULL,
    "template_mode" "text" DEFAULT 'preset'::"text" NOT NULL,
    "preset_id" "text" DEFAULT 'sunset'::"text" NOT NULL,
    "custom_color_from" "text",
    "custom_color_via" "text",
    "custom_color_to" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "share_template_preferences_template_mode_check" CHECK (("template_mode" = ANY (ARRAY['preset'::"text", 'custom'::"text"])))
);


ALTER TABLE "public"."share_template_preferences" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."subscription_plans" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "plan_type" "public"."subscription_plan_type" NOT NULL,
    "name" "text" NOT NULL,
    "price_monthly" numeric(15,2) DEFAULT 0 NOT NULL,
    "max_debate_messages_per_room" integer,
    "max_active_countdowns" integer,
    "max_mood_edits_per_day" integer,
    "can_customize_share_template" boolean DEFAULT false NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "max_debate_rooms_per_month" integer
);


ALTER TABLE "public"."subscription_plans" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."wrapped_preferences" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "relationship_id" "uuid" NOT NULL,
    "template_id" "text" DEFAULT 'soft'::"text" NOT NULL,
    "show_mood" boolean DEFAULT true NOT NULL,
    "show_meetup" boolean DEFAULT true NOT NULL,
    "show_goals" boolean DEFAULT true NOT NULL,
    "custom_color_primary" "text",
    "custom_color_secondary" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "show_screen_time" boolean DEFAULT true NOT NULL,
    CONSTRAINT "wrapped_preferences_template_id_check" CHECK (("template_id" = ANY (ARRAY['soft'::"text", 'bold'::"text", 'noir'::"text", 'bloom'::"text", 'night'::"text", 'minimal'::"text"])))
);


ALTER TABLE "public"."wrapped_preferences" OWNER TO "postgres";


ALTER TABLE ONLY "public"."activities"
    ADD CONSTRAINT "activities_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."ai_assistant_conversations"
    ADD CONSTRAINT "ai_assistant_conversations_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."ai_assistant_messages"
    ADD CONSTRAINT "ai_assistant_messages_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."daily_checkin_history"
    ADD CONSTRAINT "daily_checkin_history_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."daily_checkins"
    ADD CONSTRAINT "daily_checkins_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."daily_checkins"
    ADD CONSTRAINT "daily_checkins_user_id_checkin_date_key" UNIQUE ("user_id", "checkin_date");



ALTER TABLE ONLY "public"."debate_messages"
    ADD CONSTRAINT "debate_messages_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."debates"
    ADD CONSTRAINT "debates_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."draw_guesses"
    ADD CONSTRAINT "draw_guesses_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."draw_rounds"
    ADD CONSTRAINT "draw_rounds_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."draw_rounds"
    ADD CONSTRAINT "draw_rounds_session_id_round_number_key" UNIQUE ("session_id", "round_number");



ALTER TABLE ONLY "public"."draw_sessions"
    ADD CONSTRAINT "draw_sessions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."draw_solved_words"
    ADD CONSTRAINT "draw_solved_words_pkey" PRIMARY KEY ("relationship_id", "word_id");



ALTER TABLE ONLY "public"."draw_words"
    ADD CONSTRAINT "draw_words_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."goal_checklists"
    ADD CONSTRAINT "goal_checklists_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."goal_contributions"
    ADD CONSTRAINT "goal_contributions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."goals"
    ADD CONSTRAINT "goals_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."meetup_countdowns"
    ADD CONSTRAINT "meetup_countdowns_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."note_checklist_items"
    ADD CONSTRAINT "note_checklist_items_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."notes"
    ADD CONSTRAINT "notes_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."notifications"
    ADD CONSTRAINT "notifications_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."payments"
    ADD CONSTRAINT "payments_order_id_key" UNIQUE ("order_id");



ALTER TABLE ONLY "public"."payments"
    ADD CONSTRAINT "payments_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."planner_events"
    ADD CONSTRAINT "planner_events_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_username_key" UNIQUE ("username");



ALTER TABLE ONLY "public"."qna_questions"
    ADD CONSTRAINT "qna_questions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."qna_sessions"
    ADD CONSTRAINT "qna_sessions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."relationship_chemistry"
    ADD CONSTRAINT "relationship_chemistry_pkey" PRIMARY KEY ("relationship_id");



ALTER TABLE ONLY "public"."relationship_members"
    ADD CONSTRAINT "relationship_members_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."relationship_members"
    ADD CONSTRAINT "relationship_members_relationship_id_user_id_key" UNIQUE ("relationship_id", "user_id");



ALTER TABLE ONLY "public"."relationship_members"
    ADD CONSTRAINT "relationship_members_user_id_key" UNIQUE ("user_id");



ALTER TABLE ONLY "public"."relationships"
    ADD CONSTRAINT "relationships_invite_code_key" UNIQUE ("invite_code");



ALTER TABLE ONLY "public"."relationships"
    ADD CONSTRAINT "relationships_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."savings"
    ADD CONSTRAINT "savings_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."screen_time_tracking"
    ADD CONSTRAINT "screen_time_tracking_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."screen_time_tracking"
    ADD CONSTRAINT "screen_time_tracking_relationship_id_key" UNIQUE ("relationship_id");



ALTER TABLE ONLY "public"."share_template_preferences"
    ADD CONSTRAINT "share_template_preferences_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."share_template_preferences"
    ADD CONSTRAINT "share_template_preferences_relationship_id_key" UNIQUE ("relationship_id");



ALTER TABLE ONLY "public"."subscription_plans"
    ADD CONSTRAINT "subscription_plans_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."subscription_plans"
    ADD CONSTRAINT "subscription_plans_plan_type_key" UNIQUE ("plan_type");



ALTER TABLE ONLY "public"."subscriptions"
    ADD CONSTRAINT "subscriptions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."subscriptions"
    ADD CONSTRAINT "subscriptions_relationship_id_key" UNIQUE ("relationship_id");



ALTER TABLE ONLY "public"."wrapped_preferences"
    ADD CONSTRAINT "wrapped_preferences_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."wrapped_preferences"
    ADD CONSTRAINT "wrapped_preferences_relationship_id_key" UNIQUE ("relationship_id");



CREATE INDEX "activities_relationship_id_created_at_idx" ON "public"."activities" USING "btree" ("relationship_id", "created_at" DESC);



CREATE INDEX "debate_messages_debate_id_created_at_idx" ON "public"."debate_messages" USING "btree" ("debate_id", "created_at");



CREATE UNIQUE INDEX "debate_messages_one_final_verdict_idx" ON "public"."debate_messages" USING "btree" ("debate_id") WHERE ("is_final_verdict" = true);



CREATE INDEX "debates_relationship_id_idx" ON "public"."debates" USING "btree" ("relationship_id", "created_at" DESC);



CREATE INDEX "goal_contributions_contributed_by_idx" ON "public"."goal_contributions" USING "btree" ("contributed_by");



CREATE INDEX "goal_contributions_goal_id_idx" ON "public"."goal_contributions" USING "btree" ("goal_id");



CREATE INDEX "idx_ai_assistant_conversations_user" ON "public"."ai_assistant_conversations" USING "btree" ("user_id", "updated_at" DESC);



CREATE INDEX "idx_ai_assistant_messages_conversation" ON "public"."ai_assistant_messages" USING "btree" ("conversation_id", "created_at");



CREATE INDEX "idx_checkin_history_checkin_id" ON "public"."daily_checkin_history" USING "btree" ("checkin_id");



CREATE INDEX "idx_checkin_history_user_date" ON "public"."daily_checkin_history" USING "btree" ("user_id", "checkin_date");



CREATE INDEX "idx_daily_checkins_date" ON "public"."daily_checkins" USING "btree" ("checkin_date");



CREATE INDEX "idx_daily_checkins_relationship_id" ON "public"."daily_checkins" USING "btree" ("relationship_id");



CREATE INDEX "idx_daily_checkins_user_id" ON "public"."daily_checkins" USING "btree" ("user_id");



CREATE INDEX "idx_draw_guesses_round" ON "public"."draw_guesses" USING "btree" ("round_id", "created_at");



CREATE INDEX "idx_draw_rounds_session" ON "public"."draw_rounds" USING "btree" ("session_id", "round_number" DESC);



CREATE UNIQUE INDEX "idx_draw_sessions_one_active" ON "public"."draw_sessions" USING "btree" ("relationship_id") WHERE ("status" = 'active'::"public"."draw_session_status");



CREATE UNIQUE INDEX "idx_draw_words_word_unique" ON "public"."draw_words" USING "btree" ("lower"(TRIM(BOTH FROM "word")));



CREATE INDEX "idx_goal_checklists_goal_id" ON "public"."goal_checklists" USING "btree" ("goal_id");



CREATE INDEX "idx_goals_relationship_id" ON "public"."goals" USING "btree" ("relationship_id");



CREATE INDEX "idx_meetup_countdowns_meetup_date" ON "public"."meetup_countdowns" USING "btree" ("meetup_date");



CREATE INDEX "idx_meetup_countdowns_relationship_id" ON "public"."meetup_countdowns" USING "btree" ("relationship_id");



CREATE INDEX "idx_notifications_recipient" ON "public"."notifications" USING "btree" ("recipient_id", "is_read", "created_at" DESC);



CREATE INDEX "idx_payments_mayar_invoice" ON "public"."payments" USING "btree" ("mayar_invoice_id");



CREATE INDEX "idx_payments_mayar_tx" ON "public"."payments" USING "btree" ("mayar_transaction_id");



CREATE INDEX "idx_payments_relationship" ON "public"."payments" USING "btree" ("relationship_id", "status");



CREATE INDEX "idx_planner_events_event_date" ON "public"."planner_events" USING "btree" ("event_date");



CREATE INDEX "idx_planner_events_relationship_id" ON "public"."planner_events" USING "btree" ("relationship_id");



CREATE INDEX "idx_qna_questions_category" ON "public"."qna_questions" USING "btree" ("category") WHERE ("is_active" = true);



CREATE UNIQUE INDEX "idx_qna_sessions_one_pending" ON "public"."qna_sessions" USING "btree" ("relationship_id") WHERE ("status" = 'pending'::"public"."qna_session_status");



CREATE INDEX "idx_qna_sessions_relationship" ON "public"."qna_sessions" USING "btree" ("relationship_id", "created_at" DESC);



CREATE INDEX "idx_relationship_members_relationship_id" ON "public"."relationship_members" USING "btree" ("relationship_id");



CREATE INDEX "idx_savings_goal_id" ON "public"."savings" USING "btree" ("goal_id");



CREATE INDEX "idx_savings_relationship_id" ON "public"."savings" USING "btree" ("relationship_id");



CREATE INDEX "idx_savings_user_id" ON "public"."savings" USING "btree" ("user_id");



CREATE INDEX "idx_subscriptions_relationship_id" ON "public"."subscriptions" USING "btree" ("relationship_id");



CREATE INDEX "note_checklist_items_note_id_idx" ON "public"."note_checklist_items" USING "btree" ("note_id", "position");



CREATE INDEX "notes_relationship_id_idx" ON "public"."notes" USING "btree" ("relationship_id");



CREATE INDEX "notes_relationship_pinned_idx" ON "public"."notes" USING "btree" ("relationship_id", "is_pinned" DESC, "updated_at" DESC);



CREATE OR REPLACE TRIGGER "daily_checkins_activity_insert" AFTER INSERT ON "public"."daily_checkins" FOR EACH ROW EXECUTE FUNCTION "public"."log_checkin_activity"();



CREATE OR REPLACE TRIGGER "daily_checkins_activity_update" AFTER UPDATE ON "public"."daily_checkins" FOR EACH ROW EXECUTE FUNCTION "public"."log_checkin_activity"();



CREATE OR REPLACE TRIGGER "daily_checkins_updated_at" BEFORE UPDATE ON "public"."daily_checkins" FOR EACH ROW EXECUTE FUNCTION "public"."handle_updated_at"();



CREATE OR REPLACE TRIGGER "debate_messages_check_limit" AFTER INSERT ON "public"."debate_messages" FOR EACH ROW EXECUTE FUNCTION "public"."check_debate_message_limit"();



CREATE OR REPLACE TRIGGER "enforce_relationship_member_limit" BEFORE INSERT ON "public"."relationship_members" FOR EACH ROW EXECUTE FUNCTION "public"."check_relationship_member_limit"();



CREATE OR REPLACE TRIGGER "goal_checklists_activity_update" AFTER UPDATE ON "public"."goal_checklists" FOR EACH ROW EXECUTE FUNCTION "public"."log_checklist_activity"();



CREATE OR REPLACE TRIGGER "goal_checklists_updated_at" BEFORE UPDATE ON "public"."goal_checklists" FOR EACH ROW EXECUTE FUNCTION "public"."handle_updated_at"();



CREATE OR REPLACE TRIGGER "goals_activity_delete" BEFORE DELETE ON "public"."goals" FOR EACH ROW EXECUTE FUNCTION "public"."log_goal_activity"();



CREATE OR REPLACE TRIGGER "goals_activity_insert" AFTER INSERT ON "public"."goals" FOR EACH ROW EXECUTE FUNCTION "public"."log_goal_activity"();



CREATE OR REPLACE TRIGGER "goals_activity_update" AFTER UPDATE ON "public"."goals" FOR EACH ROW EXECUTE FUNCTION "public"."log_goal_activity"();



CREATE OR REPLACE TRIGGER "goals_updated_at" BEFORE UPDATE ON "public"."goals" FOR EACH ROW EXECUTE FUNCTION "public"."handle_updated_at"();



CREATE OR REPLACE TRIGGER "note_checklist_items_updated_at" BEFORE UPDATE ON "public"."note_checklist_items" FOR EACH ROW EXECUTE FUNCTION "public"."handle_updated_at"();



CREATE OR REPLACE TRIGGER "notes_activity_delete" BEFORE DELETE ON "public"."notes" FOR EACH ROW EXECUTE FUNCTION "public"."log_note_activity"();



CREATE OR REPLACE TRIGGER "notes_activity_insert" AFTER INSERT ON "public"."notes" FOR EACH ROW EXECUTE FUNCTION "public"."log_note_activity"();



CREATE OR REPLACE TRIGGER "notes_activity_update" AFTER UPDATE ON "public"."notes" FOR EACH ROW EXECUTE FUNCTION "public"."log_note_activity"();



CREATE OR REPLACE TRIGGER "notes_updated_at" BEFORE UPDATE ON "public"."notes" FOR EACH ROW EXECUTE FUNCTION "public"."handle_updated_at"();



CREATE OR REPLACE TRIGGER "planner_events_activity_delete" BEFORE DELETE ON "public"."planner_events" FOR EACH ROW EXECUTE FUNCTION "public"."log_plan_activity"();



CREATE OR REPLACE TRIGGER "planner_events_activity_insert" AFTER INSERT ON "public"."planner_events" FOR EACH ROW EXECUTE FUNCTION "public"."log_plan_activity"();



CREATE OR REPLACE TRIGGER "planner_events_activity_update" AFTER UPDATE ON "public"."planner_events" FOR EACH ROW EXECUTE FUNCTION "public"."log_plan_activity"();



CREATE OR REPLACE TRIGGER "planner_events_updated_at" BEFORE UPDATE ON "public"."planner_events" FOR EACH ROW EXECUTE FUNCTION "public"."handle_updated_at"();



CREATE OR REPLACE TRIGGER "profiles_updated_at" BEFORE UPDATE ON "public"."profiles" FOR EACH ROW EXECUTE FUNCTION "public"."handle_updated_at"();



CREATE OR REPLACE TRIGGER "relationships_updated_at" BEFORE UPDATE ON "public"."relationships" FOR EACH ROW EXECUTE FUNCTION "public"."handle_updated_at"();



CREATE OR REPLACE TRIGGER "savings_activity_delete" BEFORE DELETE ON "public"."savings" FOR EACH ROW EXECUTE FUNCTION "public"."log_saving_activity"();



CREATE OR REPLACE TRIGGER "savings_activity_insert" AFTER INSERT ON "public"."savings" FOR EACH ROW EXECUTE FUNCTION "public"."log_saving_activity"();



CREATE OR REPLACE TRIGGER "savings_updated_at" BEFORE UPDATE ON "public"."savings" FOR EACH ROW EXECUTE FUNCTION "public"."handle_updated_at"();



CREATE OR REPLACE TRIGGER "trg_ai_assistant_conversations_updated_at" BEFORE UPDATE ON "public"."ai_assistant_conversations" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "trg_create_free_subscription" AFTER INSERT ON "public"."relationships" FOR EACH ROW EXECUTE FUNCTION "public"."create_free_subscription"();



CREATE OR REPLACE TRIGGER "trg_enforce_free_plan_on_expiry" BEFORE INSERT OR UPDATE ON "public"."subscriptions" FOR EACH ROW EXECUTE FUNCTION "public"."enforce_free_plan_on_expiry"();



CREATE OR REPLACE TRIGGER "trg_log_checkin_history" AFTER INSERT OR UPDATE ON "public"."daily_checkins" FOR EACH ROW EXECUTE FUNCTION "public"."log_checkin_history"();



CREATE OR REPLACE TRIGGER "trg_meetup_countdowns_updated_at" BEFORE UPDATE ON "public"."meetup_countdowns" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "trg_payments_updated_at" BEFORE UPDATE ON "public"."payments" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "trg_qna_sessions_updated_at" BEFORE UPDATE ON "public"."qna_sessions" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "trg_screen_time_updated_at" BEFORE UPDATE ON "public"."screen_time_tracking" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "trg_share_template_updated_at" BEFORE UPDATE ON "public"."share_template_preferences" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "trg_subscriptions_updated_at" BEFORE UPDATE ON "public"."subscriptions" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "trg_wrapped_preferences_updated_at" BEFORE UPDATE ON "public"."wrapped_preferences" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



ALTER TABLE ONLY "public"."activities"
    ADD CONSTRAINT "activities_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."activities"
    ADD CONSTRAINT "activities_relationship_id_fkey" FOREIGN KEY ("relationship_id") REFERENCES "public"."relationships"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."ai_assistant_conversations"
    ADD CONSTRAINT "ai_assistant_conversations_relationship_id_fkey" FOREIGN KEY ("relationship_id") REFERENCES "public"."relationships"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."ai_assistant_conversations"
    ADD CONSTRAINT "ai_assistant_conversations_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."ai_assistant_messages"
    ADD CONSTRAINT "ai_assistant_messages_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "public"."ai_assistant_conversations"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."daily_checkin_history"
    ADD CONSTRAINT "daily_checkin_history_checkin_id_fkey" FOREIGN KEY ("checkin_id") REFERENCES "public"."daily_checkins"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."daily_checkin_history"
    ADD CONSTRAINT "daily_checkin_history_relationship_id_fkey" FOREIGN KEY ("relationship_id") REFERENCES "public"."relationships"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."daily_checkin_history"
    ADD CONSTRAINT "daily_checkin_history_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."daily_checkins"
    ADD CONSTRAINT "daily_checkins_relationship_id_fkey" FOREIGN KEY ("relationship_id") REFERENCES "public"."relationships"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."daily_checkins"
    ADD CONSTRAINT "daily_checkins_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."debate_messages"
    ADD CONSTRAINT "debate_messages_debate_id_fkey" FOREIGN KEY ("debate_id") REFERENCES "public"."debates"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."debate_messages"
    ADD CONSTRAINT "debate_messages_sender_id_fkey" FOREIGN KEY ("sender_id") REFERENCES "public"."profiles"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."debates"
    ADD CONSTRAINT "debates_ai_processing_requested_by_fkey" FOREIGN KEY ("ai_processing_requested_by") REFERENCES "public"."profiles"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."debates"
    ADD CONSTRAINT "debates_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."debates"
    ADD CONSTRAINT "debates_relationship_id_fkey" FOREIGN KEY ("relationship_id") REFERENCES "public"."relationships"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."draw_guesses"
    ADD CONSTRAINT "draw_guesses_relationship_id_fkey" FOREIGN KEY ("relationship_id") REFERENCES "public"."relationships"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."draw_guesses"
    ADD CONSTRAINT "draw_guesses_round_id_fkey" FOREIGN KEY ("round_id") REFERENCES "public"."draw_rounds"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."draw_guesses"
    ADD CONSTRAINT "draw_guesses_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."draw_rounds"
    ADD CONSTRAINT "draw_rounds_drawer_id_fkey" FOREIGN KEY ("drawer_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."draw_rounds"
    ADD CONSTRAINT "draw_rounds_guessed_by_fkey" FOREIGN KEY ("guessed_by") REFERENCES "public"."profiles"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."draw_rounds"
    ADD CONSTRAINT "draw_rounds_relationship_id_fkey" FOREIGN KEY ("relationship_id") REFERENCES "public"."relationships"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."draw_rounds"
    ADD CONSTRAINT "draw_rounds_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "public"."draw_sessions"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."draw_rounds"
    ADD CONSTRAINT "draw_rounds_word_id_fkey" FOREIGN KEY ("word_id") REFERENCES "public"."draw_words"("id");



ALTER TABLE ONLY "public"."draw_sessions"
    ADD CONSTRAINT "draw_sessions_relationship_id_fkey" FOREIGN KEY ("relationship_id") REFERENCES "public"."relationships"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."draw_sessions"
    ADD CONSTRAINT "draw_sessions_started_by_fkey" FOREIGN KEY ("started_by") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."draw_solved_words"
    ADD CONSTRAINT "draw_solved_words_relationship_id_fkey" FOREIGN KEY ("relationship_id") REFERENCES "public"."relationships"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."draw_solved_words"
    ADD CONSTRAINT "draw_solved_words_round_id_fkey" FOREIGN KEY ("round_id") REFERENCES "public"."draw_rounds"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."draw_solved_words"
    ADD CONSTRAINT "draw_solved_words_word_id_fkey" FOREIGN KEY ("word_id") REFERENCES "public"."draw_words"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."goal_checklists"
    ADD CONSTRAINT "goal_checklists_completed_by_fkey" FOREIGN KEY ("completed_by") REFERENCES "public"."profiles"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."goal_checklists"
    ADD CONSTRAINT "goal_checklists_goal_id_fkey" FOREIGN KEY ("goal_id") REFERENCES "public"."goals"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."goal_contributions"
    ADD CONSTRAINT "goal_contributions_contributed_by_fkey" FOREIGN KEY ("contributed_by") REFERENCES "public"."profiles"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."goal_contributions"
    ADD CONSTRAINT "goal_contributions_goal_id_fkey" FOREIGN KEY ("goal_id") REFERENCES "public"."goals"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."goals"
    ADD CONSTRAINT "goals_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."goals"
    ADD CONSTRAINT "goals_relationship_id_fkey" FOREIGN KEY ("relationship_id") REFERENCES "public"."relationships"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."meetup_countdowns"
    ADD CONSTRAINT "meetup_countdowns_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."meetup_countdowns"
    ADD CONSTRAINT "meetup_countdowns_location_user_a_id_fkey" FOREIGN KEY ("location_user_a_id") REFERENCES "public"."profiles"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."meetup_countdowns"
    ADD CONSTRAINT "meetup_countdowns_location_user_b_id_fkey" FOREIGN KEY ("location_user_b_id") REFERENCES "public"."profiles"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."meetup_countdowns"
    ADD CONSTRAINT "meetup_countdowns_relationship_id_fkey" FOREIGN KEY ("relationship_id") REFERENCES "public"."relationships"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."note_checklist_items"
    ADD CONSTRAINT "note_checklist_items_completed_by_fkey" FOREIGN KEY ("completed_by") REFERENCES "public"."profiles"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."note_checklist_items"
    ADD CONSTRAINT "note_checklist_items_note_id_fkey" FOREIGN KEY ("note_id") REFERENCES "public"."notes"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."notes"
    ADD CONSTRAINT "notes_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."notes"
    ADD CONSTRAINT "notes_last_edited_by_fkey" FOREIGN KEY ("last_edited_by") REFERENCES "public"."profiles"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."notes"
    ADD CONSTRAINT "notes_relationship_id_fkey" FOREIGN KEY ("relationship_id") REFERENCES "public"."relationships"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."notifications"
    ADD CONSTRAINT "notifications_recipient_id_fkey" FOREIGN KEY ("recipient_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."notifications"
    ADD CONSTRAINT "notifications_relationship_id_fkey" FOREIGN KEY ("relationship_id") REFERENCES "public"."relationships"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."payments"
    ADD CONSTRAINT "payments_relationship_id_fkey" FOREIGN KEY ("relationship_id") REFERENCES "public"."relationships"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."payments"
    ADD CONSTRAINT "payments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."planner_events"
    ADD CONSTRAINT "planner_events_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."planner_events"
    ADD CONSTRAINT "planner_events_relationship_id_fkey" FOREIGN KEY ("relationship_id") REFERENCES "public"."relationships"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_id_fkey" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."qna_sessions"
    ADD CONSTRAINT "qna_sessions_answer_user_a_id_fkey" FOREIGN KEY ("answer_user_a_id") REFERENCES "public"."profiles"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."qna_sessions"
    ADD CONSTRAINT "qna_sessions_answer_user_b_id_fkey" FOREIGN KEY ("answer_user_b_id") REFERENCES "public"."profiles"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."qna_sessions"
    ADD CONSTRAINT "qna_sessions_initiated_by_fkey" FOREIGN KEY ("initiated_by") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."qna_sessions"
    ADD CONSTRAINT "qna_sessions_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "public"."qna_questions"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."qna_sessions"
    ADD CONSTRAINT "qna_sessions_relationship_id_fkey" FOREIGN KEY ("relationship_id") REFERENCES "public"."relationships"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."relationship_chemistry"
    ADD CONSTRAINT "relationship_chemistry_relationship_id_fkey" FOREIGN KEY ("relationship_id") REFERENCES "public"."relationships"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."relationship_members"
    ADD CONSTRAINT "relationship_members_relationship_id_fkey" FOREIGN KEY ("relationship_id") REFERENCES "public"."relationships"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."relationship_members"
    ADD CONSTRAINT "relationship_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."savings"
    ADD CONSTRAINT "savings_goal_id_fkey" FOREIGN KEY ("goal_id") REFERENCES "public"."goals"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."savings"
    ADD CONSTRAINT "savings_relationship_id_fkey" FOREIGN KEY ("relationship_id") REFERENCES "public"."relationships"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."savings"
    ADD CONSTRAINT "savings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."screen_time_tracking"
    ADD CONSTRAINT "screen_time_tracking_relationship_id_fkey" FOREIGN KEY ("relationship_id") REFERENCES "public"."relationships"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."share_template_preferences"
    ADD CONSTRAINT "share_template_preferences_relationship_id_fkey" FOREIGN KEY ("relationship_id") REFERENCES "public"."relationships"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."subscriptions"
    ADD CONSTRAINT "subscriptions_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "public"."subscription_plans"("id");



ALTER TABLE ONLY "public"."subscriptions"
    ADD CONSTRAINT "subscriptions_relationship_id_fkey" FOREIGN KEY ("relationship_id") REFERENCES "public"."relationships"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."wrapped_preferences"
    ADD CONSTRAINT "wrapped_preferences_relationship_id_fkey" FOREIGN KEY ("relationship_id") REFERENCES "public"."relationships"("id") ON DELETE CASCADE;



CREATE POLICY "Anyone authenticated can view active questions" ON "public"."qna_questions" FOR SELECT TO "authenticated" USING (("is_active" = true));



CREATE POLICY "Anyone authenticated can view plans" ON "public"."subscription_plans" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Members can add goal contributions" ON "public"."goal_contributions" FOR INSERT WITH CHECK ((("contributed_by" = "auth"."uid"()) AND (EXISTS ( SELECT 1
   FROM ("public"."goals" "g"
     JOIN "public"."relationship_members" "rm" ON (("rm"."relationship_id" = "g"."relationship_id")))
  WHERE (("g"."id" = "goal_contributions"."goal_id") AND ("rm"."user_id" = "auth"."uid"()))))));



CREATE POLICY "Members can create countdowns for their relationship" ON "public"."meetup_countdowns" FOR INSERT WITH CHECK ((("created_by" = "auth"."uid"()) AND (EXISTS ( SELECT 1
   FROM "public"."relationship_members" "rm"
  WHERE (("rm"."relationship_id" = "meetup_countdowns"."relationship_id") AND ("rm"."user_id" = "auth"."uid"()))))));



CREATE POLICY "Members can create debates" ON "public"."debates" FOR INSERT WITH CHECK (("relationship_id" IN ( SELECT "relationship_members"."relationship_id"
   FROM "public"."relationship_members"
  WHERE ("relationship_members"."user_id" = "auth"."uid"()))));



CREATE POLICY "Members can create goal checklists" ON "public"."goal_checklists" FOR INSERT TO "authenticated" WITH CHECK ((EXISTS ( SELECT 1
   FROM "public"."goals" "g"
  WHERE (("g"."id" = "goal_checklists"."goal_id") AND "public"."is_relationship_member"("g"."relationship_id")))));



CREATE POLICY "Members can create goals" ON "public"."goals" FOR INSERT TO "authenticated" WITH CHECK (("public"."is_relationship_member"("relationship_id") AND ("created_by" = "auth"."uid"())));



CREATE POLICY "Members can create note checklist items" ON "public"."note_checklist_items" FOR INSERT WITH CHECK (("note_id" IN ( SELECT "n"."id"
   FROM ("public"."notes" "n"
     JOIN "public"."relationship_members" "rm" ON (("rm"."relationship_id" = "n"."relationship_id")))
  WHERE ("rm"."user_id" = "auth"."uid"()))));



CREATE POLICY "Members can create notes" ON "public"."notes" FOR INSERT WITH CHECK (("relationship_id" IN ( SELECT "relationship_members"."relationship_id"
   FROM "public"."relationship_members"
  WHERE ("relationship_members"."user_id" = "auth"."uid"()))));



CREATE POLICY "Members can create planner events" ON "public"."planner_events" FOR INSERT TO "authenticated" WITH CHECK (("public"."is_relationship_member"("relationship_id") AND ("created_by" = "auth"."uid"())));



CREATE POLICY "Members can create savings" ON "public"."savings" FOR INSERT TO "authenticated" WITH CHECK (("public"."is_relationship_member"("relationship_id") AND ("user_id" = "auth"."uid"())));



CREATE POLICY "Members can delete goal checklists" ON "public"."goal_checklists" FOR DELETE TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."goals" "g"
  WHERE (("g"."id" = "goal_checklists"."goal_id") AND "public"."is_relationship_member"("g"."relationship_id")))));



CREATE POLICY "Members can delete goals" ON "public"."goals" FOR DELETE TO "authenticated" USING ("public"."is_relationship_member"("relationship_id"));



CREATE POLICY "Members can delete note checklist items" ON "public"."note_checklist_items" FOR DELETE USING (("note_id" IN ( SELECT "n"."id"
   FROM ("public"."notes" "n"
     JOIN "public"."relationship_members" "rm" ON (("rm"."relationship_id" = "n"."relationship_id")))
  WHERE ("rm"."user_id" = "auth"."uid"()))));



CREATE POLICY "Members can delete planner events" ON "public"."planner_events" FOR DELETE TO "authenticated" USING ("public"."is_relationship_member"("relationship_id"));



CREATE POLICY "Members can delete relationship debates" ON "public"."debates" FOR DELETE USING (("relationship_id" IN ( SELECT "relationship_members"."relationship_id"
   FROM "public"."relationship_members"
  WHERE ("relationship_members"."user_id" = "auth"."uid"()))));



CREATE POLICY "Members can delete relationship notes" ON "public"."notes" FOR DELETE USING (("relationship_id" IN ( SELECT "relationship_members"."relationship_id"
   FROM "public"."relationship_members"
  WHERE ("relationship_members"."user_id" = "auth"."uid"()))));



CREATE POLICY "Members can delete their relationship countdowns" ON "public"."meetup_countdowns" FOR DELETE USING ((EXISTS ( SELECT 1
   FROM "public"."relationship_members" "rm"
  WHERE (("rm"."relationship_id" = "meetup_countdowns"."relationship_id") AND ("rm"."user_id" = "auth"."uid"())))));



CREATE POLICY "Members can send debate messages" ON "public"."debate_messages" FOR INSERT WITH CHECK ((("role" = 'user'::"public"."debate_message_role") AND ("sender_id" = "auth"."uid"()) AND ("debate_id" IN ( SELECT "d"."id"
   FROM ("public"."debates" "d"
     JOIN "public"."relationship_members" "rm" ON (("rm"."relationship_id" = "d"."relationship_id")))
  WHERE (("rm"."user_id" = "auth"."uid"()) AND ("d"."status" = 'active'::"public"."debate_status"))))));



CREATE POLICY "Members can update goal checklists" ON "public"."goal_checklists" FOR UPDATE TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."goals" "g"
  WHERE (("g"."id" = "goal_checklists"."goal_id") AND "public"."is_relationship_member"("g"."relationship_id"))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM "public"."goals" "g"
  WHERE (("g"."id" = "goal_checklists"."goal_id") AND "public"."is_relationship_member"("g"."relationship_id")))));



CREATE POLICY "Members can update goals" ON "public"."goals" FOR UPDATE TO "authenticated" USING ("public"."is_relationship_member"("relationship_id")) WITH CHECK ("public"."is_relationship_member"("relationship_id"));



CREATE POLICY "Members can update note checklist items" ON "public"."note_checklist_items" FOR UPDATE USING (("note_id" IN ( SELECT "n"."id"
   FROM ("public"."notes" "n"
     JOIN "public"."relationship_members" "rm" ON (("rm"."relationship_id" = "n"."relationship_id")))
  WHERE ("rm"."user_id" = "auth"."uid"()))));



CREATE POLICY "Members can update planner events" ON "public"."planner_events" FOR UPDATE TO "authenticated" USING ("public"."is_relationship_member"("relationship_id")) WITH CHECK ("public"."is_relationship_member"("relationship_id"));



CREATE POLICY "Members can update relationship debates" ON "public"."debates" FOR UPDATE USING (("relationship_id" IN ( SELECT "relationship_members"."relationship_id"
   FROM "public"."relationship_members"
  WHERE ("relationship_members"."user_id" = "auth"."uid"()))));



CREATE POLICY "Members can update relationship notes" ON "public"."notes" FOR UPDATE USING (("relationship_id" IN ( SELECT "relationship_members"."relationship_id"
   FROM "public"."relationship_members"
  WHERE ("relationship_members"."user_id" = "auth"."uid"()))));



CREATE POLICY "Members can update their relationship" ON "public"."relationships" FOR UPDATE TO "authenticated" USING ("public"."is_relationship_member"("id")) WITH CHECK ("public"."is_relationship_member"("id"));



CREATE POLICY "Members can update their relationship countdowns" ON "public"."meetup_countdowns" FOR UPDATE USING ((EXISTS ( SELECT 1
   FROM "public"."relationship_members" "rm"
  WHERE (("rm"."relationship_id" = "meetup_countdowns"."relationship_id") AND ("rm"."user_id" = "auth"."uid"()))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM "public"."relationship_members" "rm"
  WHERE (("rm"."relationship_id" = "meetup_countdowns"."relationship_id") AND ("rm"."user_id" = "auth"."uid"())))));



CREATE POLICY "Members can update their template preference" ON "public"."share_template_preferences" FOR UPDATE USING ((EXISTS ( SELECT 1
   FROM "public"."relationship_members" "rm"
  WHERE (("rm"."relationship_id" = "share_template_preferences"."relationship_id") AND ("rm"."user_id" = "auth"."uid"())))));



CREATE POLICY "Members can update their wrapped preference" ON "public"."wrapped_preferences" FOR UPDATE USING ((EXISTS ( SELECT 1
   FROM "public"."relationship_members" "rm"
  WHERE (("rm"."relationship_id" = "wrapped_preferences"."relationship_id") AND ("rm"."user_id" = "auth"."uid"())))));



CREATE POLICY "Members can upsert their template preference" ON "public"."share_template_preferences" FOR INSERT WITH CHECK ((EXISTS ( SELECT 1
   FROM "public"."relationship_members" "rm"
  WHERE (("rm"."relationship_id" = "share_template_preferences"."relationship_id") AND ("rm"."user_id" = "auth"."uid"())))));



CREATE POLICY "Members can upsert their wrapped preference" ON "public"."wrapped_preferences" FOR INSERT WITH CHECK ((EXISTS ( SELECT 1
   FROM "public"."relationship_members" "rm"
  WHERE (("rm"."relationship_id" = "wrapped_preferences"."relationship_id") AND ("rm"."user_id" = "auth"."uid"())))));



CREATE POLICY "Members can view daily checkins" ON "public"."daily_checkins" FOR SELECT TO "authenticated" USING ("public"."is_relationship_member"("relationship_id"));



CREATE POLICY "Members can view debate messages" ON "public"."debate_messages" FOR SELECT USING (("debate_id" IN ( SELECT "d"."id"
   FROM ("public"."debates" "d"
     JOIN "public"."relationship_members" "rm" ON (("rm"."relationship_id" = "d"."relationship_id")))
  WHERE ("rm"."user_id" = "auth"."uid"()))));



CREATE POLICY "Members can view goal checklists" ON "public"."goal_checklists" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."goals" "g"
  WHERE (("g"."id" = "goal_checklists"."goal_id") AND "public"."is_relationship_member"("g"."relationship_id")))));



CREATE POLICY "Members can view goal contributions" ON "public"."goal_contributions" FOR SELECT USING ((EXISTS ( SELECT 1
   FROM ("public"."goals" "g"
     JOIN "public"."relationship_members" "rm" ON (("rm"."relationship_id" = "g"."relationship_id")))
  WHERE (("g"."id" = "goal_contributions"."goal_id") AND ("rm"."user_id" = "auth"."uid"())))));



CREATE POLICY "Members can view goals" ON "public"."goals" FOR SELECT TO "authenticated" USING ("public"."is_relationship_member"("relationship_id"));



CREATE POLICY "Members can view note checklist items" ON "public"."note_checklist_items" FOR SELECT USING (("note_id" IN ( SELECT "n"."id"
   FROM ("public"."notes" "n"
     JOIN "public"."relationship_members" "rm" ON (("rm"."relationship_id" = "n"."relationship_id")))
  WHERE ("rm"."user_id" = "auth"."uid"()))));



CREATE POLICY "Members can view planner events" ON "public"."planner_events" FOR SELECT TO "authenticated" USING ("public"."is_relationship_member"("relationship_id"));



CREATE POLICY "Members can view relationship debates" ON "public"."debates" FOR SELECT USING (("relationship_id" IN ( SELECT "relationship_members"."relationship_id"
   FROM "public"."relationship_members"
  WHERE ("relationship_members"."user_id" = "auth"."uid"()))));



CREATE POLICY "Members can view relationship notes" ON "public"."notes" FOR SELECT USING (("relationship_id" IN ( SELECT "relationship_members"."relationship_id"
   FROM "public"."relationship_members"
  WHERE ("relationship_members"."user_id" = "auth"."uid"()))));



CREATE POLICY "Members can view savings" ON "public"."savings" FOR SELECT TO "authenticated" USING ("public"."is_relationship_member"("relationship_id"));



CREATE POLICY "Members can view their own subscription" ON "public"."subscriptions" FOR SELECT USING ((EXISTS ( SELECT 1
   FROM "public"."relationship_members" "rm"
  WHERE (("rm"."relationship_id" = "subscriptions"."relationship_id") AND ("rm"."user_id" = "auth"."uid"())))));



CREATE POLICY "Members can view their relationship" ON "public"."relationships" FOR SELECT TO "authenticated" USING ("public"."is_relationship_member"("id"));



CREATE POLICY "Members can view their relationship activities" ON "public"."activities" FOR SELECT USING (("relationship_id" IN ( SELECT "relationship_members"."relationship_id"
   FROM "public"."relationship_members"
  WHERE ("relationship_members"."user_id" = "auth"."uid"()))));



CREATE POLICY "Members can view their relationship checkin history" ON "public"."daily_checkin_history" FOR SELECT USING ((EXISTS ( SELECT 1
   FROM "public"."relationship_members" "rm"
  WHERE (("rm"."relationship_id" = "daily_checkin_history"."relationship_id") AND ("rm"."user_id" = "auth"."uid"())))));



CREATE POLICY "Members can view their relationship countdowns" ON "public"."meetup_countdowns" FOR SELECT USING ((EXISTS ( SELECT 1
   FROM "public"."relationship_members" "rm"
  WHERE (("rm"."relationship_id" = "meetup_countdowns"."relationship_id") AND ("rm"."user_id" = "auth"."uid"())))));



CREATE POLICY "Members can view their relationship qna sessions" ON "public"."qna_sessions" FOR SELECT USING ((EXISTS ( SELECT 1
   FROM "public"."relationship_members" "rm"
  WHERE (("rm"."relationship_id" = "qna_sessions"."relationship_id") AND ("rm"."user_id" = "auth"."uid"())))));



CREATE POLICY "Members can view their screen time" ON "public"."screen_time_tracking" FOR SELECT USING ((EXISTS ( SELECT 1
   FROM "public"."relationship_members" "rm"
  WHERE (("rm"."relationship_id" = "screen_time_tracking"."relationship_id") AND ("rm"."user_id" = "auth"."uid"())))));



CREATE POLICY "Members can view their template preference" ON "public"."share_template_preferences" FOR SELECT USING ((EXISTS ( SELECT 1
   FROM "public"."relationship_members" "rm"
  WHERE (("rm"."relationship_id" = "share_template_preferences"."relationship_id") AND ("rm"."user_id" = "auth"."uid"())))));



CREATE POLICY "Members can view their wrapped preference" ON "public"."wrapped_preferences" FOR SELECT USING ((EXISTS ( SELECT 1
   FROM "public"."relationship_members" "rm"
  WHERE (("rm"."relationship_id" = "wrapped_preferences"."relationship_id") AND ("rm"."user_id" = "auth"."uid"())))));



CREATE POLICY "Members view chemistry" ON "public"."relationship_chemistry" FOR SELECT TO "authenticated" USING ("public"."is_relationship_member"("relationship_id"));



CREATE POLICY "Members view draw guesses" ON "public"."draw_guesses" FOR SELECT TO "authenticated" USING ("public"."is_relationship_member"("relationship_id"));



CREATE POLICY "Members view draw rounds" ON "public"."draw_rounds" FOR SELECT TO "authenticated" USING ("public"."is_relationship_member"("relationship_id"));



CREATE POLICY "Members view draw sessions" ON "public"."draw_sessions" FOR SELECT TO "authenticated" USING ("public"."is_relationship_member"("relationship_id"));



CREATE POLICY "Members view solved words" ON "public"."draw_solved_words" FOR SELECT TO "authenticated" USING ("public"."is_relationship_member"("relationship_id"));



CREATE POLICY "Users can add themselves to a relationship" ON "public"."relationship_members" FOR INSERT TO "authenticated" WITH CHECK (("user_id" = "auth"."uid"()));



CREATE POLICY "Users can create their own checkin" ON "public"."daily_checkins" FOR INSERT TO "authenticated" WITH CHECK ((("user_id" = "auth"."uid"()) AND "public"."is_relationship_member"("relationship_id")));



CREATE POLICY "Users can create their own conversations" ON "public"."ai_assistant_conversations" FOR INSERT WITH CHECK (("user_id" = "auth"."uid"()));



CREATE POLICY "Users can delete their own checkin" ON "public"."daily_checkins" FOR DELETE TO "authenticated" USING ((("user_id" = "auth"."uid"()) AND "public"."is_relationship_member"("relationship_id")));



CREATE POLICY "Users can delete their own contributions" ON "public"."goal_contributions" FOR DELETE USING (("contributed_by" = "auth"."uid"()));



CREATE POLICY "Users can delete their own conversations" ON "public"."ai_assistant_conversations" FOR DELETE USING (("user_id" = "auth"."uid"()));



CREATE POLICY "Users can delete their own savings" ON "public"."savings" FOR DELETE TO "authenticated" USING ((("user_id" = "auth"."uid"()) AND "public"."is_relationship_member"("relationship_id")));



CREATE POLICY "Users can leave their relationship" ON "public"."relationship_members" FOR DELETE TO "authenticated" USING (("user_id" = "auth"."uid"()));



CREATE POLICY "Users can mark their own notifications as read" ON "public"."notifications" FOR UPDATE USING (("recipient_id" = "auth"."uid"())) WITH CHECK (("recipient_id" = "auth"."uid"()));



CREATE POLICY "Users can update their own checkin" ON "public"."daily_checkins" FOR UPDATE TO "authenticated" USING ((("user_id" = "auth"."uid"()) AND "public"."is_relationship_member"("relationship_id"))) WITH CHECK ((("user_id" = "auth"."uid"()) AND "public"."is_relationship_member"("relationship_id")));



CREATE POLICY "Users can update their own contributions" ON "public"."goal_contributions" FOR UPDATE USING (("contributed_by" = "auth"."uid"())) WITH CHECK (("contributed_by" = "auth"."uid"()));



CREATE POLICY "Users can update their own profile" ON "public"."profiles" FOR UPDATE TO "authenticated" USING (("id" = "auth"."uid"())) WITH CHECK (("id" = "auth"."uid"()));



CREATE POLICY "Users can update their own savings" ON "public"."savings" FOR UPDATE TO "authenticated" USING ((("user_id" = "auth"."uid"()) AND "public"."is_relationship_member"("relationship_id"))) WITH CHECK ((("user_id" = "auth"."uid"()) AND "public"."is_relationship_member"("relationship_id")));



CREATE POLICY "Users can view messages in their own conversations" ON "public"."ai_assistant_messages" FOR SELECT USING ((EXISTS ( SELECT 1
   FROM "public"."ai_assistant_conversations" "c"
  WHERE (("c"."id" = "ai_assistant_messages"."conversation_id") AND ("c"."user_id" = "auth"."uid"())))));



CREATE POLICY "Users can view profiles in their relationship" ON "public"."profiles" FOR SELECT TO "authenticated" USING ((("id" = "auth"."uid"()) OR (EXISTS ( SELECT 1
   FROM ("public"."relationship_members" "my_membership"
     JOIN "public"."relationship_members" "other_membership" ON (("other_membership"."relationship_id" = "my_membership"."relationship_id")))
  WHERE (("my_membership"."user_id" = "auth"."uid"()) AND ("other_membership"."user_id" = "profiles"."id"))))));



CREATE POLICY "Users can view their own conversations" ON "public"."ai_assistant_conversations" FOR SELECT USING (("user_id" = "auth"."uid"()));



CREATE POLICY "Users can view their own notifications" ON "public"."notifications" FOR SELECT USING (("recipient_id" = "auth"."uid"()));



CREATE POLICY "Users can view their own profile" ON "public"."profiles" FOR SELECT TO "authenticated" USING (("id" = "auth"."uid"()));



CREATE POLICY "Users can view their relationship members" ON "public"."relationship_members" FOR SELECT TO "authenticated" USING ("public"."is_relationship_member"("relationship_id"));



CREATE POLICY "Users view their payments" ON "public"."payments" FOR SELECT TO "authenticated" USING ((("user_id" = "auth"."uid"()) OR (("relationship_id" IS NOT NULL) AND "public"."is_relationship_member"("relationship_id"))));



ALTER TABLE "public"."activities" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."ai_assistant_conversations" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."ai_assistant_messages" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."daily_checkin_history" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."daily_checkins" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."debate_messages" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."debates" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."draw_guesses" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."draw_rounds" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."draw_sessions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."draw_solved_words" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."draw_words" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."goal_checklists" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."goal_contributions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."goals" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."meetup_countdowns" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."note_checklist_items" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."notes" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."notifications" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."payments" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."planner_events" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."profiles" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."qna_questions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."qna_sessions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."relationship_chemistry" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."relationship_members" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."relationships" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."savings" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."screen_time_tracking" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."share_template_preferences" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."subscription_plans" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."subscriptions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."wrapped_preferences" ENABLE ROW LEVEL SECURITY;


GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";



REVOKE ALL ON FUNCTION "public"."_expire_draw_round_if_due"("p_round_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."_expire_draw_round_if_due"("p_round_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."_pick_draw_choices"("p_relationship_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."_pick_draw_choices"("p_relationship_id" "uuid") TO "service_role";



GRANT ALL ON TABLE "public"."payments" TO "anon";
GRANT ALL ON TABLE "public"."payments" TO "authenticated";
GRANT ALL ON TABLE "public"."payments" TO "service_role";



REVOKE ALL ON FUNCTION "public"."activate_paid_plan"("p_payment_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."activate_paid_plan"("p_payment_id" "uuid") TO "service_role";



GRANT ALL ON TABLE "public"."screen_time_tracking" TO "anon";
GRANT ALL ON TABLE "public"."screen_time_tracking" TO "authenticated";
GRANT ALL ON TABLE "public"."screen_time_tracking" TO "service_role";



GRANT ALL ON FUNCTION "public"."add_screen_time"("p_seconds" integer) TO "anon";
GRANT ALL ON FUNCTION "public"."add_screen_time"("p_seconds" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."add_screen_time"("p_seconds" integer) TO "service_role";



GRANT ALL ON FUNCTION "public"."cancel_pending_relationship"() TO "anon";
GRANT ALL ON FUNCTION "public"."cancel_pending_relationship"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."cancel_pending_relationship"() TO "service_role";



GRANT ALL ON FUNCTION "public"."check_debate_message_limit"() TO "anon";
GRANT ALL ON FUNCTION "public"."check_debate_message_limit"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."check_debate_message_limit"() TO "service_role";



GRANT ALL ON FUNCTION "public"."check_relationship_member_limit"() TO "anon";
GRANT ALL ON FUNCTION "public"."check_relationship_member_limit"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."check_relationship_member_limit"() TO "service_role";



GRANT ALL ON FUNCTION "public"."choose_draw_word"("p_round_id" "uuid", "p_word_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."choose_draw_word"("p_round_id" "uuid", "p_word_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."choose_draw_word"("p_round_id" "uuid", "p_word_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."create_free_subscription"() TO "anon";
GRANT ALL ON FUNCTION "public"."create_free_subscription"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."create_free_subscription"() TO "service_role";



GRANT ALL ON TABLE "public"."relationships" TO "anon";
GRANT ALL ON TABLE "public"."relationships" TO "authenticated";
GRANT ALL ON TABLE "public"."relationships" TO "service_role";



GRANT ALL ON FUNCTION "public"."create_relationship"("p_relationship_name" "text", "p_started_at" "date") TO "anon";
GRANT ALL ON FUNCTION "public"."create_relationship"("p_relationship_name" "text", "p_started_at" "date") TO "authenticated";
GRANT ALL ON FUNCTION "public"."create_relationship"("p_relationship_name" "text", "p_started_at" "date") TO "service_role";



GRANT ALL ON FUNCTION "public"."delete_my_relationship"("p_confirmation_name" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."delete_my_relationship"("p_confirmation_name" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."delete_my_relationship"("p_confirmation_name" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."delete_qna_session"("p_session_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."delete_qna_session"("p_session_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."delete_qna_session"("p_session_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."end_draw_session"() TO "anon";
GRANT ALL ON FUNCTION "public"."end_draw_session"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."end_draw_session"() TO "service_role";



GRANT ALL ON FUNCTION "public"."enforce_free_plan_on_expiry"() TO "anon";
GRANT ALL ON FUNCTION "public"."enforce_free_plan_on_expiry"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."enforce_free_plan_on_expiry"() TO "service_role";



GRANT ALL ON FUNCTION "public"."expire_draw_round"("p_round_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."expire_draw_round"("p_round_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."expire_draw_round"("p_round_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."expire_stale_subscriptions"() TO "anon";
GRANT ALL ON FUNCTION "public"."expire_stale_subscriptions"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."expire_stale_subscriptions"() TO "service_role";



GRANT ALL ON FUNCTION "public"."get_active_qna_session"() TO "anon";
GRANT ALL ON FUNCTION "public"."get_active_qna_session"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_active_qna_session"() TO "service_role";



GRANT ALL ON FUNCTION "public"."get_ai_assistant_messages_sent_today"() TO "anon";
GRANT ALL ON FUNCTION "public"."get_ai_assistant_messages_sent_today"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_ai_assistant_messages_sent_today"() TO "service_role";



GRANT ALL ON FUNCTION "public"."get_checkin_edit_count_today"("p_relationship_id" "uuid", "p_date" "date") TO "anon";
GRANT ALL ON FUNCTION "public"."get_checkin_edit_count_today"("p_relationship_id" "uuid", "p_date" "date") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_checkin_edit_count_today"("p_relationship_id" "uuid", "p_date" "date") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_current_draw_round"() TO "anon";
GRANT ALL ON FUNCTION "public"."get_current_draw_round"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_current_draw_round"() TO "service_role";



GRANT ALL ON FUNCTION "public"."get_debate_rooms_created_this_month"("p_relationship_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_debate_rooms_created_this_month"("p_relationship_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_debate_rooms_created_this_month"("p_relationship_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_draw_chemistry"() TO "anon";
GRANT ALL ON FUNCTION "public"."get_draw_chemistry"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_draw_chemistry"() TO "service_role";



GRANT ALL ON FUNCTION "public"."get_draw_choices"("p_round_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_draw_choices"("p_round_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_draw_choices"("p_round_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_draw_clue"("p_round_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_draw_clue"("p_round_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_draw_clue"("p_round_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_mood_summary"("p_relationship_id" "uuid", "p_since" "date") TO "anon";
GRANT ALL ON FUNCTION "public"."get_mood_summary"("p_relationship_id" "uuid", "p_since" "date") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_mood_summary"("p_relationship_id" "uuid", "p_since" "date") TO "service_role";



GRANT ALL ON TABLE "public"."notifications" TO "anon";
GRANT ALL ON TABLE "public"."notifications" TO "authenticated";
GRANT ALL ON TABLE "public"."notifications" TO "service_role";



GRANT ALL ON FUNCTION "public"."get_my_notifications"("p_limit" integer) TO "anon";
GRANT ALL ON FUNCTION "public"."get_my_notifications"("p_limit" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_my_notifications"("p_limit" integer) TO "service_role";



GRANT ALL ON FUNCTION "public"."get_my_relationship"() TO "anon";
GRANT ALL ON FUNCTION "public"."get_my_relationship"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_my_relationship"() TO "service_role";



GRANT ALL ON FUNCTION "public"."get_my_relationship_details"() TO "anon";
GRANT ALL ON FUNCTION "public"."get_my_relationship_details"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_my_relationship_details"() TO "service_role";



GRANT ALL ON FUNCTION "public"."get_my_screen_time"() TO "anon";
GRANT ALL ON FUNCTION "public"."get_my_screen_time"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_my_screen_time"() TO "service_role";



GRANT ALL ON FUNCTION "public"."get_my_subscription"() TO "anon";
GRANT ALL ON FUNCTION "public"."get_my_subscription"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_my_subscription"() TO "service_role";



GRANT ALL ON FUNCTION "public"."get_qna_history"("p_limit" integer, "p_offset" integer) TO "anon";
GRANT ALL ON FUNCTION "public"."get_qna_history"("p_limit" integer, "p_offset" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_qna_history"("p_limit" integer, "p_offset" integer) TO "service_role";



GRANT ALL ON FUNCTION "public"."get_qna_session_detail"("p_session_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_qna_session_detail"("p_session_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_qna_session_detail"("p_session_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_qna_sessions_created_today"() TO "anon";
GRANT ALL ON FUNCTION "public"."get_qna_sessions_created_today"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_qna_sessions_created_today"() TO "service_role";



GRANT ALL ON TABLE "public"."qna_questions" TO "anon";
GRANT ALL ON TABLE "public"."qna_questions" TO "authenticated";
GRANT ALL ON TABLE "public"."qna_questions" TO "service_role";



GRANT ALL ON FUNCTION "public"."get_random_qna_question"("p_category" "public"."qna_category") TO "anon";
GRANT ALL ON FUNCTION "public"."get_random_qna_question"("p_category" "public"."qna_category") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_random_qna_question"("p_category" "public"."qna_category") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_relationship_activities"("p_relationship_id" "uuid", "p_limit" integer, "p_before" timestamp with time zone) TO "anon";
GRANT ALL ON FUNCTION "public"."get_relationship_activities"("p_relationship_id" "uuid", "p_limit" integer, "p_before" timestamp with time zone) TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_relationship_activities"("p_relationship_id" "uuid", "p_limit" integer, "p_before" timestamp with time zone) TO "service_role";



GRANT ALL ON FUNCTION "public"."get_relationship_notes"("p_relationship_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_relationship_notes"("p_relationship_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_relationship_notes"("p_relationship_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_unread_notification_count"() TO "anon";
GRANT ALL ON FUNCTION "public"."get_unread_notification_count"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_unread_notification_count"() TO "service_role";



GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "anon";
GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "service_role";



GRANT ALL ON FUNCTION "public"."handle_updated_at"() TO "anon";
GRANT ALL ON FUNCTION "public"."handle_updated_at"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."handle_updated_at"() TO "service_role";



GRANT ALL ON FUNCTION "public"."is_current_user"("p_user_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."is_current_user"("p_user_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."is_current_user"("p_user_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."is_relationship_member"("p_relationship_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."is_relationship_member"("p_relationship_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."is_relationship_member"("p_relationship_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."join_relationship"("p_invite_code" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."join_relationship"("p_invite_code" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."join_relationship"("p_invite_code" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."log_checkin_activity"() TO "anon";
GRANT ALL ON FUNCTION "public"."log_checkin_activity"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."log_checkin_activity"() TO "service_role";



GRANT ALL ON FUNCTION "public"."log_checkin_history"() TO "anon";
GRANT ALL ON FUNCTION "public"."log_checkin_history"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."log_checkin_history"() TO "service_role";



GRANT ALL ON FUNCTION "public"."log_checklist_activity"() TO "anon";
GRANT ALL ON FUNCTION "public"."log_checklist_activity"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."log_checklist_activity"() TO "service_role";



GRANT ALL ON FUNCTION "public"."log_goal_activity"() TO "anon";
GRANT ALL ON FUNCTION "public"."log_goal_activity"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."log_goal_activity"() TO "service_role";



GRANT ALL ON FUNCTION "public"."log_note_activity"() TO "anon";
GRANT ALL ON FUNCTION "public"."log_note_activity"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."log_note_activity"() TO "service_role";



GRANT ALL ON FUNCTION "public"."log_plan_activity"() TO "anon";
GRANT ALL ON FUNCTION "public"."log_plan_activity"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."log_plan_activity"() TO "service_role";



GRANT ALL ON FUNCTION "public"."log_saving_activity"() TO "anon";
GRANT ALL ON FUNCTION "public"."log_saving_activity"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."log_saving_activity"() TO "service_role";



GRANT ALL ON FUNCTION "public"."mark_expiry_warning_shown"() TO "anon";
GRANT ALL ON FUNCTION "public"."mark_expiry_warning_shown"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."mark_expiry_warning_shown"() TO "service_role";



GRANT ALL ON FUNCTION "public"."mark_notification_read"("p_notification_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."mark_notification_read"("p_notification_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."mark_notification_read"("p_notification_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."mark_trial_modal_seen"() TO "anon";
GRANT ALL ON FUNCTION "public"."mark_trial_modal_seen"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."mark_trial_modal_seen"() TO "service_role";



GRANT ALL ON FUNCTION "public"."next_draw_round"("p_session_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."next_draw_round"("p_session_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."next_draw_round"("p_session_id" "uuid") TO "service_role";



GRANT ALL ON TABLE "public"."qna_sessions" TO "anon";
GRANT ALL ON TABLE "public"."qna_sessions" TO "authenticated";
GRANT ALL ON TABLE "public"."qna_sessions" TO "service_role";



GRANT ALL ON FUNCTION "public"."reroll_qna_question"("p_session_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."reroll_qna_question"("p_session_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."reroll_qna_question"("p_session_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."resolve_debate"("p_debate_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."resolve_debate"("p_debate_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."resolve_debate"("p_debate_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."set_screen_time_icon_theme"("p_theme" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."set_screen_time_icon_theme"("p_theme" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."set_screen_time_icon_theme"("p_theme" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."set_updated_at"() TO "anon";
GRANT ALL ON FUNCTION "public"."set_updated_at"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."set_updated_at"() TO "service_role";



GRANT ALL ON FUNCTION "public"."start_draw_session"() TO "anon";
GRANT ALL ON FUNCTION "public"."start_draw_session"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."start_draw_session"() TO "service_role";



GRANT ALL ON FUNCTION "public"."start_qna_session"("p_question_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."start_qna_session"("p_question_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."start_qna_session"("p_question_id" "uuid") TO "service_role";



GRANT ALL ON TABLE "public"."subscriptions" TO "anon";
GRANT ALL ON TABLE "public"."subscriptions" TO "authenticated";
GRANT ALL ON TABLE "public"."subscriptions" TO "service_role";



GRANT ALL ON FUNCTION "public"."start_trial_manual"() TO "anon";
GRANT ALL ON FUNCTION "public"."start_trial_manual"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."start_trial_manual"() TO "service_role";



GRANT ALL ON FUNCTION "public"."submit_draw_guess"("p_round_id" "uuid", "p_guess" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."submit_draw_guess"("p_round_id" "uuid", "p_guess" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."submit_draw_guess"("p_round_id" "uuid", "p_guess" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."submit_qna_answer"("p_session_id" "uuid", "p_answer_text" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."submit_qna_answer"("p_session_id" "uuid", "p_answer_text" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."submit_qna_answer"("p_session_id" "uuid", "p_answer_text" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."update_relationship"("p_relationship_name" "text", "p_started_at" "date") TO "anon";
GRANT ALL ON FUNCTION "public"."update_relationship"("p_relationship_name" "text", "p_started_at" "date") TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_relationship"("p_relationship_name" "text", "p_started_at" "date") TO "service_role";



GRANT ALL ON TABLE "public"."activities" TO "anon";
GRANT ALL ON TABLE "public"."activities" TO "authenticated";
GRANT ALL ON TABLE "public"."activities" TO "service_role";



GRANT ALL ON TABLE "public"."ai_assistant_conversations" TO "anon";
GRANT ALL ON TABLE "public"."ai_assistant_conversations" TO "authenticated";
GRANT ALL ON TABLE "public"."ai_assistant_conversations" TO "service_role";



GRANT ALL ON TABLE "public"."ai_assistant_messages" TO "anon";
GRANT ALL ON TABLE "public"."ai_assistant_messages" TO "authenticated";
GRANT ALL ON TABLE "public"."ai_assistant_messages" TO "service_role";



GRANT ALL ON TABLE "public"."daily_checkin_history" TO "anon";
GRANT ALL ON TABLE "public"."daily_checkin_history" TO "authenticated";
GRANT ALL ON TABLE "public"."daily_checkin_history" TO "service_role";



GRANT ALL ON TABLE "public"."daily_checkins" TO "anon";
GRANT ALL ON TABLE "public"."daily_checkins" TO "authenticated";
GRANT ALL ON TABLE "public"."daily_checkins" TO "service_role";



GRANT ALL ON TABLE "public"."debate_messages" TO "anon";
GRANT ALL ON TABLE "public"."debate_messages" TO "authenticated";
GRANT ALL ON TABLE "public"."debate_messages" TO "service_role";



GRANT ALL ON TABLE "public"."debates" TO "anon";
GRANT ALL ON TABLE "public"."debates" TO "authenticated";
GRANT ALL ON TABLE "public"."debates" TO "service_role";



GRANT ALL ON TABLE "public"."draw_guesses" TO "anon";
GRANT ALL ON TABLE "public"."draw_guesses" TO "authenticated";
GRANT ALL ON TABLE "public"."draw_guesses" TO "service_role";



GRANT ALL ON TABLE "public"."draw_rounds" TO "anon";
GRANT ALL ON TABLE "public"."draw_rounds" TO "authenticated";
GRANT ALL ON TABLE "public"."draw_rounds" TO "service_role";



GRANT ALL ON TABLE "public"."draw_sessions" TO "anon";
GRANT ALL ON TABLE "public"."draw_sessions" TO "authenticated";
GRANT ALL ON TABLE "public"."draw_sessions" TO "service_role";



GRANT ALL ON TABLE "public"."draw_solved_words" TO "anon";
GRANT ALL ON TABLE "public"."draw_solved_words" TO "authenticated";
GRANT ALL ON TABLE "public"."draw_solved_words" TO "service_role";



GRANT ALL ON TABLE "public"."draw_words" TO "anon";
GRANT ALL ON TABLE "public"."draw_words" TO "authenticated";
GRANT ALL ON TABLE "public"."draw_words" TO "service_role";



GRANT ALL ON TABLE "public"."goal_checklists" TO "anon";
GRANT ALL ON TABLE "public"."goal_checklists" TO "authenticated";
GRANT ALL ON TABLE "public"."goal_checklists" TO "service_role";



GRANT ALL ON TABLE "public"."goal_contributions" TO "anon";
GRANT ALL ON TABLE "public"."goal_contributions" TO "authenticated";
GRANT ALL ON TABLE "public"."goal_contributions" TO "service_role";



GRANT ALL ON TABLE "public"."goals" TO "anon";
GRANT ALL ON TABLE "public"."goals" TO "authenticated";
GRANT ALL ON TABLE "public"."goals" TO "service_role";



GRANT ALL ON TABLE "public"."meetup_countdowns" TO "anon";
GRANT ALL ON TABLE "public"."meetup_countdowns" TO "authenticated";
GRANT ALL ON TABLE "public"."meetup_countdowns" TO "service_role";



GRANT ALL ON TABLE "public"."note_checklist_items" TO "anon";
GRANT ALL ON TABLE "public"."note_checklist_items" TO "authenticated";
GRANT ALL ON TABLE "public"."note_checklist_items" TO "service_role";



GRANT ALL ON TABLE "public"."notes" TO "anon";
GRANT ALL ON TABLE "public"."notes" TO "authenticated";
GRANT ALL ON TABLE "public"."notes" TO "service_role";



GRANT ALL ON TABLE "public"."planner_events" TO "anon";
GRANT ALL ON TABLE "public"."planner_events" TO "authenticated";
GRANT ALL ON TABLE "public"."planner_events" TO "service_role";



GRANT ALL ON TABLE "public"."profiles" TO "anon";
GRANT ALL ON TABLE "public"."profiles" TO "authenticated";
GRANT ALL ON TABLE "public"."profiles" TO "service_role";



GRANT ALL ON TABLE "public"."relationship_chemistry" TO "anon";
GRANT ALL ON TABLE "public"."relationship_chemistry" TO "authenticated";
GRANT ALL ON TABLE "public"."relationship_chemistry" TO "service_role";



GRANT ALL ON TABLE "public"."relationship_members" TO "anon";
GRANT ALL ON TABLE "public"."relationship_members" TO "authenticated";
GRANT ALL ON TABLE "public"."relationship_members" TO "service_role";



GRANT ALL ON TABLE "public"."savings" TO "anon";
GRANT ALL ON TABLE "public"."savings" TO "authenticated";
GRANT ALL ON TABLE "public"."savings" TO "service_role";



GRANT ALL ON TABLE "public"."share_template_preferences" TO "anon";
GRANT ALL ON TABLE "public"."share_template_preferences" TO "authenticated";
GRANT ALL ON TABLE "public"."share_template_preferences" TO "service_role";



GRANT ALL ON TABLE "public"."subscription_plans" TO "anon";
GRANT ALL ON TABLE "public"."subscription_plans" TO "authenticated";
GRANT ALL ON TABLE "public"."subscription_plans" TO "service_role";



GRANT ALL ON TABLE "public"."wrapped_preferences" TO "anon";
GRANT ALL ON TABLE "public"."wrapped_preferences" TO "authenticated";
GRANT ALL ON TABLE "public"."wrapped_preferences" TO "service_role";



ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "service_role";







