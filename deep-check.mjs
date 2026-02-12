import { createClient } from '@supabase/supabase-js';

const ref = 'nwcsfufjndnurfzywjma';
const serviceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im53Y3NmdWZqbmRudXJmenl3am1hIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2ODU5NDgyMywiZXhwIjoyMDg0MTcwODIzfQ.fO-5jMYqvJDByHotb8chV5e9WEiRH6-tvHbt10Vyae0';

// 1. Check OpenAPI spec to see all tables and their columns
console.log('=== Checking PostgREST OpenAPI Spec ===\n');
const resp = await fetch(`https://${ref}.supabase.co/rest/v1/`, {
  headers: { 'apikey': serviceKey }
});
const spec = await resp.json();

if (spec.definitions) {
  for (const [table, def] of Object.entries(spec.definitions)) {
    const cols = Object.keys(def.properties || {});
    console.log(`${table}: ${cols.join(', ')}`);
  }
} else {
  console.log('No definitions in spec');
  console.log(JSON.stringify(spec).substring(0, 500));
}

// 2. Try to insert with the new column
console.log('\n=== Trying to insert task with address field ===');
const sb = createClient(`https://${ref}.supabase.co`, serviceKey);
const { data, error } = await sb.from('tasks').insert({
  client_id: '2f9f35ae-0bcf-4c78-9989-ddf5105972c8',
  service_type: 'Test',
  location: 'Test',
  instructions: 'Test migration',
  status: 'Draft',
  address: 'Test Address'
}).select();

if (error) {
  console.log('Insert error:', error.message);
  console.log('Details:', error.details);
} else {
  console.log('Insert OK:', data);
}

// 3. Check if project is actually nwcsfufjndnurfzywjma
console.log('\n=== Project Identity Check ===');
const resp2 = await fetch(`https://${ref}.supabase.co/rest/v1/profiles?select=email&limit=3`, {
  headers: {
    'apikey': serviceKey,
    'Authorization': `Bearer ${serviceKey}`
  }
});
const profiles = await resp2.json();
console.log('Sample profiles:', profiles.slice(0, 3).map(p => p.email));
