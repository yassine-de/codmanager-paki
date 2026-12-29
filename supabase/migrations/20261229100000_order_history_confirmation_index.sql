-- Confirmation Analytics pages through these events ordered by created_at.
CREATE INDEX IF NOT EXISTS idx_order_history_confirmation_events
  ON public.order_history (created_at, id)
  WHERE field_changed IN ('confirmation_status', 'agent_lock');
