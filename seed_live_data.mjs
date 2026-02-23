import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  "https://uwebusdldwclhtcpkmxl.supabase.co",
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV3ZWJ1c2RsZHdjbGh0Y3BrbXhsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MDg2ODgzMiwiZXhwIjoyMDg2NDQ0ODMyfQ.YCAvOw7kwnBSdZlpZ2LPXhzuquoNMJa0nAPbKDZHzbg"
);

// Real user IDs
const CLIENT_1 = "7287a342-1102-442d-9777-8aca86492823"; // Adebayo Johnson
const CLIENT_2 = "e0b6ede7-23f9-43d5-abdc-8d8f91df277d"; // Fatima Bello
const CLIENT_3 = "bc7d7038-2a7e-42ea-a05b-5fff485552e3"; // Chidi Okafor
const AGENT_1 = "472eb2f7-ea7a-451b-858c-0048c15e2d2a";  // Emeka Nwankwo
const AGENT_2 = "c6bcb350-b3c8-4ab0-9ab5-63b4a8d946ab";  // Aisha Mohammed
const MANAGER = "3c1eb512-ba5f-461a-9213-2d610c16f91b";   // Oluwaseun Adeyemi
const ADMIN = "6b155cd7-3eec-4322-828c-6fa71f4f64f4";     // System Admin

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString();
}

async function clearAll() {
  console.log("Clearing all data...");
  const del = (t) => supabase.from(t).delete().neq("id", "00000000-0000-0000-0000-000000000000");
  const delNoId = (t, col) => supabase.from(t).delete().neq(col, "00000000-0000-0000-0000-000000000000");
  await del("task_notes");
  await del("task_status_history");
  await delNoId("task_assignments", "task_id");
  await del("reports");
  await del("payments");
  await del("invoices");
  await del("approvals");
  await del("client_notifications");
  await del("notifications");
  await del("tasks");
  console.log("All data cleared.\n");
}

async function insertTask(task) {
  const { data, error } = await supabase.from("tasks").insert(task).select("id").single();
  if (error) { console.error("Task error:", error.message, task.service_type); return null; }
  return data.id;
}

async function addHistory(taskId, entries) {
  for (const e of entries) {
    await supabase.from("task_status_history").insert({
      task_id: taskId, status: e.status, changed_by: e.by, note: e.note, created_at: e.at,
    });
  }
}

