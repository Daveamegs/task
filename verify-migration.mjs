import { createClient } from '@supabase/supabase-js';

const sb = createClient(
  'https://nwcsfufjndnurfzywjma.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im53Y3NmdWZqbmRudXJmenl3am1hIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2ODU5NDgyMywiZXhwIjoyMDg0MTcwODIzfQ.fO-5jMYqvJDByHotb8chV5e9WEiRH6-tvHbt10Vyae0'
);

console.log('Verifying migration...\n');

// 1. Check tasks new columns
const { data: t1, error: e1 } = await sb.from('tasks').select('id, address, decline_reason, suggested_actions, assigned_agent_id').limit(1);
if (e1) {
  console.log('FAIL: tasks columns missing -', e1.message);
} else {
  console.log('OK: tasks table has address, decline_reason, suggested_actions, assigned_agent_id');
}

// 2. Check invoices new columns
const { data: t2, error: e2 } = await sb.from('invoices').select('id, client_id, base_fee, logistics_fee, admin_note').limit(1);
if (e2) {
  console.log('FAIL: invoices columns missing -', e2.message);
} else {
  console.log('OK: invoices table has client_id, base_fee, logistics_fee, admin_note');
}

// 3. Check client_notifications table
const { data: t3, error: e3 } = await sb.from('client_notifications').select('id').limit(1);
if (e3) {
  console.log('FAIL: client_notifications table missing -', e3.message);
} else {
  console.log('OK: client_notifications table exists');
}

// 4. Check storage bucket
const { data: t4, error: e4 } = await sb.storage.from('payment-proofs').list('', { limit: 1 });
if (e4) {
  console.log('FAIL: payment-proofs bucket missing -', e4.message);
} else {
  console.log('OK: payment-proofs storage bucket exists');
}

console.log('\nVerification complete!');
