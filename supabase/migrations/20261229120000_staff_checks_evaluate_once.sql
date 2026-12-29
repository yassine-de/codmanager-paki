-- Same rules, is_staff() evaluated once per query instead of once per row.
ALTER POLICY "Staff manage agent_activity_log" ON public.agent_activity_log
  USING ((SELECT public.is_staff(auth.uid())));

CREATE OR REPLACE FUNCTION public.get_confirmation_status_events()
 RETURNS TABLE(order_id text, new_value text, created_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT h.order_id, h.new_value, h.created_at
  FROM public.order_history h
  WHERE h.field_changed = 'confirmation_status'
    AND (
      (SELECT public.is_staff(auth.uid()))
      OR EXISTS (
        SELECT 1 FROM public.orders o
        WHERE o.order_id = h.order_id AND o.seller_id = auth.uid()
      )
    );
$function$;

CREATE OR REPLACE FUNCTION public.get_delivery_status_events()
 RETURNS TABLE(order_id text, new_value text, created_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT h.order_id, h.new_value, h.created_at
  FROM public.order_history h
  WHERE h.field_changed = 'delivery_status'
    AND (
      (SELECT public.is_staff(auth.uid()))
      OR EXISTS (
        SELECT 1 FROM public.orders o
        WHERE o.order_id = h.order_id AND o.seller_id = auth.uid()
      )
    );
$function$;
