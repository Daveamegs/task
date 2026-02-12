import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  'https://bmvkzzcivxrellwbadpk.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJtdmt6emNpdnhyZWxsd2JhZHBrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA0MjYwOTYsImV4cCI6MjA4NjAwMjA5Nn0.HGL1TI1GVbKkWVItwuy53Mtfan_4f4UQ8MDd25rIjng'
);

const users = [
  { name: 'Adebayo Johnson', email: 'adebayo.johnson@oneus.com', role: 'Customer', password: 'Customer@123' },
  { name: 'Fatima Bello', email: 'fatima.bello@oneus.com', role: 'Customer', password: 'Customer@123' },
  { name: 'Chidi Okafor', email: 'chidi.okafor@oneus.com', role: 'Customer', password: 'Customer@123' },
  { name: 'Grace Eze', email: 'grace.eze@oneus.com', role: 'Customer', password: 'Customer@123' },
  { name: 'Emeka Nwankwo', email: 'emeka.nwankwo@oneus.com', role: 'Agent', password: 'Agent@123' },
  { name: 'Aisha Mohammed', email: 'aisha.mohammed@oneus.com', role: 'Agent', password: 'Agent@123' },
  { name: 'Oluwaseun Adeyemi', email: 'oluwaseun.adeyemi@oneus.com', role: 'Manager', password: 'Manager@123' },
];

for (const u of users) {
  console.log(`Creating ${u.name} (${u.role})...`);

  // Sign up the user
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email: u.email,
    password: u.password,
    options: { data: { full_name: u.name, role: u.role } },
  });

  if (authError) {
    console.log(`  Auth error: ${authError.message}`);
    continue;
  }

  if (authData.user) {
    // Upsert profile
    const { error: profileError } = await supabase.from('profiles').upsert({
      id: authData.user.id,
      full_name: u.name,
      email: u.email,
      role: u.role,
    });

    if (profileError) {
      console.log(`  Profile error: ${profileError.message}`);
    } else {
      console.log(`  OK - ${authData.user.id}`);
    }
  }
}

console.log('\nDone! Now sign in as admin and check User Management.');
