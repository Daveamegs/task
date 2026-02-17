import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https://uwebusdldwclhtcpkmxl.supabase.co";
const serviceRoleKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV3ZWJ1c2RsZHdjbGh0Y3BrbXhsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MDg2ODgzMiwiZXhwIjoyMDg2NDQ0ODMyfQ.YCAvOw7kwnBSdZlpZ2LPXhzuquoNMJa0nAPbKDZHzbg";

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// Get user ID for admin@oneusglobal.com
const { data: users } = await supabase.auth.admin.listUsers();
const admin = users.users.find(u => u.email === 'admin@oneusglobal.com');

if (!admin) {
  console.log("Admin user not found in auth.users");
  process.exit(1);
}

console.log("Found admin user:", admin.id, admin.email);

// Reset password
const { data, error } = await supabase.auth.admin.updateUserById(admin.id, {
  password: 'Admin@12345'
});

if (error) {
  console.log("Error resetting password:", error.message);
} else {
  console.log("Password reset successfully to Admin@12345");
}
