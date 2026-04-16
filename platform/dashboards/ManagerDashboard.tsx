import React, { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { supabase, supabaseAdmin } from "../../lib/supabase";
import { TaskStatus, UserRole, ApprovalItem } from "../../types";
import "../../lib/chartSetup";
import { Line, Doughnut } from "react-chartjs-2";

interface Task {
  id: string;
  service_type: string;
  location: string;
  status: TaskStatus;
  created_at: string;
}

interface Agent {
  id: string;
  full_name: string | null;
}

interface AlertItem {
  id: string;
  title: string;
  description: string;
  type: string;
  is_critical: boolean;
  created_at: string;
}

const ManagerDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [approvals, setApprovals] = useState<ApprovalItem[]>([]);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [chartRange, setChartRange] = useState<7 | 30>(7);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);

      // Load all tasks
      const { data: tasksData } = await supabaseAdmin
        .from("tasks")
        .select("id, service_type, location, status, created_at")
        .order("created_at", { ascending: false });
      setTasks(tasksData || []);

      // Load agents
      const { data: agentsData } = await supabaseAdmin
        .from("profiles")
        .select("id, full_name")
        .eq("role", UserRole.AGENT);
      setAgents(agentsData || []);

      // Load pending approvals
      const { data: approvalsData } = await supabaseAdmin
        .from("approvals")
        .select("*")
        .eq("status", "pending")
        .order("created_at", { ascending: false })
        .limit(5);
      setApprovals(approvalsData || []);

      // Load recent alerts
      const { data: alertData } = await supabaseAdmin
        .from("notifications")
        .select("id, title, description, type, is_critical, created_at")
        .or("target_role.eq.Manager,target_role.is.null")
        .order("created_at", { ascending: false })
        .limit(5);
      setAlerts(alertData || []);

      setLoading(false);
    };
    loadData();
  }, []);

  // Stats
  const stats = useMemo(() => {
    const completed = tasks.filter((t) => t.status === TaskStatus.COMPLETED || t.status === TaskStatus.CLOSED).length;
    const total = tasks.length;
    const efficiency = total > 0 ? Math.round((completed / total) * 100) : 0;
    const active = tasks.filter((t) =>
      [TaskStatus.IN_PROGRESS, TaskStatus.ASSIGNED, TaskStatus.AWAITING_REPORT].includes(t.status as TaskStatus)
    ).length;

    // Revenue: count paid tasks this month
    const now = new Date();
    const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const lastMonth = now.getMonth() === 0
      ? `${now.getFullYear() - 1}-12`
      : `${now.getFullYear()}-${String(now.getMonth()).padStart(2, "0")}`;
    const revenueThisMonth = tasks.filter((t) => t.created_at.startsWith(thisMonth) && (t.status === TaskStatus.PAID || t.status === TaskStatus.COMPLETED)).length;
    const revenueLastMonth = tasks.filter((t) => t.created_at.startsWith(lastMonth) && (t.status === TaskStatus.PAID || t.status === TaskStatus.COMPLETED)).length;
    const revenueDelta = revenueLastMonth > 0 ? Math.round(((revenueThisMonth - revenueLastMonth) / revenueLastMonth) * 100) : 0;

    return { efficiency, pendingApprovals: approvals.length, active, revenueThisMonth, revenueDelta };
  }, [tasks, approvals]);

  // Line chart: Task volume over days
  const lineData = useMemo(() => {
    const days: string[] = [];
    const counts: number[] = [];
    const now = new Date();
    for (let i = chartRange - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split("T")[0];
      days.push(d.toLocaleDateString("en-US", { month: "short", day: "numeric" }));
      counts.push(tasks.filter((t) => t.created_at.startsWith(dateStr)).length);
    }
    return {
      labels: days,
      datasets: [{
        label: "Tasks",
        data: counts,
        borderColor: "#2E3192",
        backgroundColor: "rgba(46,49,146,0.1)",
        fill: true,
        tension: 0.4,
        pointRadius: chartRange <= 7 ? 4 : 2,
        pointBackgroundColor: "#2E3192",
      }],
    };
  }, [tasks, chartRange]);

  // Doughnut chart: Task distribution by status
  const doughnutData = useMemo(() => {
    const statusGroups = [
      { label: "Completed", count: tasks.filter((t) => t.status === TaskStatus.COMPLETED || t.status === TaskStatus.CLOSED).length, color: "#22c55e" },
      { label: "In Progress", count: tasks.filter((t) => t.status === TaskStatus.IN_PROGRESS).length, color: "#2E3192" },
      { label: "Assigned", count: tasks.filter((t) => t.status === TaskStatus.ASSIGNED).length, color: "#8b5cf6" },
      { label: "Pending", count: tasks.filter((t) => [TaskStatus.SUBMITTED, TaskStatus.PENDING_INVOICE, TaskStatus.INVOICED, TaskStatus.PAYMENT_PENDING, TaskStatus.PAID].includes(t.status as TaskStatus)).length, color: "#f97316" },
    ];
    return {
      labels: statusGroups.map((g) => g.label),
      datasets: [{
        data: statusGroups.map((g) => g.count),
        backgroundColor: statusGroups.map((g) => g.color),
        borderWidth: 0,
        hoverOffset: 4,
      }],
      statusGroups,
    };
  }, [tasks]);

  const timeAgo = (iso: string) => {
    const diff = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-50/50 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none" />
        <div className="z-10">
          <h1 className="text-2xl font-bold" style={{ color: "#2E3192" }}>Management Hub</h1>
          <p className="text-gray-500 text-sm">
            Overseeing {agents.length} agents and nationwide operations.
          </p>
        </div>
        <div className="flex gap-3 z-10">
          <button
            onClick={() => navigate("/app/assignments")}
            className="px-5 py-2.5 bg-gray-100 text-gray-600 rounded-xl text-sm font-bold hover:bg-gray-200 transition-colors"
          >
            View Assignments
          </button>
          <button
            onClick={() => navigate("/app/approvals")}
            className="px-5 py-2.5 bg-[#2E3192] text-white rounded-xl text-sm font-bold hover:opacity-90 transition-colors"
          >
            Pending Approvals ({stats.pendingApprovals})
          </button>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 border-l-4 border-l-[#2E3192]">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Team Efficiency</p>
          <p className="text-3xl font-black" style={{ color: "#2E3192" }}>{stats.efficiency}%</p>
          <p className="text-[10px] text-gray-400 mt-1">{agents.length} active agents</p>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 border-l-4 border-l-orange-500">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Pending Approvals</p>
          <p className="text-3xl font-black text-orange-600">{stats.pendingApprovals}</p>
          <p className="text-[10px] text-gray-400 mt-1">Awaiting review</p>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 border-l-4 border-l-red-500">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Active Issues</p>
          <p className="text-3xl font-black text-red-600">{stats.active}</p>
          <p className="text-[10px] text-gray-400 mt-1">Tasks in progress</p>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 border-l-4 border-l-green-500">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Revenue (MoM)</p>
          <p className="text-3xl font-black text-green-600">{stats.revenueThisMonth}</p>
          <p className={`text-[10px] font-bold mt-1 ${stats.revenueDelta >= 0 ? "text-green-500" : "text-red-500"}`}>
            {stats.revenueDelta >= 0 ? "+" : ""}{stats.revenueDelta}% vs last month
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Task Volume Line Chart */}
        <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold" style={{ color: "#2E3192" }}>Task Volume</h3>
            <div className="flex gap-1">
              <button
                onClick={() => setChartRange(7)}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                  chartRange === 7 ? "bg-[#2E3192] text-white" : "bg-gray-100 text-gray-500"
                }`}
              >
                7D
              </button>
              <button
                onClick={() => setChartRange(30)}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                  chartRange === 30 ? "bg-[#2E3192] text-white" : "bg-gray-100 text-gray-500"
                }`}
              >
                30D
              </button>
            </div>
          </div>
          <div style={{ height: "220px" }}>
            <Line
              data={lineData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                  y: { beginAtZero: true, ticks: { stepSize: 1 }, grid: { color: "#f3f4f6" } },
                  x: { grid: { display: false }, ticks: { maxRotation: 0, maxTicksLimit: chartRange <= 7 ? 7 : 10 } },
                },
              }}
            />
          </div>
        </div>

        {/* Task Distribution Doughnut */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h3 className="font-bold mb-4" style={{ color: "#2E3192" }}>Task Distribution</h3>
          <div className="relative" style={{ height: "180px" }}>
            <Doughnut
              data={doughnutData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                cutout: "70%",
                plugins: { legend: { display: false } },
              }}
            />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <p className="text-2xl font-black" style={{ color: "#2E3192" }}>{tasks.length}</p>
                <p className="text-[10px] text-gray-400 font-bold">TOTAL</p>
              </div>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
            {(doughnutData as any).statusGroups?.map((g: any) => (
              <div key={g.label} className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: g.color }} />
                <span className="text-gray-600">{g.label} ({g.count})</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Alerts + Approvals Queue Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Recent Alerts */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <h3 className="font-bold" style={{ color: "#2E3192" }}>Recent Alerts</h3>
              {alerts.filter((a) => a.is_critical).length > 0 && (
                <span className="w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                  {alerts.filter((a) => a.is_critical).length}
                </span>
              )}
            </div>
            <button
              onClick={() => navigate("/app/manager-notifications")}
              className="text-[10px] font-bold text-[#2E3192] hover:underline"
            >
              View All
            </button>
          </div>
          <div className="space-y-3">
            {alerts.length === 0 && (
              <p className="text-sm text-gray-400 text-center py-4">No recent alerts</p>
            )}
            {alerts.map((alert) => (
              <div
                key={alert.id}
                onClick={() => navigate("/app/manager-notifications")}
                className={`flex items-start gap-3 p-3 rounded-xl transition-colors cursor-pointer ${
                  alert.is_critical ? "bg-red-50/50 hover:bg-red-100/50" : "hover:bg-gray-50"
                }`}
              >
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                  alert.is_critical ? "bg-red-100 text-red-600" : "bg-blue-50 text-[#2E3192]"
                }`}>
                  {alert.is_critical ? "!" : "\uD83D\uDD14"}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-bold text-gray-900 truncate">{alert.title}</p>
                    {alert.is_critical && (
                      <span className="px-1.5 py-0.5 bg-red-500 text-white text-[8px] font-bold rounded uppercase flex-shrink-0">HIGH</span>
                    )}
                  </div>
                  <p className="text-[10px] text-gray-500 truncate">{alert.description}</p>
                </div>
                <span className="text-[10px] text-gray-400 flex-shrink-0">{timeAgo(alert.created_at)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Approvals Queue Preview */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold" style={{ color: "#2E3192" }}>Approvals Queue</h3>
            <button
              onClick={() => navigate("/app/approvals")}
              className="text-[10px] font-bold text-[#2E3192] hover:underline"
            >
              View All ({approvals.length})
            </button>
          </div>
          <div className="space-y-3">
            {approvals.length === 0 && (
              <div className="text-center py-4">
                <p className="text-2xl mb-1">&#10003;</p>
                <p className="text-sm text-gray-400">All caught up!</p>
              </div>
            )}
            {approvals.slice(0, 4).map((item) => (
              <div
                key={item.id}
                onClick={() => navigate("/app/approvals")}
                className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 transition-colors cursor-pointer"
              >
                <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center text-sm flex-shrink-0">
                  {item.type === "Quote" ? "&#128176;" : item.type === "Expense" ? "&#129534;" : "&#128100;"}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-gray-900 truncate">{item.title}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    {item.priority === "High" && (
                      <span className="px-1.5 py-0.5 bg-red-100 text-red-600 text-[8px] font-bold rounded uppercase">High</span>
                    )}
                    {item.amount != null && (
                      <span className="text-[10px] font-bold text-gray-500">&#8358;{item.amount.toLocaleString()}</span>
                    )}
                    <span className="text-[10px] text-gray-400">{timeAgo(item.created_at)}</span>
                  </div>
                </div>
                <button
                  onClick={() => navigate("/app/approvals")}
                  className="px-3 py-1.5 bg-green-600 text-white rounded-lg text-[10px] font-bold hover:bg-green-700 transition-colors flex-shrink-0"
                >
                  Review
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Tasks In Progress */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold" style={{ color: "#2E3192" }}>Tasks In Progress</h3>
          <button
            onClick={() => navigate("/app/manage-tasks")}
            className="text-[10px] font-bold text-[#2E3192] hover:underline"
          >
            View All Tasks
          </button>
        </div>
        {(() => {
          const activeTasks = tasks.filter((t) =>
            [TaskStatus.ASSIGNED, TaskStatus.IN_PROGRESS, TaskStatus.AWAITING_REPORT].includes(t.status as TaskStatus)
          );
          if (activeTasks.length === 0) {
            return <p className="text-sm text-gray-400 text-center py-4">No tasks currently in progress.</p>;
          }
          return (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="text-[10px] font-bold text-gray-400 uppercase border-b border-gray-50">
                    <th className="pb-3 pr-4">Task ID</th>
                    <th className="pb-3 pr-4">Service</th>
                    <th className="pb-3 pr-4">Location</th>
                    <th className="pb-3 pr-4">Status</th>
                    <th className="pb-3 pr-4">Created</th>
                    <th className="pb-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {activeTasks.slice(0, 10).map((t) => (
                    <tr key={t.id} className="hover:bg-gray-50 transition-colors">
                      <td className="py-3 pr-4">
                        <span className="text-xs font-mono font-bold text-[#2E3192]">
                          #{t.id.slice(0, 8)}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-sm font-bold text-gray-900">{t.service_type}</td>
                      <td className="py-3 pr-4 text-xs text-gray-500">{t.location}</td>
                      <td className="py-3 pr-4">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          t.status === TaskStatus.IN_PROGRESS
                            ? "bg-blue-100 text-blue-700"
                            : t.status === TaskStatus.ASSIGNED
                            ? "bg-purple-100 text-purple-700"
                            : "bg-orange-100 text-orange-700"
                        }`}>
                          {t.status}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-xs text-gray-400">
                        {new Date(t.created_at).toLocaleDateString()}
                      </td>
                      <td className="py-3 text-right">
                        <button
                          onClick={() => navigate(`/app/manage-tasks?task=${t.id}`)}
                          className="px-3 py-1 bg-gray-100 text-gray-600 rounded-lg text-[10px] font-bold hover:bg-gray-200 transition-colors"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {activeTasks.length > 10 && (
                <p className="text-[10px] text-gray-400 text-center mt-3">
                  Showing 10 of {activeTasks.length} active tasks
                </p>
              )}
            </div>
          );
        })()}
      </div>

      {/* Agent Performance */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold" style={{ color: "#2E3192" }}>Active Agent Performance</h3>
          <button
            onClick={() => navigate("/app/team")}
            className="text-[10px] font-bold text-[#2E3192] hover:underline"
          >
            View Team
          </button>
        </div>

        {loading && <p className="text-sm text-gray-400">Loading agents...</p>}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {agents.slice(0, 6).map((agent) => (
            <div key={agent.id} className="flex items-center gap-3 p-3 rounded-xl border border-gray-100 hover:shadow-sm transition-all">
              <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center font-bold text-[#2E3192] text-xs flex-shrink-0">
                {agent.full_name?.[0] || "A"}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-gray-900 truncate">{agent.full_name || "Unnamed Agent"}</p>
                <p className="text-[10px] text-gray-400 uppercase font-bold">Active agent</p>
              </div>
              <span className="px-2 py-0.5 bg-green-50 text-green-600 text-[9px] font-bold rounded flex-shrink-0">
                Available
              </span>
            </div>
          ))}
        </div>

        {!loading && agents.length === 0 && (
          <p className="text-sm text-gray-400 text-center py-4">No agents found.</p>
        )}
      </div>
    </div>
  );
};

export default ManagerDashboard;
