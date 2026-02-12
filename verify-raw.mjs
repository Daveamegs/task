import { createClient } from '@supabase/supabase-js';

const sb = createClient(
  'https://nwcsfufjndnurfzywjma.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im53Y3NmdWZqbmRudXJmenl3am1hIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2ODU5NDgyMywiZXhwIjoyMDg0MTcwODIzfQ.fO-5jMYqvJDByHotb8chV5e9WEiRH6-tvHbt10Vyae0'
);

// Use RPC to query information_schema directly (bypasses PostgREST cache)
// First check if we can query tasks with select *
const { data: t1, error: e1 } = await sb.from('tasks').select('*').limit(1);
console.log('tasks select * columns:', t1 && t1.length > 0 ? Object.keys(t1[0]).join(', ') : '(no rows or error)');
if (e1) console.log('  error:', e1.message);

// Try querying with the new column names using raw filter
const { data: t2, error: e2 } = await sb.from('tasks').select('id').limit(1);
console.log('\ntasks select id:', e2 ? `ERROR: ${e2.message}` : `OK (${t2.length} rows)`);

// Check the PostgREST schema endpoint directly
console.log('\nChecking PostgREST OpenAPI spec for tasks columns...');
try {
  const resp = await fetch('https://nwcsfufjndnurfzywjma.supabase.co/rest/v1/', {
    headers: {
      'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im53Y3NmdWZqbmRudXJmenl3am1hIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2ODU5NDgyMywiZXhwIjoyMDg0MTcwODIzfQ.fO-5jMYqvJDByHotb8chV5e9WEiRH6-tvHbt10Vyae0'
    }
  });
  const spec = await resp.json();

  if (spec.definitions && spec.definitions.tasks) {
    const taskCols = Object.keys(spec.definitions.tasks.properties || {});
    console.log('Tasks columns in API spec:', taskCols.join(', '));
    console.log('Has address?', taskCols.includes('address'));
    console.log('Has decline_reason?', taskCols.includes('decline_reason'));
  } else {
    console.log('Tasks not found in spec. Available tables:', Object.keys(spec.definitions || {}).join(', '));
  }

  if (spec.definitions && spec.definitions.client_notifications) {
    console.log('\nclient_notifications found in API spec!');
  } else {
    console.log('\nclient_notifications NOT in API spec');
  }

  if (spec.definitions && spec.definitions.invoices) {
    const invCols = Object.keys(spec.definitions.invoices.properties || {});
    console.log('\nInvoices columns in API spec:', invCols.join(', '));
    console.log('Has client_id?', invCols.includes('client_id'));
  }
} catch (err) {
  console.log('Error fetching spec:', err.message);
}
