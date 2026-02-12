import React, { useEffect, useState, useMemo } from "react";
import { supabase, supabaseAdmin } from "../../lib/supabase";
import StatusBadge from "../components/StatusBadge";
import AdminStatsCard from "../components/AdminStatsCard";

interface AgentRow {
  id: string;
  full_name: string;
  email: string;
  status: string;
  active_tasks: number;
  completed_tasks: number;
}

const ManagerTeam: React.FC = () => {
  const [agents, setAgents] = useState<AgentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [viewAgent, setViewAgent] = useState<AgentRow | null>(null);
  const [agentTasks, setAgentTasks] = useState<any[]>([]);

  useEffect(() => {
    const loadTeam = async () => {
      setLoading(true);

      // Get current manager id
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setLoading(false); return; }

      // Get agents supervised by this manager from task_assignments
      const { data: assignments } = await supabase
        .from("task_assignments")
        .select("agent_id")
        .eq("manager_id", user.id);

      const agentIds = [...new Set((assignments || []).map((a: any) => a.agent_id))];

      if (agentIds.length === 0) {
        // If no assignments, show all agents
        const { data: allAgents } = await supabase
          .from("profiles")
          .select("id, full_name, email, status")
          .eq("role", "Agent");

        const list: AgentRow[] = (allAgents || []).map((a: any) => ({
          id: a.id,
          full_name: a.full_name || "\u2014",
          email: a.email || "",
          status: a.status || "available",
          active_tasks: 0,
          completed_tasks: 0,
        }));

        // Load task counts via task_assignments
        if (list.length > 0) {
          const { data: assignments } = await supabaseAdmin
            .from("task_assignments")
            .select("agent_id, tasks:task_id ( status )")
            .in("agent_id", list.map((a) => a.id));

          (assignments || []).forEach((a: any) => {
            const agent = list.find((ag) => ag.id === a.agent_id);
            if (!agent) return;
            const status = a.tasks?.status;
            if (["Assigned", "In Progress"].includes(status)) agent.active_tasks++;
            if (status === "Completed") agent.completed_tasks++;
          });
        }

        setAgents(list);
        setLoading(false);
        return;
      }

      // Load agent profiles
      const { data: agentProfiles } = await supabase
        .from("profiles")
        .select("id, full_name, email, status")
        .in("id", agentIds);

      const list: AgentRow[] = (agentProfiles || []).map((a: any) => ({
        id: a.id,
        full_name: a.full_name || "\u2014",
        email: a.email || "",
        status: a.status || "available",
        active_tasks: 0,
        completed_tasks: 0,
      }));

      // Load task counts via task_assignments
      const { data: taskAssignments } = await supabaseAdmin
        .from("task_assignments")
        .select("agent_id, tasks:task_id ( status )")
        .in("agent_id", agentIds);

      (taskAssignments || []).forEach((a: any) => {
        const agent = list.find((ag) => ag.id === a.agent_id);
        if (!agent) return;
        const status = a.tasks?.status;
        if (["Assigned", "In Progress"].includes(status)) agent.active_tasks++;
        if (status === "Completed") agent.completed_tasks++;
      });

      setAgents(list);
      setLoading(false);
    };

    loadTeam();
  }, []);

  const filtered = useMemo(() => {
    if (!search) return agents;
    const term = search.toLowerCase();
    return agents.filter(
      (a) =>
        a.full_name.toLowerCase().includes(term) ||
        a.email.toLowerCase().includes(term)
    );
  }, [agents, search]);

  const stats = useMemo(() => {
    const total = agents.length;
    const available = agents.filter((a) => a.active_tasks === 0).length;
    const totalActive = agents.reduce((s, a) => s + a.active_tasks, 0);
    const totalCompleted = agents.reduce((s, a) => s + a.completed_tasks, 0);
    return { total, available, totalActive, totalCompleted };
  }, [agents]);

  const openAgentDetail = async (agent: AgentRow) => {
    setViewAgent(agent);
    const { data: assignments } = await supabaseAdmin
      .from("task_assignments")
      .select("task_id")
      .eq("agent_id", agent.id);

    if (assignments && assignments.length > 0) {
      const taskIds = assignments.map((a: any) => a.task_id);
      const { data } = await supabaseAdmin
        .from("tasks")
        .select("id, service_type, status, location, created_at")
        .in("id", taskIds)
        .order("created_at", { ascending: false })
        .limit(10);
      setAgentTasks(data || []);
    } else {
      setAgentTasks([]);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold" style={{ color: "#2E3192" }}>
        Team Status
      </h1>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <AdminStatsCard label="Team Size" value={stats.total} icon="&#128101;" />
        <AdminStatsCard label="Available" value={stats.available} icon="&#9989;" valueColor="#22c55e" />
        <AdminStatsCard label="Active Tasks" value={stats.totalActive} icon="&#128221;" valueColor="#f97316" />
        <AdminStatsCard label="Completed" value={stats.totalCompleted} icon="&#9989;" valueColor="#2E3192" />
      </div>

      {/* Agent Cards */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-50">
          <input
            type="text"
            placeholder="Search team members..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full max-w-md px-4 py-2 bg-gray-50 border border-gray-100 rounded-lg text-sm focus:outline-none focus:border-[#2E3192]"
          />
        </div>

        {loading ? (
          <div className="p-8 text-center text-gray-400">Loading team...</div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-gray-400">No team members found.</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-6">
            {filtered.map((agent) => (
              <div
                key={agent.id}
                className="bg-gray-50 rounded-2xl p-5 hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => openAgentDetail(agent)}
              >
                <div className="flex items-center gap-3 mb-4">
                  <div
                    className="w-11 h-11 rounded-full bg-blue-100 flex items-center justify-center text-sm font-bold"
                    style={{ color: "#2E3192" }}
                  >
                    {agent.full_name[0]}
                  </div>
                  <div>
                    <p className="font-bold text-gray-900 text-sm">{agent.full_name}</p>
                    <p className="text-xs text-gray-400">{agent.email}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <StatusBadge status={agent.active_tasks > 0 ? "on_assignment" : "available"} />
                  <div className="flex gap-3 text-center">
                    <div>
                      <p className="text-lg font-black text-orange-600">{agent.active_tasks}</p>
                      <p className="text-[9px] font-bold text-gray-400 uppercase">Active</p>
                    </div>
                    <div>
                      <p className="text-lg font-black text-green-600">{agent.completed_tasks}</p>
                      <p className="text-[9px] font-bold text-gray-400 uppercase">Done</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Agent Detail Modal */}
      {viewAgent && (
        <div className="fixed inset-0 bg-black/40 z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[85vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-50 flex items-center justify-between sticky top-0 bg-white rounded-t-3xl z-10">
              <div className="flex items-center gap-3">
                <div
                  className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center text-lg font-bold"
                  style={{ color: "#2E3192" }}
                >
                  {viewAgent.full_name[0]}
                </div>
                <div>
                  <h2 className="text-lg font-bold" style={{ color: "#2E3192" }}>
                    {viewAgent.full_name}
                  </h2>
                  <p className="text-xs text-gray-400">{viewAgent.email}</p>
                </div>
              </div>
              <button onClick={() => setViewAgent(null)} className="text-gray-400 hover:text-gray-600">
                &#10005;
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-gray-50 rounded-xl p-4 text-center">
                  <p className="text-[10px] font-bold text-gray-400 uppercase">Status</p>
                  <StatusBadge status={viewAgent.active_tasks > 0 ? "on_assignment" : "available"} />
                </div>
                <div className="bg-gray-50 rounded-xl p-4 text-center">
                  <p className="text-[10px] font-bold text-gray-400 uppercase">Active Tasks</p>
                  <p className="text-lg font-black text-orange-600">{viewAgent.active_tasks}</p>
                </div>
                <div className="bg-gray-50 rounded-xl p-4 text-center">
                  <p className="text-[10px] font-bold text-gray-400 uppercase">Completed</p>
                  <p className="text-lg font-black text-green-600">{viewAgent.completed_tasks}</p>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">
                  Recent Tasks
                </h4>
                {agentTasks.length === 0 ? (
                  <p className="text-sm text-gray-400 text-center py-4">No tasks assigned.</p>
                ) : (
                  <div className="space-y-2">
                    {agentTasks.map((t: any) => (
                      <div key={t.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                        <div>
                          <p className="text-sm font-bold text-gray-900">{t.service_type}</p>
                          <p className="text-xs text-gray-400">{t.location}</p>
                        </div>
                        <StatusBadge status={t.status} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManagerTeam;
