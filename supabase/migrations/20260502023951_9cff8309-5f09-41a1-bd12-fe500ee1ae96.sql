
-- has_role is intentionally callable by authenticated users because RLS policies invoke it
GRANT EXECUTE ON FUNCTION public.has_role(uuid, app_role) TO authenticated, anon;
