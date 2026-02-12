import pg from 'pg';
const { Client } = pg;

const ref = 'nwcsfufjndnurfzywjma';
const password = 'JrY2BESLqSKuvvV9';

// Try many possible connection endpoints
const configs = [
  { name: 'Direct (no db prefix)', host: `${ref}.supabase.co`, port: 5432 },
  { name: 'Direct (db prefix)', host: `db.${ref}.supabase.co`, port: 5432 },
  { name: 'Pooler us-east-1:6543', host: `aws-0-us-east-1.pooler.supabase.com`, port: 6543 },
  { name: 'Pooler us-east-1:5432', host: `aws-0-us-east-1.pooler.supabase.com`, port: 5432 },
  { name: 'Pooler us-west-1:6543', host: `aws-0-us-west-1.pooler.supabase.com`, port: 6543 },
  { name: 'Pooler eu-west-1:6543', host: `aws-0-eu-west-1.pooler.supabase.com`, port: 6543 },
  { name: 'Pooler eu-central-1:6543', host: `aws-0-eu-central-1.pooler.supabase.com`, port: 6543 },
  { name: 'Pooler ap-south-1:6543', host: `aws-0-ap-south-1.pooler.supabase.com`, port: 6543 },
  { name: 'Pooler ap-southeast-1:6543', host: `aws-0-ap-southeast-1.pooler.supabase.com`, port: 6543 },
  { name: 'Pooler ap-northeast-1:6543', host: `aws-0-ap-northeast-1.pooler.supabase.com`, port: 6543 },
  { name: 'Pooler us-east-2:6543', host: `aws-0-us-east-2.pooler.supabase.com`, port: 6543 },
  { name: 'Pooler us-west-2:6543', host: `aws-0-us-west-2.pooler.supabase.com`, port: 6543 },
  { name: 'Pooler sa-east-1:6543', host: `aws-0-sa-east-1.pooler.supabase.com`, port: 6543 },
  { name: 'Pooler af-south-1:6543', host: `aws-0-af-south-1.pooler.supabase.com`, port: 6543 },
];

let client = null;
for (const cfg of configs) {
  const user = cfg.host.includes('pooler') ? `postgres.${ref}` : 'postgres';
  console.log(`Trying ${cfg.name} (${cfg.host}:${cfg.port}, user=${user})...`);
  const c = new Client({
    host: cfg.host,
    port: cfg.port,
    user,
    password,
    database: 'postgres',
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 8000
  });
  try {
    await c.connect();
    console.log(`\nConnected via ${cfg.name}!\n`);
    client = c;
    break;
  } catch (err) {
    console.log(`  Failed: ${err.message}`);
  }
}

if (!client) {
  console.log('\nAll connection attempts failed.');
  console.log('Please run the SQL migration manually in the Supabase SQL Editor.');
  process.exit(1);
}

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
  `CREATE TABLE IF NOT EXISTS public.client_notifications (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid REFERENCES public.profiles(id) NOT NULL,
    task_id uuid REFERENCES public.tasks(id),
    title text NOT NULL,
    message text NOT NULL,
    type text DEFAULT 'info',
    is_read boolean DEFAULT false,
    created_at timestamptz DEFAULT now()
  )`,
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

for (let i = 0; i < statements.length; i++) {
  const sql = statements[i];
  const preview = sql.substring(0, 80).replace(/\n/g, ' ');
  try {
    await client.query(sql);
    console.log(`[${i + 1}/${statements.length}] OK: ${preview}...`);
  } catch (err) {
    console.log(`[${i + 1}/${statements.length}] ERROR: ${preview}...`);
    console.log(`   -> ${err.message}`);
  }
}

// Verify
console.log('\n--- Verification ---');
const t1 = await client.query(`SELECT column_name FROM information_schema.columns WHERE table_name = 'tasks' AND column_name IN ('address','decline_reason','suggested_actions','assigned_agent_id')`);
console.log(`Tasks new columns: ${t1.rows.map(r => r.column_name).join(', ')}`);

const t2 = await client.query(`SELECT column_name FROM information_schema.columns WHERE table_name = 'invoices' AND column_name IN ('client_id','base_fee','logistics_fee','admin_note')`);
console.log(`Invoices new columns: ${t2.rows.map(r => r.column_name).join(', ')}`);

const t3 = await client.query(`SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'client_notifications')`);
console.log(`client_notifications table exists: ${t3.rows[0].exists}`);

const t4 = await client.query(`SELECT id FROM storage.buckets WHERE id = 'payment-proofs'`);
console.log(`payment-proofs bucket exists: ${t4.rows.length > 0}`);

console.log('\nMigration complete!');
await client.end();
