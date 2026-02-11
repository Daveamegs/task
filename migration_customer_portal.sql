-- Customer Portal Migration
-- Run this in Supabase SQL Editor

-- 1. Add missing columns to tasks table
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS address text DEFAULT '';
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS decline_reason text DEFAULT '';
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS suggested_actions text[] DEFAULT '{}';
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS assigned_agent_id uuid REFERENCES public.profiles(id);

-- 2. Add missing columns to invoices table
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS client_id uuid REFERENCES public.profiles(id);
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS base_fee numeric DEFAULT 0;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS logistics_fee numeric DEFAULT 0;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS admin_note text DEFAULT '';

-- 3. Backfill invoices.client_id from tasks
UPDATE public.invoices SET client_id = tasks.client_id
FROM public.tasks WHERE invoices.task_id = tasks.id AND invoices.client_id IS NULL;

-- 4. Create client_notifications table
CREATE TABLE IF NOT EXISTS public.client_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) NOT NULL,
  task_id uuid REFERENCES public.tasks(id),
  title text NOT NULL,
  message text NOT NULL,
  type text DEFAULT 'info',
  is_read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.client_notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own notifications" ON public.client_notifications;
CREATE POLICY "Users can view own notifications"
  ON public.client_notifications FOR SELECT
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can update own notifications" ON public.client_notifications;
CREATE POLICY "Users can update own notifications"
  ON public.client_notifications FOR UPDATE
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "System can insert notifications" ON public.client_notifications;
CREATE POLICY "System can insert notifications"
  ON public.client_notifications FOR INSERT
  WITH CHECK (true);

-- 5. Create storage bucket for payment proofs (if not exists)
INSERT INTO storage.buckets (id, name, public) VALUES ('payment-proofs', 'payment-proofs', false)
ON CONFLICT (id) DO NOTHING;

-- 6. Storage policy for payment proofs
DROP POLICY IF EXISTS "Authenticated users can upload payment proofs" ON storage.objects;
CREATE POLICY "Authenticated users can upload payment proofs"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'payment-proofs' AND auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Users can view own payment proofs" ON storage.objects;
CREATE POLICY "Users can view own payment proofs"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'payment-proofs' AND auth.role() = 'authenticated');
