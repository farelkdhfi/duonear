-- Harden AI conversation and debate authorization.

-- 1. AI conversations must belong to an authorized relationship.

ALTER POLICY "Users can create their own conversations"
ON public.ai_assistant_conversations
TO authenticated
WITH CHECK (
    user_id = auth.uid()
    AND public.is_relationship_member(relationship_id)
);

-- 2. Debate creators must use their own identity.

ALTER POLICY "Members can create debates"
ON public.debates
TO authenticated
WITH CHECK (
    created_by = auth.uid()
    AND public.is_relationship_member(relationship_id)
);

-- 3. Prevent authenticated clients from changing debate identity.

CREATE OR REPLACE FUNCTION public.protect_debate_identity()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    IF current_user IN ('authenticated', 'anon') THEN
        IF NEW.created_by IS DISTINCT FROM OLD.created_by
            OR NEW.relationship_id IS DISTINCT FROM OLD.relationship_id
            OR NEW.id IS DISTINCT FROM OLD.id
        THEN
            RAISE EXCEPTION 'Debate identity cannot be modified'
                USING ERRCODE = '42501';
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER protect_debate_identity_before_update
BEFORE UPDATE ON public.debates
FOR EACH ROW
EXECUTE FUNCTION public.protect_debate_identity();