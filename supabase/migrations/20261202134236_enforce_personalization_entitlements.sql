BEGIN;

-- Resolve the effective subscription plan.
-- Expired subscriptions do not retain premium access.

CREATE OR REPLACE FUNCTION public.personalization_plan_rank(
    p_relationship_id uuid
)
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT COALESCE(
        (
            SELECT CASE sp.plan_type::text
                WHEN 'pro' THEN 2
                WHEN 'plus' THEN 1
                ELSE 0
            END
            FROM public.subscriptions s
            JOIN public.subscription_plans sp
                ON sp.id = s.plan_id
            WHERE s.relationship_id = p_relationship_id
              AND EXISTS (
                  SELECT 1
                  FROM public.relationship_members rm
                  WHERE rm.relationship_id = p_relationship_id
                    AND rm.user_id = auth.uid()
              )
              AND (
                  (
                      s.status = 'active'
                      AND s.current_period_end > now()
                  )
                  OR
                  (
                      s.status = 'trialing'
                      AND s.trial_ends_at > now()
                  )
              )
        ),
        0
    );
$$;

REVOKE ALL ON FUNCTION
    public.personalization_plan_rank(uuid)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.personalization_plan_rank(uuid)
TO authenticated;


-- Share Template entitlement validation.

CREATE OR REPLACE FUNCTION public.share_template_allowed(
    p_relationship_id uuid,
    p_template_mode text,
    p_preset_id text
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
    SELECT CASE
        WHEN p_template_mode = 'custom' THEN
            public.personalization_plan_rank(
                p_relationship_id
            ) >= 1

        WHEN p_template_mode = 'preset' THEN
            CASE
                WHEN p_preset_id IN (
                    'sunset', 'galaxy'
                ) THEN true

                WHEN p_preset_id IN (
                    'ocean', 'forest', 'midnight'
                ) THEN
                    public.personalization_plan_rank(
                        p_relationship_id
                    ) >= 1

                ELSE false
            END

        ELSE false
    END;
$$;

REVOKE ALL ON FUNCTION
    public.share_template_allowed(uuid, text, text)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.share_template_allowed(uuid, text, text)
TO authenticated;


-- Additional restrictions alongside existing membership RLS.

CREATE POLICY "Enforce share template insert entitlement"
ON public.share_template_preferences
AS RESTRICTIVE
FOR INSERT
TO authenticated
WITH CHECK (
    public.share_template_allowed(
        relationship_id,
        template_mode,
        preset_id
    )
);

CREATE POLICY "Enforce share template update entitlement"
ON public.share_template_preferences
AS RESTRICTIVE
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (
    public.share_template_allowed(
        relationship_id,
        template_mode,
        preset_id
    )
);


-- Wrapped entitlement validation.

CREATE OR REPLACE FUNCTION public.wrapped_template_allowed(
    p_relationship_id uuid,
    p_template_id text,
    p_custom_color_primary text,
    p_custom_color_secondary text
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
    SELECT
        CASE
            WHEN p_template_id IN (
                'soft', 'bold'
            ) THEN true

            WHEN p_template_id IN (
                'minimal', 'noir', 'bloom'
            ) THEN
                public.personalization_plan_rank(
                    p_relationship_id
                ) >= 1

            WHEN p_template_id = 'night' THEN
                public.personalization_plan_rank(
                    p_relationship_id
                ) >= 2

            ELSE false
        END
        AND
        (
            (
                p_custom_color_primary IS NULL
                AND p_custom_color_secondary IS NULL
            )
            OR
            (
                p_template_id = 'bold'
                AND public.personalization_plan_rank(
                    p_relationship_id
                ) >= 1
            )
        );
$$;

REVOKE ALL ON FUNCTION
    public.wrapped_template_allowed(uuid, text, text, text)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.wrapped_template_allowed(uuid, text, text, text)
TO authenticated;


CREATE POLICY "Enforce wrapped insert entitlement"
ON public.wrapped_preferences
AS RESTRICTIVE
FOR INSERT
TO authenticated
WITH CHECK (
    public.wrapped_template_allowed(
        relationship_id,
        template_id,
        custom_color_primary,
        custom_color_secondary
    )
);

CREATE POLICY "Enforce wrapped update entitlement"
ON public.wrapped_preferences
AS RESTRICTIVE
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (
    public.wrapped_template_allowed(
        relationship_id,
        template_id,
        custom_color_primary,
        custom_color_secondary
    )
);

COMMIT;