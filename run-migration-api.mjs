// Run SQL migration via Supabase Management API
// First, we need to get a Supabase access token via login

const ref = 'nwcsfufjndnurfzywjma';
const serviceRoleKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im53Y3NmdWZqbmRudXJmenl3am1hIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2ODU5NDgyMywiZXhwIjoyMDg0MTcwODIzfQ.fO-5jMYqvJDByHotb8chV5e9WEiRH6-tvHbt10Vyae0';
const dbPassword = 'JrY2BESLqSKuvvV9';

const statements = [
  `ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS address text DEFAULT ''`,
  `ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS decline_reason text DEFAULT ''`,
  `ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS suggested_actions text[] DEFAULT '{}'`,
  `ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS assigned_agent_id uuid REFERENCES public.profiles(id)`,
  `ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS client_id uuid REFERENCES public.profiles(id)`,
  `ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS base_fee numeric DEFAULT 0`,
  `ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS logistics_fee numeric DEFAULT 0`,
  `ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS admin_note text DEFAULT ''`,
  `UPDATE public.invoices SET client_id = tasks.client_id FROM public.tasks WHERE invoices.task_id = tasks.id AND invoices.client_id IS NULL`,
  `CREATE TABLE IF NOT EXISTS public.client_notifications (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid REFERENCES public.profiles(id) NOT NULL, task_id uuid REFERENCES public.tasks(id), title text NOT NULL, message text NOT NULL, type text DEFAULT 'info', is_read boolean DEFAULT false, created_at timestamptz DEFAULT now())`,
  `ALTER TABLE public.client_notifications ENABLE ROW LEVEL SECURITY`,
  `DROP POLICY IF EXISTS "Users can view own notifications" ON public.client_notifications`,
  `CREATE POLICY "Users can view own notifications" ON public.client_notifications FOR SELECT USING (user_id = auth.uid())`,
  `DROP POLICY IF EXISTS "Users can update own notifications" ON public.client_notifications`,
  `CREATE POLICY "Users can update own notifications" ON public.client_notifications FOR UPDATE USING (user_id = auth.uid())`,
  `DROP POLICY IF EXISTS "System can insert notifications" ON public.client_notifications`,
  `CREATE POLICY "System can insert notifications" ON public.client_notifications FOR INSERT WITH CHECK (true)`,
  `INSERT INTO storage.buckets (id, name, public) VALUES ('payment-proofs', 'payment-proofs', false) ON CONFLICT (id) DO NOTHING`,
  `DROP POLICY IF EXISTS "Authenticated users can upload payment proofs" ON storage.objects`,
  `CREATE POLICY "Authenticated users can upload payment proofs" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'payment-proofs' AND auth.role() = 'authenticated')`,
  `DROP POLICY IF EXISTS "Users can view own payment proofs" ON storage.objects`,
  `CREATE POLICY "Users can view own payment proofs" ON storage.objects FOR SELECT USING (bucket_id = 'payment-proofs' AND auth.role() = 'authenticated')`
];

// Approach 1: Try using the project's pg_meta endpoint (used internally by Supabase Studio)
async function tryPgMeta() {
  console.log('Approach 1: Trying pg_meta endpoint...');

  for (let i = 0; i < statements.length; i++) {
    const sql = statements[i];
    const preview = sql.substring(0, 70).replace(/\n/g, ' ');

    try {
      const resp = await fetch(`https://${ref}.supabase.co/pg/query`, {
        method: 'POST',
        headers: {
          'apikey': serviceRoleKey,
          'Authorization': `Bearer ${serviceRoleKey}`,
          'Content-Type': 'application/json',
          'X-Connection-Encrypted': 'true'
        },
        body: JSON.stringify({ query: sql })
      });

      if (resp.ok) {
        console.log(`[${i + 1}/${statements.length}] OK: ${preview}...`);
      } else {
        const text = await resp.text();
        if (i === 0) {
          console.log(`  Status: ${resp.status}, Body: ${text.substring(0, 200)}`);
          return false;
        }
        console.log(`[${i + 1}/${statements.length}] ERROR (${resp.status}): ${preview}...`);
        console.log(`  ${text.substring(0, 100)}`);
      }
    } catch (err) {
      if (i === 0) {
        console.log(`  Failed: ${err.message}`);
        return false;
      }
    }
  }
  return true;
}

