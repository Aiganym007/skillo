BEGIN;

CREATE OR REPLACE FUNCTION
skillo_social_private.review_candidate_details()
RETURNS TABLE(id uuid, full_name text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
    SELECT p.id, p.full_name::text
    FROM public.profiles p
    JOIN skillo_social_private.review_candidate_ids() c
        ON c.profile_id = p.id
    WHERE auth.uid() IS NOT NULL
        AND p.id <> auth.uid()
    ORDER BY p.full_name;
$function$;

REVOKE ALL ON FUNCTION
skillo_social_private.review_candidate_details()
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION
skillo_social_private.review_candidate_details()
TO authenticated;

CREATE OR REPLACE FUNCTION
public.get_skillo_review_candidates()
RETURNS TABLE(id uuid, full_name text)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $function$
    SELECT c.id, c.full_name
    FROM skillo_social_private.review_candidate_details() c
    ORDER BY c.full_name;
$function$;

REVOKE ALL ON FUNCTION
public.get_skillo_review_candidates()
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION
public.get_skillo_review_candidates()
TO authenticated;

COMMIT;