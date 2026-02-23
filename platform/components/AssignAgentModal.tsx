import React, { useEffect, useState, useMemo } from "react";
import { supabase, supabaseAdmin } from "../../lib/supabase";
import Toast from "./Toast";

interface AgentRow {
  id: string;
  full_name: string;
  email: string;
  avatar_url: string | null;
  location: string;
  status: string;
  active_tasks: number;
}

interface Props {
  taskId: string;
  onClose: () => void;
  onAssigned: () => void;
}

const AssignAgentModal: React.FC<Props> = ({ taskId, onClose, onAssigned }) => {
  const [agents, setAgents] = useState<AgentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [assigning, setAssigning] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; variant: "info" | "success" | "warning" | "error" } | null>(null);

  useEffect(() => {
    const loadAgents = async () => {
      setLoading(true);
      const { data } = await supabaseAdmin
        .from("profiles")
        .select("id, full_name, email, avatar_url")
        .eq("role", "Agent");

      const agentList: AgentRow[] = (data || []).map((a: any) => ({
        id: a.id,
        full_name: a.full_name || "Unknown",
        email: a.email || "",
        avatar_url: a.avatar_url,
        location: "Not Set",
        status: "available",
        active_tasks: 0,
      }));

      if (agentList.length > 0) {
        const { data: assignments } = await supabaseAdmin
          .from("task_assignments")
          .select("agent_id, tasks:task_id ( status )")
          .in("agent_id", agentList.map((a) => a.id));

        if (assignments) {
          const counts: Record<string, number> = {};
          assignments.forEach((a: any) => {
            const status = a.tasks?.status;
            if (status === "Assigned" || status === "In Progress") {
              counts[a.agent_id] = (counts[a.agent_id] || 0) + 1;
            }
          });
          agentList.forEach((a) => {
            a.active_tasks = counts[a.id] || 0;
          });
        }
      }

      setAgents(agentList);
      setLoading(false);
    };

    loadAgents();
  }, []);

  const filtered = useMemo(() => {
    if (!search) return agents;
    const term = search.toLowerCase();
    return agents.filter(
      (a) =>
        a.full_name.toLowerCase().includes(term) ||
        a.email.toLowerCase().includes(term) ||
        a.location.toLowerCase().includes(term)
    );
  }, [agents, search]);

  const assignAgent = async (agentId: string) => {
    setAssigning(agentId);

    // Guard: verify payment is confirmed before assigning
    const { data: invoice } = await supabaseAdmin
      .from("invoices")
      .select("status")
      .eq("task_id", taskId)
      .order("issued_at", { ascending: false })
      .limit(1)
      .single();

    if (!invoice || invoice.status !== "paid") {
      setToast({ message: "Cannot assign agent — payment has not been verified yet.", variant: "error" });
      setAssigning(null);
      return;
    }

    const { error } = await supabaseAdmin
      .from("tasks")
      .update({ status: "Assigned" })
      .eq("id", taskId);

    if (error) {
      setToast({ message: "Failed to assign agent: " + error.message, variant: "error" });
      setAssigning(null);
      return;
    }

    // Remove previous assignment for this task (handles reassignment)
    await supabaseAdmin
      .from("task_assignments")
      .delete()
      .eq("task_id", taskId);

    // Insert into task_assignments so agent can see the task
    await supabaseAdmin
      .from("task_assignments")
      .insert({
        task_id: taskId,
        agent_id: agentId,
      });

    // Record status history
    const { data: { user } } = await supabase.auth.getUser();
    await supabaseAdmin.from("task_status_history").insert({
      task_id: taskId,
      status: "Assigned",
      changed_by: user?.id,
      note: "Agent assigned to task",
    });

    // Send client notification
    const { data: task } = await supabaseAdmin
      .from("tasks")
      .select("client_id")
      .eq("id", taskId)
      .single();

    if (task) {
      const { error: clientNotifErr } = await supabaseAdmin.from("client_notifications").insert({
        user_id: task.client_id,
        task_id: taskId,
        title: "Agent Assigned",
        message: "A field agent has been assigned to your task and will begin work shortly.",
        type: "task_update",
        is_read: false,
      });
      if (clientNotifErr) console.error("Client notification insert failed:", clientNotifErr);
    }

    // Notify the specific assigned agent
    const { error: agentNotifErr } = await supabaseAdmin.from("client_notifications").insert({
      user_id: agentId,
      task_id: taskId,
      title: "New Task Assigned",
      message: `You have been assigned to task #${taskId.slice(0, 8).toUpperCase()}. Please review the details and begin work.`,
      type: "assignment",
      is_read: false,
    });
    if (agentNotifErr) {
      console.error("Agent notification insert failed:", agentNotifErr);
      // Fallback: insert into broadcast notifications table
      await supabaseAdmin.from("notifications").insert({
        title: "New Task Assigned",
        description: `You have been assigned to task #${taskId.slice(0, 8).toUpperCase()}. Please review the details and begin work.`,
        type: "assignment",
        target_role: "Agent",
        is_read: false,
      });
    }

    // Notify Manager about the assignment
    await supabaseAdmin.from("notifications").insert({
      title: "Agent Assigned to Task",
      description: `An agent has been assigned to task #${taskId.slice(0, 8)}.`,
      type: "task_update",
      target_role: "Manager",
      is_read: false,
    });

    setAssigning(null);
    onAssigned();
  };

  return (
    <div className="fixed inset-0 bg-black/40 z-[100] flex items-center justify-center p-4 animate-overlay">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col animate-scale-in">
        {/* Header */}
        <div className="p-6 border-b border-gray-50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center text-gray-400 hover:bg-[#2E3192] hover:text-white transition-colors"
            >
              &larr;
            </button>
            <div>
              <h2
                className="text-lg font-bold"
                style={{ color: "#2E3192" }}
              >
                Assign Agent
              </h2>
              <p className="text-xs text-gray-400">
                Select an agent to handle this task
              </p>
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="px-6 pt-4">
          <input
            type="text"
            placeholder="Search agents by name, email, or location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm focus:outline-none focus:border-[#2E3192]"
          />
        </div>

        {/* Agent List */}
        <div className="p-6 overflow-y-auto flex-1 space-y-3">
          {loading && (
            <p className="text-center text-gray-400 py-8">
              Loading agents...
            </p>
          )}

          {!loading && filtered.length === 0 && (
            <p className="text-center text-gray-400 py-8">
              No agents found.
            </p>
          )}

          {filtered.map((agent) => (
            <div
              key={agent.id}
              className="flex items-center justify-between p-4 bg-gray-50/50 rounded-2xl border border-gray-100 hover:border-[#2E3192]/30 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center font-bold text-sm"
                  style={{ color: "#2E3192" }}
                >
                  {agent.full_name[0]}
                </div>
                <div>
                  <p className="font-bold text-gray-900 text-sm">
                    {agent.full_name}
                  </p>
                  <p className="text-xs text-gray-400">{agent.location}</p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="text-right">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      agent.status === "available"
                        ? "bg-green-100 text-green-700"
                        : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    {agent.status}
                  </span>
                  <p className="text-[10px] text-gray-400 mt-1">
                    {agent.active_tasks} active task
                    {agent.active_tasks !== 1 ? "s" : ""}
                  </p>
                </div>
                <button
                  onClick={() => assignAgent(agent.id)}
                  disabled={assigning === agent.id}
                  className="px-4 py-2 bg-[#2E3192] text-white rounded-xl text-xs font-bold hover:opacity-90 disabled:opacity-50"
                >
                  {assigning === agent.id ? "Assigning..." : "Assign"}
                </button>
              </div>
            </div>
          ))}
        </div>
        {toast && (
          <Toast message={toast.message} variant={toast.variant} onDismiss={() => setToast(null)} />
        )}
      </div>
    </div>
  );
};

export default AssignAgentModal;
