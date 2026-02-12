import React, { useEffect, useState, useMemo } from "react";
import { supabase, supabaseAdmin } from "../../lib/supabase";
import AdminStatsCard from "../components/AdminStatsCard";
import StatusBadge from "../components/StatusBadge";
import Pagination from "../components/Pagination";

interface AgentRow {
  id: string;
  full_name: string;
  email: string;
  location: string;
  status: string;
  active_tasks: number;
  completed_tasks: number;
  rating: number;
}

const PAGE_SIZE = 10;

const AgentManagement: React.FC = () => {
  const [agents, setAgents] = useState<AgentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  // Detail modal
  const [viewAgent, setViewAgent] = useState<AgentRow | null>(null);
  const [agentTasks, setAgentTasks] = useState<any[]>([]);

  const loadAgents = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("profiles")
      .select("id, full_name, email, location, status")
      .eq("role", "Agent");

    if (error) console.error(error);

    const agentList: AgentRow[] = (data || []).map((a: any) => ({
      id: a.id,
      full_name: a.full_name || "\u2014",
      email: a.email || "",
      location: a.location || "Not Set",
      status: a.status || "available",
      active_tasks: 0,
      completed_tasks: 0,
      rating: 0,
    }));

    if (agentList.length > 0) {
      const { data: assignments } = await supabaseAdmin
        .from("task_assignments")
        .select("agent_id, tasks:task_id ( status )")
        .in("agent_id", agentList.map((a) => a.id));

      if (assignments) {
        const activeCounts: Record<string, number> = {};
        const completedCounts: Record<string, number> = {};
        assignments.forEach((a: any) => {
          const status = a.tasks?.status;
          if (["Assigned", "In Progress"].includes(status)) {
            activeCounts[a.agent_id] = (activeCounts[a.agent_id] || 0) + 1;
          }
          if (status === "Completed") {
            completedCounts[a.agent_id] = (completedCounts[a.agent_id] || 0) + 1;
          }
        });
        agentList.forEach((a) => {
          a.active_tasks = activeCounts[a.id] || 0;
          a.completed_tasks = completedCounts[a.id] || 0;
        });
      }
    }

    setAgents(agentList);
    setLoading(false);
  };

  useEffect(() => {
    loadAgents();
  }, []);

  useEffect(() => {
    setPage(1);
  }, [search]);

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

  const paged = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  const stats = useMemo(() => {
    const total = agents.length;
    const available = agents.filter((a) => a.status === "available").length;
    return { total, available };
  }, [agents]);

  const topPerformer = useMemo(() => {
    if (agents.length === 0) return null;
    return agents.reduce((best, a) =>
      a.completed_tasks > best.completed_tasks ? a : best
    );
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
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold" style={{ color: "#2E3192" }}>
          Agent Management
        </h1>
        <a
          href="/app/users"
          className="px-5 py-2.5 bg-[#2E3192] text-white rounded-xl text-sm font-bold hover:opacity-90"
        >
          + Onboard Agent
        </a>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <AdminStatsCard
          label="Total Agents"
          value={stats.total}
          icon="&#128100;"
        />
        <AdminStatsCard
          label="Available"
          value={stats.available}
          icon="&#9989;"
          valueColor="#22c55e"
        />
        <AdminStatsCard
          label="On Assignment"
          value={stats.total - stats.available}
          icon="&#128221;"
          valueColor="#f97316"
        />
        {topPerformer && topPerformer.completed_tasks > 0 && (
          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
            <h4 className="text-gray-400 text-[10px] font-black uppercase tracking-widest mb-2">
              Top Performer
            </h4>
            <p
              className="text-lg font-black mb-1"
              style={{ color: "#2E3192" }}
            >
              {topPerformer.full_name}
            </p>
            <p className="text-[10px] font-bold text-green-600">
              {topPerformer.completed_tasks} completed tasks
            </p>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-50">
          <input
            type="text"
            placeholder="Search agents by name, email, or location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full max-w-md px-4 py-2 bg-gray-50 border border-gray-100 rounded-lg text-sm focus:outline-none focus:border-[#2E3192]"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-xs uppercase font-bold border-b border-gray-50">
                <th className="px-6 py-4">Agent</th>
                <th className="px-6 py-4">Location</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Active Tasks</th>
                <th className="px-6 py-4">Completed</th>
                <th className="px-6 py-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-sm">
              {loading && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-8 text-center text-gray-400"
                  >
                    Loading...
                  </td>
                </tr>
              )}
              {!loading && paged.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-8 text-center text-gray-400"
                  >
                    No agents found.
                  </td>
                </tr>
              )}
              {paged.map((agent) => (
                <tr
                  key={agent.id}
                  className="hover:bg-gray-50 transition-colors"
                >
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center text-sm font-bold"
                        style={{ color: "#2E3192" }}
                      >
                        {agent.full_name[0]}
                      </div>
                      <div>
                        <div className="font-bold text-gray-900">
                          {agent.full_name}
                        </div>
                        <div className="text-xs text-gray-400">
                          {agent.email}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-gray-600">
                    {agent.location}
                  </td>
                  <td className="px-6 py-4">
                    <StatusBadge status={agent.status} />
                  </td>
                  <td className="px-6 py-4 font-bold">
                    {agent.active_tasks}
                  </td>
                  <td className="px-6 py-4 font-bold text-green-600">
                    {agent.completed_tasks}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => openAgentDetail(agent)}
                      className="px-4 py-2 bg-white border border-gray-200 text-gray-600 rounded-lg text-xs font-bold hover:bg-gray-50"
                    >
                      Manage
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Pagination
          currentPage={page}
          totalItems={filtered.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
        />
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
                  <h2
                    className="text-lg font-bold"
                    style={{ color: "#2E3192" }}
                  >
                    {viewAgent.full_name}
                  </h2>
                  <p className="text-xs text-gray-400">{viewAgent.email}</p>
                </div>
              </div>
              <button
                onClick={() => setViewAgent(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                &#10005;
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Stats */}
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-gray-50 rounded-xl p-4 text-center">
                  <p className="text-[10px] font-bold text-gray-400 uppercase">
                    Location
                  </p>
                  <p className="text-sm font-bold text-gray-800">
                    {viewAgent.location}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-xl p-4 text-center">
                  <p className="text-[10px] font-bold text-gray-400 uppercase">
                    Active Tasks
                  </p>
                  <p className="text-lg font-black text-orange-600">
                    {viewAgent.active_tasks}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-xl p-4 text-center">
                  <p className="text-[10px] font-bold text-gray-400 uppercase">
                    Completed
                  </p>
                  <p className="text-lg font-black text-green-600">
                    {viewAgent.completed_tasks}
                  </p>
                </div>
              </div>

              {/* Recent Tasks */}
              <div>
                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">
                  Recent Tasks
                </h4>
                {agentTasks.length === 0 ? (
                  <p className="text-sm text-gray-400 text-center py-4">
                    No tasks assigned.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {agentTasks.map((t) => (
                      <div
                        key={t.id}
                        className="flex items-center justify-between p-3 bg-gray-50 rounded-xl"
                      >
                        <div>
                          <p className="text-sm font-bold text-gray-900">
                            {t.service_type}
                          </p>
                          <p className="text-xs text-gray-400">
                            {t.location}
                          </p>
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

export default AgentManagement;
