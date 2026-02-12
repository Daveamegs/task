const ref = 'nwcsfufjndnurfzywjma';
const key = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im53Y3NmdWZqbmRudXJmenl3am1hIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2ODU5NDgyMywiZXhwIjoyMDg0MTcwODIzfQ.fO-5jMYqvJDByHotb8chV5e9WEiRH6-tvHbt10Vyae0';

// Check OpenAPI spec
const resp = await fetch(`https://${ref}.supabase.co/rest/v1/`, {
  headers: { 'apikey': key }
});
const spec = await resp.json();

console.log('All tables:', Object.keys(spec.definitions || {}).join(', '));
console.log();

for (const table of ['tasks', 'invoices', 'client_notifications']) {
  if (spec.definitions?.[table]) {
    console.log(`${table}:`, Object.keys(spec.definitions[table].properties).join(', '));
  } else {
    console.log(`${table}: NOT FOUND`);
  }
}

// Also try RPC
console.log('\nTrying check_migration RPC...');
const resp2 = await fetch(`https://${ref}.supabase.co/rest/v1/rpc/check_migration`, {
  method: 'POST',
  headers: {
    'apikey': key,
    'Authorization': `Bearer ${key}`,
    'Content-Type': 'application/json'
  },
  body: '{}'
});
console.log('Status:', resp2.status);
console.log('Body:', await resp2.text());
