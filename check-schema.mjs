import { createClient } from '@supabase/supabase-js';

const sb = createClient(
  'https://nwcsfufjndnurfzywjma.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im53Y3NmdWZqbmRudXJmenl3am1hIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2ODU5NDgyMywiZXhwIjoyMDg0MTcwODIzfQ.fO-5jMYqvJDByHotb8chV5e9WEiRH6-tvHbt10Vyae0'
);

// Check what columns tasks table currently has
const { data: t1, error: e1 } = await sb.from('tasks').select('*').limit(1);
if (e1) {
  console.log('tasks table error:', e1.message);
} else {
  console.log('tasks table columns:', t1.length > 0 ? Object.keys(t1[0]).join(', ') : '(empty table, checking with select...)');
}

// Try selecting all columns explicitly
const { data: t1b, error: e1b } = await sb.from('tasks').select('id, client_id, service_type, location, instructions, status, created_at').limit(1);
if (e1b) {
  console.log('tasks basic columns error:', e1b.message);
} else {
  console.log('tasks basic columns OK:', Object.keys(t1b[0] || {}).join(', '));
  console.log('tasks row count check:', t1b.length);
}

// Check invoices table
const { data: t2, error: e2 } = await sb.from('invoices').select('*').limit(1);
if (e2) {
  console.log('invoices table error:', e2.message);
} else {
  console.log('invoices table columns:', t2.length > 0 ? Object.keys(t2[0]).join(', ') : '(empty table)');
}

// Check what tables exist
const { data: t3, error: e3 } = await sb.from('profiles').select('id, role').limit(2);
if (e3) {
  console.log('profiles error:', e3.message);
} else {
  console.log('profiles sample:', t3);
}

// Try accessing client_notifications
const { data: t4, error: e4 } = await sb.from('client_notifications').select('*').limit(1);
console.log('client_notifications:', e4 ? `ERROR: ${e4.message}` : 'OK');
