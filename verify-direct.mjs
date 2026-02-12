const ref = 'nwcsfufjndnurfzywjma';
const key = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im53Y3NmdWZqbmRudXJmenl3am1hIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2ODU5NDgyMywiZXhwIjoyMDg0MTcwODIzfQ.fO-5jMYqvJDByHotb8chV5e9WEiRH6-tvHbt10Vyae0';
const ts = Date.now();

// 1. Try fetching OpenAPI spec with cache buster
console.log('Fetching OpenAPI spec (cache bust)...');
const resp = await fetch(`https://${ref}.supabase.co/rest/v1/?_=${ts}`, {
  headers: {
    'apikey': key,
    'Cache-Control': 'no-cache, no-store',
    'Pragma': 'no-cache'
  }
});
const spec = await resp.json();
const taskCols = spec.definitions?.tasks ? Object.keys(spec.definitions.tasks.properties) : [];
console.log('Tasks columns:', taskCols.join(', '));
console.log('Has address?', taskCols.includes('address'));
console.log('Has client_notifications?', !!spec.definitions?.client_notifications);

// 2. Try calling check_migration RPC directly
console.log('\nTrying RPC call directly...');
const resp2 = await fetch(`https://${ref}.supabase.co/rest/v1/rpc/check_migration?_=${ts}`, {
  method: 'POST',
  headers: {
    'apikey': key,
    'Authorization': `Bearer ${key}`,
    'Content-Type': 'application/json',
    'Cache-Control': 'no-cache'
  },
  body: '{}'
});
console.log('RPC status:', resp2.status);
const body = await resp2.text();
console.log('RPC response:', body.substring(0, 500));

// 3. Try selecting tasks with address via direct REST
console.log('\nTrying direct REST select with address...');
const resp3 = await fetch(`https://${ref}.supabase.co/rest/v1/tasks?select=id,address&limit=1&_=${ts}`, {
  headers: {
    'apikey': key,
    'Authorization': `Bearer ${key}`,
    'Cache-Control': 'no-cache'
  }
});
console.log('Direct select status:', resp3.status);
const body3 = await resp3.text();
console.log('Direct select response:', body3.substring(0, 300));
