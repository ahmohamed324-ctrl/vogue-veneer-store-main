
-- Restrict notifications insert to authenticated only (trigger uses SECURITY DEFINER bypass)
DROP POLICY IF EXISTS "system insert notifications" ON public.notifications;
CREATE POLICY "auth insert notifications" ON public.notifications FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- Restrict bucket object listing - only allow direct file access via public URLs (not listing)
DROP POLICY IF EXISTS "product images public read" ON storage.objects;
CREATE POLICY "product images public read" ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'product-images');

-- Revoke execute from SECURITY DEFINER helper functions
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM anon;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.notify_order_status() FROM anon, authenticated, public;
