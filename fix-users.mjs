import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  'https://nwcsfufjndnurfzywjma.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im53Y3NmdWZqbmRudXJmenl3am1hIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2ODU5NDgyMywiZXhwIjoyMDg0MTcwODIzfQ.fO-5jMYqvJDByHotb8chV5e9WEiRH6-tvHbt10Vyae0'
);

// Fix roles and names
const updates = [
  // Admins
  { email: 'naveen@stallioni.com', role: 'Admin', full_name: 'Naveen Kumar' },
  { email: 'admin@oneusglobal.com', role: 'Admin', full_name: 'System Admin' },
  { email: 'udofotemem@gmail.com', role: 'Admin', full_name: 'Emem Udofot' },

  // Managers
  { email: 'manager@oneusglobal.com', role: 'Manager', full_name: 'Oluwaseun Adeyemi' },

  // Agents
  { email: 'agent@oneusglobal.com', role: 'Agent', full_name: 'Emeka Nwankwo' },

  // Customers (fix role from Client to Customer + add names where missing)
  { email: 'heauxliving@gmail.com', role: 'Customer', full_name: 'Karen Ephraim' },
  { email: 'oneusglobalservltd@gmail.com', role: 'Customer', full_name: 'Smith Andrew' },
  { email: 'sampson@coldhubs.com', role: 'Customer', full_name: 'Stephen Omeka' },
  { email: 'sathies@stallioni.com', role: 'Customer', full_name: 'Sathies Kumar' },
  { email: 'subash@stallioni.com', role: 'Customer', full_name: 'Subash Raj' },
  { email: 'gokul@stallioni.com', role: 'Customer', full_name: 'Gokul Prasad' },
  { email: 'seba@stallioni.com', role: 'Customer', full_name: 'Seba Martin' },
  { email: 'test.stallioni@gmail.com', role: 'Customer', full_name: 'Test User' },
  { email: 'client@example.com', role: 'Customer', full_name: 'Demo Client' },
  { email: 'tamil@stallioni.com', role: 'Customer', full_name: 'Tamil Selvan' },
  { email: 'client@oneusglobal.com', role: 'Customer', full_name: 'Fatima Bello' },
];

for (const u of updates) {
  const { error } = await supabase
    .from('profiles')
    .update({ role: u.role, full_name: u.full_name, updated_at: new Date().toISOString() })
    .eq('email', u.email);

  if (error) {
    console.log(`FAIL ${u.email}: ${error.message}`);
  } else {
    console.log(`OK   ${u.email} → ${u.role} (${u.full_name})`);
  }
}

// Verify
const { data } = await supabase.from('profiles').select('full_name, email, role').order('role');
console.log('\n--- All Users ---');
data.forEach(u => console.log(`${(u.role || '').padEnd(10)} ${(u.full_name || '—').padEnd(22)} ${u.email}`));
