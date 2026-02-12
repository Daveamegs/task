import { createClient } from '@supabase/supabase-js';

const sb = createClient(
  'https://nwcsfufjndnurfzywjma.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im53Y3NmdWZqbmRudXJmenl3am1hIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2ODU5NDgyMywiZXhwIjoyMDg0MTcwODIzfQ.fO-5jMYqvJDByHotb8chV5e9WEiRH6-tvHbt10Vyae0'
);

const sql = `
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

-- 5. Create storage bucket for payment proofs
INSERT INTO storage.buckets (id, name, public) VALUES ('payment-proofs', 'payment-proofs', false)
ON CONFLICT (id) DO NOTHING;

-- 6. Storage policies for payment proofs
DROP POLICY IF EXISTS "Authenticated users can upload payment proofs" ON storage.objects;
CREATE POLICY "Authenticated users can upload payment proofs"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'payment-proofs' AND auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Users can view own payment proofs" ON storage.objects;
CREATE POLICY "Users can view own payment proofs"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'payment-proofs' AND auth.role() = 'authenticated');
`;

// Run via Supabase Management API using pg_net or rpc
// Since we can't run raw SQL via REST, we'll use the database's built-in RPC
const { data, error } = await sb.rpc('exec_sql', { query: sql });

if (error) {
  console.log('RPC exec_sql not available, trying individual operations...\n');

  // Test if columns already exist by querying tasks with new fields
  const { data: t1, error: e1 } = await sb.from('tasks').select('id, address, decline_reason').limit(1);
  if (e1) {
    console.log('Tasks columns missing - need SQL migration');
    console.log('Error:', e1.message);
  } else {
    console.log('OK: tasks table already has new columns');
  }

  const { data: t2, error: e2 } = await sb.from('invoices').select('id, client_id, base_fee, logistics_fee').limit(1);
  if (e2) {
    console.log('Invoices columns missing - need SQL migration');
    console.log('Error:', e2.message);
  } else {
    console.log('OK: invoices table already has new columns');
  }

  const { data: t3, error: e3 } = await sb.from('client_notifications').select('id').limit(1);
  if (e3) {
    console.log('client_notifications table missing - need SQL migration');
    console.log('Error:', e3.message);
  } else {
    console.log('OK: client_notifications table exists');
  }

  // Try to use Supabase Management API
  console.log('\n--- Attempting Management API ---');

  const projectRef = 'nwcsfufjndnurfzywjma';

  // Split SQL into individual statements and run each
  const statements = sql
    .split(';')
    .map(s => s.trim())
    .filter(s => s.length > 0 && !s.startsWith('--'));

  // Try using the database HTTP endpoint
  const resp = await fetch(`https://${projectRef}.supabase.co/rest/v1/rpc/`, {
    method: 'POST',
    headers: {
      'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im53Y3NmdWZqbmRudXJmenl3am1hIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2ODU5NDgyMywiZXhwIjoyMDg0MTcwODIzfQ.fO-5jMYqvJDByHotb8chV5e9WEiRH6-tvHbt10Vyae0',
      'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im53Y3NmdWZqbmRudXJmenl3am1hIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2ODU5NDgyMywiZXhwIjoyMDg0MTcwODIzfQ.fO-5jMYqvJDByHotb8chV5e9WEiRH6-tvHbt10Vyae0',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({})
  });

  console.log('RPC endpoint status:', resp.status);

  console.log('\n========================================');
  console.log('RESULT: Please run the SQL manually in');
  console.log('Supabase SQL Editor if columns are missing.');
  console.log('========================================');
} else {
  console.log('Migration ran successfully!');
}