async function seed() {
  await clearAll();

  // ===== 1. SUBMITTED — Document Filing =====
  const t1 = await insertTask({
    client_id: CLIENT_1, service_type: "Document Filing", location: "Lagos",
    instructions: "File annual returns with CAC for Stallioni Technologies Ltd. Collect stamped copies.",
    status: "Submitted", created_at: daysAgo(0),
  });
  if (t1) {
    await addHistory(t1, [
      { status: "Submitted", by: CLIENT_1, note: "Task submitted by client", at: daysAgo(0) },
    ]);
    await supabase.from("approvals").insert({ title: "New Task Request", type: "Quote", priority: "Normal", description: "Document Filing in Lagos — File annual returns with CAC", task_id: t1, created_by: CLIENT_1, created_at: daysAgo(0) });
    await supabase.from("notifications").insert({ title: "New Task Submitted", description: "New Document Filing request in Lagos.", type: "task_update", target_role: "Admin", is_read: false, created_at: daysAgo(0) });
    await supabase.from("client_notifications").insert({ user_id: CLIENT_1, task_id: t1, title: "Task Submitted", message: "Your Document Filing request has been submitted successfully.", type: "task_update", is_read: false });
    console.log("1. Submitted:", t1);
  }

  // ===== 2. SUBMITTED — Property Visit =====
  const t2 = await insertTask({
    client_id: CLIENT_2, service_type: "Property Visit", location: "Abuja (FCT)",
    instructions: "Inspect 3-bedroom flat at Gwarinpa Estate, Block C4. Take photos and video walkthrough.",
    status: "Submitted", created_at: daysAgo(0),
  });
  if (t2) {
    await addHistory(t2, [{ status: "Submitted", by: CLIENT_2, note: "Task submitted by client", at: daysAgo(0) }]);
    await supabase.from("approvals").insert({ title: "New Task Request", type: "Quote", priority: "Normal", description: "Property Visit in Abuja (FCT) — Inspect 3-bedroom flat at Gwarinpa Estate.", task_id: t2, created_by: CLIENT_2, created_at: daysAgo(0) });
    await supabase.from("notifications").insert({ title: "New Task Submitted", description: "New Property Visit request in Abuja.", type: "task_update", target_role: "Admin", is_read: false, created_at: daysAgo(0) });
    console.log("2. Submitted:", t2);
  }

  // ===== 3. INVOICED — Event Representation =====
  const t3 = await insertTask({
    client_id: CLIENT_1, service_type: "Event Representation", location: "Rivers (PH)",
    instructions: "Represent company at Port Harcourt Chamber of Commerce annual dinner. Collect brochures and business cards.",
    status: "Invoiced", created_at: daysAgo(5),
  });
  if (t3) {
    await addHistory(t3, [
      { status: "Submitted", by: CLIENT_1, note: "Task submitted by client", at: daysAgo(5) },
      { status: "Invoiced", by: ADMIN, note: "Invoice generated — ₦85,000", at: daysAgo(4) },
    ]);
    await supabase.from("invoices").insert({ task_id: t3, amount: 85000, status: "sent", issued_by: ADMIN, issued_at: daysAgo(4) });
    await supabase.from("client_notifications").insert({ user_id: CLIENT_1, task_id: t3, title: "Invoice Ready", message: "Your invoice of ₦85,000 for Event Representation is ready for payment.", type: "invoice", is_read: false });
    console.log("3. Invoiced:", t3);
  }

  // ===== 4. INVOICED — Errand Fulfilment =====
  const t4 = await insertTask({
    client_id: CLIENT_3, service_type: "Errand Fulfilment", location: "Kano",
    instructions: "Purchase industrial generator parts from Sabon Gari Market. Parts list attached.",
    status: "Invoiced", created_at: daysAgo(3),
  });
  if (t4) {
    await addHistory(t4, [
      { status: "Submitted", by: CLIENT_3, note: "Task submitted by client", at: daysAgo(3) },
      { status: "Invoiced", by: ADMIN, note: "Invoice generated — ₦120,000", at: daysAgo(2) },
    ]);
    await supabase.from("invoices").insert({ task_id: t4, amount: 120000, status: "sent", issued_by: ADMIN, issued_at: daysAgo(2) });
    await supabase.from("client_notifications").insert({ user_id: CLIENT_3, task_id: t4, title: "Invoice Ready", message: "Invoice of ₦120,000 for Errand Fulfilment is ready for payment.", type: "invoice", is_read: false });
    console.log("4. Invoiced:", t4);
  }

  // ===== 5. PAYMENT PENDING — Visa Application =====
  const t5 = await insertTask({
    client_id: CLIENT_1, service_type: "Visa Application Documentation", location: "Lagos",
    instructions: "Compile and submit UK Standard Visitor visa documents at VFS Global, Lekki.",
    status: "Payment Pending", created_at: daysAgo(7),
  });
  if (t5) {
    await addHistory(t5, [
      { status: "Submitted", by: CLIENT_1, note: "Task submitted", at: daysAgo(7) },
      { status: "Invoiced", by: ADMIN, note: "Invoice — ₦150,000", at: daysAgo(6) },
      { status: "Payment Pending", by: CLIENT_1, note: "Payment proof uploaded", at: daysAgo(5) },
    ]);
    const { data: inv5 } = await supabase.from("invoices").insert({ task_id: t5, amount: 150000, status: "paid", issued_by: ADMIN, issued_at: daysAgo(6) }).select("id").single();
    if (inv5) await supabase.from("payments").insert({ invoice_id: inv5.id, proof_url: "proof-trf-ons-2026-0215", status: "pending", created_at: daysAgo(5) });
    await supabase.from("approvals").insert({ title: "Payment Verification", type: "Expense", priority: "High", description: "Payment proof uploaded for ₦150,000 — awaiting verification", amount: 150000, task_id: t5, created_by: CLIENT_1, created_at: daysAgo(5) });
    await supabase.from("client_notifications").insert({ user_id: CLIENT_1, task_id: t5, title: "Payment Received", message: "Your payment of ₦150,000 is being verified.", type: "payment", is_read: false });
    console.log("5. Payment Pending:", t5);
  }

  // ===== 6. PAID — Document Filing =====
  const t6 = await insertTask({
    client_id: CLIENT_2, service_type: "Document Filing", location: "Abuja (FCT)",
    instructions: "Submit trademark registration application at Trademarks Registry, Federal Secretariat.",
    status: "Paid", created_at: daysAgo(10),
  });
  if (t6) {
    await addHistory(t6, [
      { status: "Submitted", by: CLIENT_2, note: "Task submitted", at: daysAgo(10) },
      { status: "Invoiced", by: ADMIN, note: "Invoice — ₦95,000", at: daysAgo(9) },
      { status: "Payment Pending", by: CLIENT_2, note: "Payment proof uploaded", at: daysAgo(8) },
      { status: "Paid", by: ADMIN, note: "Payment verified", at: daysAgo(7) },
    ]);
    const { data: inv6 } = await supabase.from("invoices").insert({ task_id: t6, amount: 95000, status: "paid", issued_by: ADMIN, issued_at: daysAgo(9) }).select("id").single();
    if (inv6) await supabase.from("payments").insert({ invoice_id: inv6.id, proof_url: "proof-trf-ons-2026-0213", status: "verified", created_at: daysAgo(8) });
    console.log("6. Paid:", t6);
  }

  // ===== 7. ASSIGNED — Property Visit =====
  const t7 = await insertTask({
    client_id: CLIENT_1, service_type: "Property Visit", location: "Lagos",
    instructions: "Visit and inspect warehouse facility at Apapa Industrial Estate. Check structural integrity.",
    status: "Assigned", created_at: daysAgo(12),
  });
  if (t7) {
    await addHistory(t7, [
      { status: "Submitted", by: CLIENT_1, note: "Task submitted", at: daysAgo(12) },
      { status: "Invoiced", by: ADMIN, note: "Invoice — ₦75,000", at: daysAgo(11) },
      { status: "Payment Pending", by: CLIENT_1, note: "Payment uploaded", at: daysAgo(10) },
      { status: "Paid", by: ADMIN, note: "Payment verified", at: daysAgo(9) },
      { status: "Assigned", by: MANAGER, note: "Assigned to Emeka Nwankwo", at: daysAgo(8) },
    ]);
    const { data: inv7 } = await supabase.from("invoices").insert({ task_id: t7, amount: 75000, status: "paid", issued_by: ADMIN, issued_at: daysAgo(11) }).select("id").single();
    if (inv7) await supabase.from("payments").insert({ invoice_id: inv7.id, proof_url: "proof-trf-ons-2026-0211", status: "verified", created_at: daysAgo(10) });
    await supabase.from("task_assignments").insert({ task_id: t7, agent_id: AGENT_1, manager_id: MANAGER, assigned_at: daysAgo(8) });
    await supabase.from("client_notifications").insert({ user_id: CLIENT_1, task_id: t7, title: "Agent Assigned", message: "Emeka Nwankwo has been assigned to your Property Visit task.", type: "task_update", is_read: true });
    console.log("7. Assigned:", t7);
  }

  // ===== 8. IN PROGRESS — Event Representation =====
  const t8 = await insertTask({
    client_id: CLIENT_3, service_type: "Event Representation", location: "Oyo (Ibadan)",
    instructions: "Attend Nigerian Bar Association conference at Ibadan Civic Centre. Network and collect materials.",
    status: "In Progress", created_at: daysAgo(14),
  });
  if (t8) {
    await addHistory(t8, [
      { status: "Submitted", by: CLIENT_3, note: "Task submitted", at: daysAgo(14) },
      { status: "Invoiced", by: ADMIN, note: "Invoice — ₦110,000", at: daysAgo(13) },
      { status: "Payment Pending", by: CLIENT_3, note: "Payment uploaded", at: daysAgo(12) },
      { status: "Paid", by: ADMIN, note: "Payment verified", at: daysAgo(11) },
      { status: "Assigned", by: MANAGER, note: "Assigned to Aisha Mohammed", at: daysAgo(10) },
      { status: "In Progress", by: AGENT_2, note: "Agent en route to venue", at: daysAgo(9) },
    ]);
    const { data: inv8 } = await supabase.from("invoices").insert({ task_id: t8, amount: 110000, status: "paid", issued_by: ADMIN, issued_at: daysAgo(13) }).select("id").single();
    if (inv8) await supabase.from("payments").insert({ invoice_id: inv8.id, proof_url: "proof-trf-ons-2026-0209", status: "verified", created_at: daysAgo(12) });
    await supabase.from("task_assignments").insert({ task_id: t8, agent_id: AGENT_2, manager_id: MANAGER, assigned_at: daysAgo(10) });
    await supabase.from("task_notes").insert({ task_id: t8, user_id: AGENT_2, content: "Arrived at venue. Conference has 200+ attendees. Starting networking sessions.", created_at: daysAgo(8) });
    console.log("8. In Progress:", t8);
  }

  // ===== 9. AWAITING REPORT — Errand Fulfilment =====
  const t9 = await insertTask({
    client_id: CLIENT_1, service_type: "Errand Fulfilment", location: "Lagos",
    instructions: "Deliver legal documents to High Court Registry, Igbosere. Get acknowledgement stamp.",
    status: "Awaiting Report", created_at: daysAgo(16),
  });
  if (t9) {
    await addHistory(t9, [
      { status: "Submitted", by: CLIENT_1, note: "Task submitted", at: daysAgo(16) },
      { status: "Invoiced", by: ADMIN, note: "Invoice — ₦45,000", at: daysAgo(15) },
      { status: "Payment Pending", by: CLIENT_1, note: "Payment uploaded", at: daysAgo(14) },
      { status: "Paid", by: ADMIN, note: "Payment verified", at: daysAgo(13) },
      { status: "Assigned", by: MANAGER, note: "Assigned to Emeka Nwankwo", at: daysAgo(12) },
      { status: "In Progress", by: AGENT_1, note: "Agent proceeding to court", at: daysAgo(11) },
      { status: "Awaiting Report", by: AGENT_1, note: "Documents delivered. Report submitted.", at: daysAgo(10) },
    ]);
    const { data: inv9 } = await supabase.from("invoices").insert({ task_id: t9, amount: 45000, status: "paid", issued_by: ADMIN, issued_at: daysAgo(15) }).select("id").single();
    if (inv9) await supabase.from("payments").insert({ invoice_id: inv9.id, proof_url: "proof-trf-ons-2026-0207", status: "verified", created_at: daysAgo(14) });
    await supabase.from("task_assignments").insert({ task_id: t9, agent_id: AGENT_1, manager_id: MANAGER, assigned_at: daysAgo(12) });
    await supabase.from("reports").insert({ task_id: t9, agent_id: AGENT_1, content: "Documents delivered to High Court Registry at 10:45 AM. Acknowledgement stamp received on all 3 copies. Registry clerk confirmed filing under Case No. HC/2026/0341.", file_urls: [], created_at: daysAgo(10) });
    await supabase.from("approvals").insert({ title: "Report Review", type: "Onboarding", priority: "Normal", description: "Agent submitted report for Errand Fulfilment task — awaiting review", task_id: t9, created_by: AGENT_1, created_at: daysAgo(10) });
    await supabase.from("notifications").insert({ title: "Report Submitted", description: "Agent submitted report for Errand Fulfilment task. Please review.", type: "task_update", target_role: "Manager", is_read: false, created_at: daysAgo(10) });
    console.log("9. Awaiting Report:", t9);
  }

  // ===== 10. COMPLETED — Visa Application =====
  const t10 = await insertTask({
    client_id: CLIENT_2, service_type: "Visa Application Documentation", location: "Lagos",
    instructions: "Compile Canadian study permit documents for Mrs. Bello's daughter. Submit at VFS.",
    status: "Completed", created_at: daysAgo(25),
  });
  if (t10) {
    await addHistory(t10, [
      { status: "Submitted", by: CLIENT_2, note: "Task submitted", at: daysAgo(25) },
      { status: "Invoiced", by: ADMIN, note: "Invoice — ₦200,000", at: daysAgo(24) },
      { status: "Payment Pending", by: CLIENT_2, note: "Payment uploaded", at: daysAgo(23) },
      { status: "Paid", by: ADMIN, note: "Payment verified", at: daysAgo(22) },
      { status: "Assigned", by: MANAGER, note: "Assigned to Emeka Nwankwo", at: daysAgo(21) },
      { status: "In Progress", by: AGENT_1, note: "Document compilation started", at: daysAgo(20) },
      { status: "Awaiting Report", by: AGENT_1, note: "Submission complete, report filed", at: daysAgo(18) },
      { status: "Completed", by: MANAGER, note: "Report reviewed and approved", at: daysAgo(17) },
    ]);
    const { data: inv10 } = await supabase.from("invoices").insert({ task_id: t10, amount: 200000, status: "paid", issued_by: ADMIN, issued_at: daysAgo(24) }).select("id").single();
    if (inv10) await supabase.from("payments").insert({ invoice_id: inv10.id, proof_url: "proof-trf-ons-2026-0129", status: "verified", created_at: daysAgo(23) });
    await supabase.from("task_assignments").insert({ task_id: t10, agent_id: AGENT_1, manager_id: MANAGER, assigned_at: daysAgo(21) });
    await supabase.from("reports").insert({ task_id: t10, agent_id: AGENT_1, content: "All documents compiled and submitted at VFS Global Lekki. Tracking number: CAN-2026-04521. Biometrics appointment confirmed for March 5, 2026.", file_urls: [], created_at: daysAgo(18) });
    await supabase.from("client_notifications").insert({ user_id: CLIENT_2, task_id: t10, title: "Task Completed", message: "Your Visa Application Documentation task has been completed.", type: "task_update", is_read: false });
    console.log("10. Completed:", t10);
  }

  // ===== 11. COMPLETED — Property Visit =====
  const t11 = await insertTask({
    client_id: CLIENT_1, service_type: "Property Visit", location: "Abuja (FCT)",
    instructions: "Inspect 5-bedroom duplex at Maitama District for purchase consideration. Full photo documentation.",
    status: "Completed", created_at: daysAgo(30),
  });
  if (t11) {
    await addHistory(t11, [
      { status: "Submitted", by: CLIENT_1, note: "Task submitted", at: daysAgo(30) },
      { status: "Invoiced", by: ADMIN, note: "Invoice — ₦90,000", at: daysAgo(29) },
      { status: "Payment Pending", by: CLIENT_1, note: "Payment uploaded", at: daysAgo(28) },
      { status: "Paid", by: ADMIN, note: "Payment verified", at: daysAgo(27) },
      { status: "Assigned", by: MANAGER, note: "Assigned to Aisha Mohammed", at: daysAgo(26) },
      { status: "In Progress", by: AGENT_2, note: "Visiting property", at: daysAgo(25) },
      { status: "Awaiting Report", by: AGENT_2, note: "Report with 15 photos submitted", at: daysAgo(24) },
      { status: "Completed", by: MANAGER, note: "Report approved, client notified", at: daysAgo(23) },
    ]);
    const { data: inv11 } = await supabase.from("invoices").insert({ task_id: t11, amount: 90000, status: "paid", issued_by: ADMIN, issued_at: daysAgo(29) }).select("id").single();
    if (inv11) await supabase.from("payments").insert({ invoice_id: inv11.id, proof_url: "proof-trf-ons-2026-0124", status: "verified", created_at: daysAgo(28) });
    await supabase.from("task_assignments").insert({ task_id: t11, agent_id: AGENT_2, manager_id: MANAGER, assigned_at: daysAgo(26) });
    await supabase.from("reports").insert({ task_id: t11, agent_id: AGENT_2, content: "Property inspected thoroughly. 5-bed duplex in excellent condition. Foundation solid, roofing intact. 15 high-res photos and video attached. Recommended for purchase.", file_urls: [], created_at: daysAgo(24) });
    console.log("11. Completed:", t11);
  }

  // ===== 12. CLOSED — Document Filing =====
  const t12 = await insertTask({
    client_id: CLIENT_3, service_type: "Document Filing", location: "Lagos",
    instructions: "File company tax returns at FIRS Lagos office for FY2025.",
    status: "Closed", created_at: daysAgo(45),
  });
  if (t12) {
    await addHistory(t12, [
      { status: "Submitted", by: CLIENT_3, note: "Task submitted", at: daysAgo(45) },
      { status: "Invoiced", by: ADMIN, note: "Invoice — ₦65,000", at: daysAgo(44) },
      { status: "Payment Pending", by: CLIENT_3, note: "Payment uploaded", at: daysAgo(43) },
      { status: "Paid", by: ADMIN, note: "Payment verified", at: daysAgo(42) },
      { status: "Assigned", by: MANAGER, note: "Assigned to Emeka Nwankwo", at: daysAgo(41) },
      { status: "In Progress", by: AGENT_1, note: "Filing documents", at: daysAgo(40) },
      { status: "Awaiting Report", by: AGENT_1, note: "Filing complete, report submitted", at: daysAgo(39) },
      { status: "Completed", by: MANAGER, note: "Approved", at: daysAgo(38) },
      { status: "Closed", by: ADMIN, note: "Task closed after client confirmation", at: daysAgo(35) },
    ]);
    const { data: inv12 } = await supabase.from("invoices").insert({ task_id: t12, amount: 65000, status: "paid", issued_by: ADMIN, issued_at: daysAgo(44) }).select("id").single();
    if (inv12) await supabase.from("payments").insert({ invoice_id: inv12.id, proof_url: "proof-trf-ons-2026-0110", status: "verified", created_at: daysAgo(43) });
    await supabase.from("task_assignments").insert({ task_id: t12, agent_id: AGENT_1, manager_id: MANAGER, assigned_at: daysAgo(41) });
    await supabase.from("reports").insert({ task_id: t12, agent_id: AGENT_1, content: "Tax returns filed successfully at FIRS Lagos. Acknowledgement receipt obtained. TIN verification confirmed.", file_urls: [], created_at: daysAgo(39) });
    await supabase.from("client_notifications").insert({ user_id: CLIENT_3, task_id: t12, title: "Task Closed", message: "Your Document Filing (FIRS) task has been closed.", type: "task_update", is_read: true });
    console.log("12. Closed:", t12);
  }

  // ===== General notifications =====
  await supabase.from("notifications").insert([
    { title: "Payment Proof Uploaded", description: "Payment of ₦150,000 for Visa Application — awaiting verification.", type: "payment", target_role: "Admin", is_read: false, created_at: daysAgo(5) },
    { title: "Task Completed", description: "Visa Application Documentation task completed.", type: "task_update", target_role: null, is_read: true, created_at: daysAgo(17) },
    { title: "Agent Assigned", description: "Emeka Nwankwo assigned to Property Visit in Lagos.", type: "assignment", target_role: "Agent", is_read: true, created_at: daysAgo(8) },
    { title: "Payment Verified", description: "Payment for Document Filing (Trademark) verified.", type: "payment", target_role: null, is_read: true, created_at: daysAgo(7) },
    { title: "Invoice Generated", description: "Invoice of ₦85,000 for Event Representation.", type: "invoice", target_role: null, is_read: true, created_at: daysAgo(4) },
    { title: "Agent Assigned", description: "Aisha Mohammed assigned to Event Representation in Ibadan.", type: "assignment", target_role: "Agent", is_read: true, created_at: daysAgo(10) },
  ]);

  console.log("\n=== SEEDING COMPLETE ===\n");

  // Final counts
  for (const t of ['tasks','invoices','payments','reports','approvals','notifications','client_notifications','task_status_history','task_assignments','task_notes']) {
    const { data } = await supabase.from(t).select("id");
    console.log(`  ${t}: ${data?.length || 0} rows`);
  }

  // Status summary
  const { data: allTasks } = await supabase.from("tasks").select("status");
  const statusCounts = {};
  (allTasks || []).forEach(t => { statusCounts[t.status] = (statusCounts[t.status] || 0) + 1; });
  console.log("\nTask statuses:", statusCounts);
}

seed().catch(console.error);
