-- Same rule, evaluated once per query instead of once per row.
ALTER POLICY "Staff manage orders" ON public.orders
  USING ((SELECT public.is_staff(auth.uid()))) WITH CHECK ((SELECT public.is_staff(auth.uid())));
ALTER POLICY "Staff manage order_history" ON public.order_history
  USING ((SELECT public.is_staff(auth.uid()))) WITH CHECK ((SELECT public.is_staff(auth.uid())));
