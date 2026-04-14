import React, { useEffect, useState, useMemo } from "react";
import { supabaseAdmin } from "../../lib/supabase";
import AdminStatsCard from "../components/AdminStatsCard";
import StatusBadge from "../components/StatusBadge";
import Pagination from "../components/Pagination";

interface ManagerRow {
  id: string;
  full_name: string;
  email: string;
  location: string;
  status: string;
  agents_supervised: number;
  active_tasks: number;
  completed_tasks: number;
}

const PAGE_SIZE = 10;

/** Fetch all users with role = "Manager" plus their task / agent stats */
const getAllManagers = async (): Promise<ManagerRow[]> => {
  const { data, error } = await supabaseAdmin
    .from("profiles")
    .select("id, full_name, email, role")
    .eq("role", "Manager");

  if (error) {
    console.error("Error fetching managers:", error);
    return [];
  }

  const managers: ManagerRow[] = (data || []).map((m: any) => ({
    id: m.id,
    full_name: m.full_name || "\u2014",
    email: m.email || "",
    location: m.location || "Not Set",
    status: m.status || "active",
    agents_supervised: 0,
    active_tasks: 0,
    completed_tasks: 0,
  }));

  if (managers.length === 0) return managers;

  const managerIds = managers.map((m) => m.id);

  // Fetch task assignments where manager_id matches
  const { data: assignments } = await supabaseAdmin
    .from("task_assignments")
    .select("task_id, agent_id, manager_id")
    .in("manager_id", managerIds);

  // Fetch tasks to compute active / completed counts
  const { data: allTasks } = await supabaseAdmin
    .from("tasks")
    .select("id, status");

  if (assignments && allTasks) {
    const taskMap = new Map(allTasks.map((t: any) => [t.id, t]));

    managers.forEach((mgr) => {
      const mgrAssignments = assignments.filter(
        (a: any) => a.manager_id === mgr.id
      );

      // Unique agents supervised by this manager
      const uniqueAgents = new Set(mgrAssignments.map((a: any) => a.agent_id));
      mgr.agents_supervised = uniqueAgents.size;

      // Count active / completed from the manager's assigned tasks
      mgrAssignments.forEach((a: any) => {
        const task = taskMap.get(a.task_id);
        if (!task) return;
        if (["Assigned", "In Progress"].includes(task.status)) {
          mgr.active_tasks += 1;
        }
        if (task.status === "Completed") {
          mgr.completed_tasks += 1;
        }
      });
    });
  }

  return managers;
};

