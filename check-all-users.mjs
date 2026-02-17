import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https://uwebusdldwclhtcpkmxl.supabase.co";
const serviceRoleKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV3ZWJ1c2RsZHdjbGh0Y3BrbXhsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MDg2ODgzMiwiZXhwIjoyMDg2NDQ0ODMyfQ.YCAvOw7kwnBSdZlpZ2LPXhzuquoNMJa0nAPbKDZHzbg";

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const { data } = await supabase.from("profiles").select("email, role, full_name").order("role");
console.log("All users:");
data.forEach((u) => console.log(`  ${u.role.padEnd(12)} | ${u.email.padEnd(35)} | ${u.full_name}`));

// Reset passwords for test users
const testUsers = [
  { email: 'admin@oneusglobal.com', password: 'Admin@12345' },
  { email: 'adebayo.johnson@oneus.com', password: 'Client@123' },
  { email: 'emeka.nwankwo@oneus.com', password: 'Agent@123' },
  { email: 'oluwaseun.adeyemi@oneus.com', password: 'Manager@123' },
];

const { data: users } = await supabase.auth.admin.listUsers();
for (const tu of testUsers) {
  const found = users.users.find(u => u.email === tu.email);
  if (found) {
    await supabase.auth.admin.updateUserById(found.id, { password: tu.password });
    console.log(`Reset password for ${tu.email}`);
  }
}
