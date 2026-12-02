-- Fix activity feed pagination.
-- Apply LIMIT before JSON aggregation.
-- Preserve relationship membership authorization.

CREATE OR REPLACE FUNCTION public.get_relationship_activities(
    p_relationship_id uuid,
    p_limit integer DEFAULT 30,
    p_before timestamp with time zone DEFAULT NULL
)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
    SELECT COALESCE(
        jsonb_agg(
            activity
            ORDER BY created_at DESC
        ),
        '[]'::jsonb
    )
    FROM (
        SELECT
            a.created_at,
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
            ) AS activity
        FROM public.activities a
        JOIN public.profiles p
            ON p.id = a.actor_id
        WHERE a.relationship_id = p_relationship_id
            AND (
                p_before IS NULL
                OR a.created_at < p_before
            )
            AND a.relationship_id IN (
                SELECT relationship_id
                FROM public.relationship_members
                WHERE user_id = auth.uid()
            )
        ORDER BY a.created_at DESC
        LIMIT p_limit
    ) AS limited_activities;
$$;