const ManagerManagement: React.FC = () => {
  const [managers, setManagers] = useState<ManagerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  // Detail modal
  const [viewManager, setViewManager] = useState<ManagerRow | null>(null);
  const [managerTasks, setManagerTasks] = useState<any[]>([]);
  const [managerAgents, setManagerAgents] = useState<any[]>([]);

  const loadManagers = async () => {
    setLoading(true);
    const result = await getAllManagers();
    setManagers(result);
    setLoading(false);
  };

  useEffect(() => {
    loadManagers();
  }, []);

  useEffect(() => {
    setPage(1);
  }, [search]);

  const filtered = useMemo(() => {
    if (!search) return managers;
    const term = search.toLowerCase();
    return managers.filter(
      (m) =>
        m.full_name.toLowerCase().includes(term) ||
        m.email.toLowerCase().includes(term) ||
        m.location.toLowerCase().includes(term)
    );
  }, [managers, search]);

  const paged = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  const stats = useMemo(() => {
    const total = managers.length;
    const active = managers.filter((m) => m.status === "active").length;
    const totalAgents = managers.reduce(
      (sum, m) => sum + m.agents_supervised,
      0
    );
    return { total, active, totalAgents };
  }, [managers]);

  const topPerformer = useMemo(() => {
    if (managers.length === 0) return null;
    return managers.reduce((best, m) =>
      m.completed_tasks > best.completed_tasks ? m : best
    );
  }, [managers]);

  const openManagerDetail = async (manager: ManagerRow) => {
    setViewManager(manager);

    // Fetch tasks assigned through this manager
    const { data: assignments } = await supabaseAdmin
      .from("task_assignments")
      .select("task_id, agent_id")
      .eq("manager_id", manager.id);

    if (assignments && assignments.length > 0) {
      const taskIds = assignments.map((a: any) => a.task_id);
      const { data: tasks } = await supabaseAdmin
        .from("tasks")
        .select("id, service_type, status, location, created_at")
        .in("id", taskIds)
        .order("created_at", { ascending: false })
        .limit(10);
      setManagerTasks(tasks || []);

      // Fetch agent profiles supervised by this manager
      const agentIds = [...new Set(assignments.map((a: any) => a.agent_id))];
      const { data: agents } = await supabaseAdmin
        .from("profiles")
        .select("id, full_name, email, location, status")
        .in("id", agentIds);
      setManagerAgents(agents || []);
    } else {
      setManagerTasks([]);
      setManagerAgents([]);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold" style={{ color: "#2E3192" }}>
          Manager Management
        </h1>
        <a
          href="/app/users"
          className="px-5 py-2.5 bg-[#2E3192] text-white rounded-xl text-sm font-bold hover:opacity-90"
        >
          + Add Manager
        </a>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <AdminStatsCard
          label="Total Managers"
          value={stats.total}
          icon="&#128101;"
        />
        <AdminStatsCard
          label="Active"
          value={stats.active}
          icon="&#9989;"
          valueColor="#22c55e"
        />
        <AdminStatsCard
          label="Agents Supervised"
          value={stats.totalAgents}
          icon="&#128100;"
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
            placeholder="Search managers by name, email, or location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full max-w-md px-4 py-2 bg-gray-50 border border-gray-100 rounded-lg text-sm focus:outline-none focus:border-[#2E3192]"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-xs uppercase font-bold border-b border-gray-50">
                <th className="px-6 py-4">Manager</th>
                <th className="px-6 py-4">Location</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Agents</th>
                <th className="px-6 py-4">Active Tasks</th>
                <th className="px-6 py-4">Completed</th>
                <th className="px-6 py-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-sm">
              {loading && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-6 py-8 text-center text-gray-400"
                  >
                    Loading...
                  </td>
                </tr>
              )}
              {!loading && paged.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-6 py-8 text-center text-gray-400"
                  >
                    No managers found.
                  </td>
                </tr>
              )}
              {paged.map((manager) => (
                <tr
                  key={manager.id}
                  className="hover:bg-gray-50 transition-colors"
                >
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-9 h-9 rounded-full bg-purple-100 flex items-center justify-center text-sm font-bold"
                        style={{ color: "#2E3192" }}
                      >
                        {manager.full_name[0]}
                      </div>
                      <div>
                        <div className="font-bold text-gray-900">
                          {manager.full_name}
                        </div>
                        <div className="text-xs text-gray-400">
                          {manager.email}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-gray-600">
                    {manager.location}
                  </td>
                  <td className="px-6 py-4">
                    <StatusBadge status={manager.status} />
                  </td>
                  <td className="px-6 py-4 font-bold">
                    {manager.agents_supervised}
                  </td>
                  <td className="px-6 py-4 font-bold">
                    {manager.active_tasks}
                  </td>
                  <td className="px-6 py-4 font-bold text-green-600">
                    {manager.completed_tasks}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => openManagerDetail(manager)}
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

      {/* Manager Detail Modal */}
      {viewManager && (
        <div className="fixed inset-0 bg-black/40 z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[85vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-50 flex items-center justify-between sticky top-0 bg-white rounded-t-3xl z-10">
              <div className="flex items-center gap-3">
                <div
                  className="w-12 h-12 rounded-full bg-purple-100 flex items-center justify-center text-lg font-bold"
                  style={{ color: "#2E3192" }}
                >
                  {viewManager.full_name[0]}
                </div>
                <div>
                  <h2
                    className="text-lg font-bold"
                    style={{ color: "#2E3192" }}
                  >
                    {viewManager.full_name}
                  </h2>
                  <p className="text-xs text-gray-400">{viewManager.email}</p>
                </div>
              </div>
              <button
                onClick={() => setViewManager(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                &#10005;
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Stats */}
              <div className="grid grid-cols-4 gap-4">
                <div className="bg-gray-50 rounded-xl p-4 text-center">
                  <p className="text-[10px] font-bold text-gray-400 uppercase">
                    Location
                  </p>
                  <p className="text-sm font-bold text-gray-800">
                    {viewManager.location}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-xl p-4 text-center">
                  <p className="text-[10px] font-bold text-gray-400 uppercase">
                    Agents
                  </p>
                  <p className="text-lg font-black" style={{ color: "#2E3192" }}>
                    {viewManager.agents_supervised}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-xl p-4 text-center">
                  <p className="text-[10px] font-bold text-gray-400 uppercase">
                    Active Tasks
                  </p>
                  <p className="text-lg font-black text-orange-600">
                    {viewManager.active_tasks}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-xl p-4 text-center">
                  <p className="text-[10px] font-bold text-gray-400 uppercase">
                    Completed
                  </p>
                  <p className="text-lg font-black text-green-600">
                    {viewManager.completed_tasks}
                  </p>
                </div>
              </div>

              {/* Supervised Agents */}
              <div>
                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">
                  Supervised Agents
                </h4>
                {managerAgents.length === 0 ? (
                  <p className="text-sm text-gray-400 text-center py-4">
                    No agents supervised.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {managerAgents.map((agent: any) => (
                      <div
                        key={agent.id}
                        className="flex items-center justify-between p-3 bg-gray-50 rounded-xl"
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-xs font-bold"
                            style={{ color: "#2E3192" }}
                          >
                            {(agent.full_name || "A")[0]}
                          </div>
                          <div>
                            <p className="text-sm font-bold text-gray-900">
                              {agent.full_name || "\u2014"}
                            </p>
                            <p className="text-xs text-gray-400">
                              {agent.location || "Not Set"}
                            </p>
                          </div>
                        </div>
                        <StatusBadge status={agent.status || "available"} />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent Tasks */}
              <div>
                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">
                  Recent Tasks
                </h4>
                {managerTasks.length === 0 ? (
                  <p className="text-sm text-gray-400 text-center py-4">
                    No tasks assigned.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {managerTasks.map((t: any) => (
                      <div
                        key={t.id}
                        className="flex items-center justify-between p-3 bg-gray-50 rounded-xl"
                      >
                        <div>
                          <p className="text-sm font-bold text-gray-900">
                            {t.service_type}
                          </p>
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

export default ManagerManagement;