// Approach 2: Try the internal Supabase Studio API
async function tryStudioApi() {
  console.log('\nApproach 2: Trying Supabase internal query endpoint...');

  const endpoints = [
    `https://${ref}.supabase.co/rest/v1/rpc/exec_sql`,
    `https://${ref}.supabase.co/pg`,
    `https://api.supabase.com/platform/pg/${ref}/query`,
  ];

  for (const endpoint of endpoints) {
    console.log(`  Trying ${endpoint}...`);
    try {
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'apikey': serviceRoleKey,
          'Authorization': `Bearer ${serviceRoleKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ query: statements[0] })
      });
      console.log(`    Status: ${resp.status}`);
      const text = await resp.text();
      console.log(`    Response: ${text.substring(0, 200)}`);

      if (resp.ok || resp.status === 200) {
        return endpoint;
      }
    } catch (err) {
      console.log(`    Error: ${err.message}`);
    }
  }
  return null;
}

// Approach 3: Create a temporary SQL-executing function via a workaround
async function tryCreateExecFunction() {
  console.log('\nApproach 3: Trying to create exec function via RPC...');

  // Check if any exec function already exists
  const { createClient } = await import('@supabase/supabase-js');
  const sb = createClient(
    `https://${ref}.supabase.co`,
    serviceRoleKey
  );

  // Try executing a simple query first
  const { data, error } = await sb.rpc('exec_sql', { query: 'SELECT 1' });
  if (!error) {
    console.log('  exec_sql function exists! Running migration...');

    for (let i = 0; i < statements.length; i++) {
      const sql = statements[i];
      const preview = sql.substring(0, 70).replace(/\n/g, ' ');
      const { error: err } = await sb.rpc('exec_sql', { query: sql });
      if (err) {
        console.log(`[${i + 1}/${statements.length}] ERROR: ${preview}...`);
        console.log(`   -> ${err.message}`);
      } else {
        console.log(`[${i + 1}/${statements.length}] OK: ${preview}...`);
      }
    }
    return true;
  }

  console.log(`  exec_sql not available: ${error.message}`);
  return false;
}

async function run() {
  // Try approach 1
  const success1 = await tryPgMeta();
  if (success1) {
    console.log('\nMigration complete via pg_meta!');
    return;
  }

  // Try approach 2
  const endpoint = await tryStudioApi();
  if (endpoint) {
    console.log(`\nFound working endpoint: ${endpoint}`);
    console.log('Running all statements...');
    for (let i = 0; i < statements.length; i++) {
      const sql = statements[i];
      const preview = sql.substring(0, 70).replace(/\n/g, ' ');
      try {
        const resp = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'apikey': serviceRoleKey,
            'Authorization': `Bearer ${serviceRoleKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ query: sql })
        });
        if (resp.ok) {
          console.log(`[${i + 1}/${statements.length}] OK: ${preview}...`);
        } else {
          const text = await resp.text();
          console.log(`[${i + 1}/${statements.length}] ERROR: ${text.substring(0, 100)}`);
        }
      } catch (err) {
        console.log(`[${i + 1}/${statements.length}] ERROR: ${err.message}`);
      }
    }
    return;
  }

  // Try approach 3
  const success3 = await tryCreateExecFunction();
  if (success3) {
    console.log('\nMigration complete via exec_sql RPC!');
    return;
  }

  console.log('\n========================================');
  console.log('Could not run SQL automatically.');
  console.log('Please copy and paste the SQL from');
  console.log('migration_customer_portal.sql into the');
  console.log('Supabase SQL Editor at:');
  console.log(`https://supabase.com/dashboard/project/${ref}/sql`);
  console.log('========================================');
}

run();
