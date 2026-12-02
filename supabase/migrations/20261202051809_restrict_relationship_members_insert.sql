-- Require membership creation through authorized RPC functions.

DROP POLICY IF EXISTS
    "Users can add themselves to a relationship"
ON public.relationship_members;

REVOKE INSERT
ON TABLE public.relationship_members
FROM PUBLIC, anon, authenticated;