import { createClient } from '@supabase/supabase-js';

const sb = createClient(
  'https://nwcsfufjndnurfzywjma.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im53Y3NmdWZqbmRudXJmenl3am1hIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2ODU5NDgyMywiZXhwIjoyMDg0MTcwODIzfQ.fO-5jMYqvJDByHotb8chV5e9WEiRH6-tvHbt10Vyae0'
);

const { data, error } = await sb.rpc('check_migration');
if (error) {
  console.log('RPC error:', error.message);
} else {
  console.log(JSON.stringify(data, null, 2));
}
