import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https://uwebusdldwclhtcpkmxl.supabase.co";
const serviceRoleKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV3ZWJ1c2RsZHdjbGh0Y3BrbXhsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MDg2ODgzMiwiZXhwIjoyMDg2NDQ0ODMyfQ.YCAvOw7kwnBSdZlpZ2LPXhzuquoNMJa0nAPbKDZHzbg";

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const { data, error } = await supabase
  .from("profiles")
  .select("email, role, full_name")
  .in("role", ["Admin", "Super Admin"]);

if (error) {
  console.log("Error:", error.message);
} else {
  console.log("Admin/Super Admin accounts:");
  data.forEach((u) => console.log(`  ${u.role} | ${u.email} | ${u.full_name}`));
}
