import React, { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { supabase, supabaseAdmin } from "../../lib/supabase";
import "../../lib/chartSetup";
import { Bar, Doughnut } from "react-chartjs-2";
import AdminStatsCard from "../components/AdminStatsCard";
import StatusBadge from "../components/StatusBadge";
import StatusHistoryTimeline from "../components/StatusHistoryTimeline";
import Toast from "../components/Toast";
import { StatusHistoryEntry } from "../../types";

interface Task {
  id: string;
  service_type: string;
  location: string;
  status: string;
  created_at: string;
  profiles: {
    full_name: string;
    email: string;
  } | null;
}

interface NotificationRow {
  id: string;
  title: string;
  description: string;
  type: string;
  created_at: string;
}

const AdminDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [allTasks, setAllTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [activeAgents, setActiveAgents] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [serviceFilter, setServiceFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [taskHistory, setTaskHistory] = useState<Record<string, StatusHistoryEntry[]>>({});
  const [toastMessage, setToastMessage] = useState("");

  const loadData = async () => {
    setLoading(true);

    const [pendingRes, allTaskRes, notifRes, paymentRes, agentRes] =
      await Promise.all([
        supabaseAdmin
          .from("tasks")
          .select(
            `id, service_type, location, status, created_at, profiles:client_id ( full_name, email )`
          )
          .order("created_at", { ascending: false })
          .limit(50),
        supabaseAdmin
          .from("tasks")
          .select("id, service_type, status, created_at")
          .order("created_at", { ascending: false }),
        supabaseAdmin
          .from("notifications")
          .select("id, title, description, type, created_at")
          .eq("target_role", "Admin")
          .order("created_at", { ascending: false })
          .limit(3),
        supabaseAdmin
          .from("payments")
          .select("status, invoice:invoice_id(amount)")
          .eq("status", "verified"),
        supabaseAdmin
          .from("profiles")
          .select("id")
          .in("role", ["Agent", "agent"]),
      ]);

    setTasks(pendingRes.data || []);
    setAllTasks(allTaskRes.data || []);
    setNotifications(notifRes.data || []);
    setTotalRevenue(
      (paymentRes.data || []).reduce(
        (s: number, p: any) => s + ((p.invoice as any)?.amount || 0),
        0
      )
    );
    setActiveAgents((agentRes.data || []).length);

    // Fetch status history for visible tasks
    const taskIds = (pendingRes.data || []).map((t: any) => t.id);
    if (taskIds.length > 0) {
      const { data: historyData } = await supabaseAdmin
        .from("task_status_history")
        .select("*")
        .in("task_id", taskIds)
        .order("created_at", { ascending: true });

      if (historyData) {
        const grouped: Record<string, StatusHistoryEntry[]> = {};
        historyData.forEach((h: any) => {
          if (!grouped[h.task_id]) grouped[h.task_id] = [];
          grouped[h.task_id].push(h);
        });
        setTaskHistory(grouped);
      }
    }

    setLoading(false);
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 3000);
  };

  useEffect(() => {
    loadData();

    const channel = supabase
      .channel("admin-dashboard-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tasks" },
        () => loadData()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const approveTask = async (taskId: string) => {
    setProcessingId(taskId);
    const { error } = await supabase
      .from("tasks")
      .update({ status: "Pending Invoice" })
      .eq("id", taskId);
    if (error) showToast("Failed to approve task: " + error.message);
    else await loadData();
    setProcessingId(null);
  };

  // Chart data: last 7 days activity
  const activityChartData = useMemo(() => {
    const days: string[] = [];
    const counts: number[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const label = d.toLocaleDateString("en-US", {
        weekday: "short",
      });
      days.push(label);
      const dayStr = d.toDateString();
      const count = allTasks.filter(
        (t) => new Date(t.created_at).toDateString() === dayStr
      ).length;
      counts.push(count);
    }
    return {
      labels: days,
      datasets: [
        {
          label: "Tasks Created",
          data: counts,
          backgroundColor: "#2E3192",
          borderRadius: 8,
        },
      ],
    };
  }, [allTasks]);

  // Doughnut: status breakdown (normalize to prevent duplicates)
  const statusChartData = useMemo(() => {
    const statusCounts: Record<string, number> = {};
    allTasks.forEach((t) => {
      const normalized = (t.status || "Unknown").trim();
      statusCounts[normalized] = (statusCounts[normalized] || 0) + 1;
    });
    const labels = Object.keys(statusCounts);
    const data = Object.values(statusCounts);
    const colors = [
      "#2E3192",
      "#22c55e",
      "#f97316",
      "#3b82f6",
      "#a855f7",
      "#ef4444",
      "#14b8a6",
      "#eab308",
      "#6366f1",
      "#ec4899",
    ];
    return {
      labels,
      datasets: [
        {
          data,
          backgroundColor: colors.slice(0, labels.length),
          borderWidth: 0,
        },
      ],
    };
  }, [allTasks]);

  const timeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  // Unique service types for filter dropdown
  const serviceTypes = useMemo(() => {
    const types = new Set(tasks.map((t) => t.service_type));
    return Array.from(types).sort();
  }, [tasks]);

  // Filter tasks for the activity table
  const filteredTasks = useMemo(() => {
    let result = tasks;
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(
        (t) =>
          t.profiles?.full_name?.toLowerCase().includes(term) ||
          t.service_type.toLowerCase().includes(term) ||
          t.location.toLowerCase().includes(term)
      );
    }
    if (statusFilter) {
      result = result.filter((t) => t.status === statusFilter);
    }
    if (serviceFilter) {
      result = result.filter((t) => t.service_type === serviceFilter);
    }
    if (dateFilter) {
      result = result.filter(
        (t) => new Date(t.created_at).toISOString().slice(0, 10) === dateFilter
      );
    }
    return result;
  }, [tasks, searchTerm, statusFilter, serviceFilter, dateFilter]);

  // Status-specific border color
  const rowBorderColor: Record<string, string> = {
    Submitted: "border-l-gray-400",
    "Pending Invoice": "border-l-purple-500",
    Invoiced: "border-l-blue-500",
    "Payment Pending": "border-l-orange-500",
    Paid: "border-l-green-400",
    Assigned: "border-l-indigo-500",
    "In Progress": "border-l-blue-600",
    "Awaiting Report": "border-l-cyan-500",
    Completed: "border-l-green-600",
    Closed: "border-l-gray-300",
  };

  const getActionButton = (task: Task) => {
    switch (task.status) {
      case "Submitted":
        return (
          <button
            onClick={() => approveTask(task.id)}
            disabled={processingId === task.id}
            className="px-4 py-2 bg-[#2E3192] text-white text-[11px] font-bold rounded-xl hover:opacity-90 disabled:opacity-50"
          >
            {processingId === task.id ? "Processing..." : "Create Quote"}
          </button>
        );
      case "Pending Invoice":
        return (
          <button
            onClick={() => navigate(`/app/manage-tasks?task=${task.id}`)}
            className="px-4 py-2 bg-yellow-50 text-yellow-700 text-[11px] font-bold rounded-xl hover:bg-yellow-100 transition-colors cursor-pointer"
          >
            Generate Invoice
          </button>
        );
      case "Payment Pending":
        return (
          <button
            onClick={() => navigate(`/app/manage-tasks?task=${task.id}`)}
            className="px-4 py-2 bg-orange-50 text-orange-700 text-[11px] font-bold rounded-xl hover:bg-orange-100 transition-colors cursor-pointer"
          >
            Verify Payment
          </button>
        );
      case "Paid":
        return (
          <button
            onClick={() => navigate(`/app/manage-tasks?task=${task.id}`)}
            className="px-4 py-2 bg-green-50 text-green-700 text-[11px] font-bold rounded-xl hover:bg-green-100 transition-colors cursor-pointer"
          >
            Assign Agent
          </button>
        );
      case "In Progress":
        return (
          <button
            onClick={() => navigate(`/app/manage-tasks?task=${task.id}`)}
            className="px-4 py-2 bg-blue-50 text-blue-700 text-[11px] font-bold rounded-xl hover:bg-blue-100 transition-colors cursor-pointer"
          >
            Monitor
          </button>
        );
      case "Awaiting Report":
        return (
          <button
            onClick={() => navigate(`/app/manage-tasks?task=${task.id}`)}
            className="px-4 py-2 bg-cyan-50 text-cyan-700 text-[11px] font-bold rounded-xl hover:bg-cyan-100 transition-colors cursor-pointer"
          >
            Review Report
          </button>
        );
      default:
        return (
          <button
            onClick={() => navigate(`/app/manage-tasks?task=${task.id}`)}
            className="px-4 py-2 bg-gray-50 text-gray-500 text-[11px] font-bold rounded-xl hover:bg-gray-100 transition-colors cursor-pointer"
          >
            {task.status}
          </button>
        );
    }
  };

  return (
    <div className="space-y-8">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <AdminStatsCard
          label="Pending Review"
          value={tasks.length}
          icon="&#128203;"
          trend="In Queue"
        />
        <AdminStatsCard
          label="Total Revenue"
          value={`\u20A6${totalRevenue.toLocaleString()}`}
          icon="&#128176;"
          trend="Verified payments"
          valueColor="#22c55e"
        />
        <AdminStatsCard
          label="Active Agents"
          value={activeAgents}
          icon="&#128100;"
          trend="Total registered"
        />
        <AdminStatsCard
          label="Total Tasks"
          value={allTasks.length}
          icon="&#128196;"
          trend="All time"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Platform Activity */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <h3 className="text-sm font-bold mb-4" style={{ color: "#2E3192" }}>
            Platform Activity (Last 7 Days)
          </h3>
          <div style={{ height: 220 }}>
            <Bar
              data={activityChartData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                  y: { beginAtZero: true, ticks: { stepSize: 1 } },
                },
              }}
            />
          </div>
        </div>

        {/* Status Breakdown */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <h3 className="text-sm font-bold mb-4" style={{ color: "#2E3192" }}>
            Task Status Breakdown
          </h3>
          <div
            style={{ height: 220 }}
            className="flex items-center justify-center"
          >
            {allTasks.length > 0 ? (
              <Doughnut
                data={statusChartData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: { position: "right", labels: { boxWidth: 12 } },
                  },
                }}
              />
            ) : (
              <p className="text-sm text-gray-400">No task data yet.</p>
            )}
          </div>
        </div>
      </div>

      {/* Recent Alerts */}
      {notifications.length > 0 && (
        <section className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-50 flex items-center justify-between">
            <h3 className="font-bold text-sm" style={{ color: "#2E3192" }}>
              Recent Alerts
            </h3>
            <button
              onClick={() => navigate("/app/notifications-admin")}
              className="text-xs font-bold text-[#2E3192] hover:underline"
            >
              View All
            </button>
          </div>
          <div className="divide-y divide-gray-50">
            {notifications.map((n) => (
              <div
                key={n.id}
                className="px-6 py-4 flex items-start gap-3"
              >
                <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center text-sm flex-shrink-0">
                  {n.type === "payment"
                    ? "\uD83D\uDCB0"
                    : n.type === "task"
                    ? "\uD83D\uDCCB"
                    : n.type === "security"
                    ? "\uD83D\uDEE1"
                    : "\uD83D\uDD14"}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-gray-900">{n.title}</p>
                  <p className="text-xs text-gray-500 truncate">
                    {n.description}
                  </p>
                </div>
                <span className="text-[10px] text-gray-400 flex-shrink-0">
                  {timeAgo(n.created_at)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Task Review Queue */}
      <section className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-8 py-6 border-b border-gray-50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white">
          <div className="flex items-center gap-3">
            <h3 className="font-bold" style={{ color: "#2E3192" }}>
              Task Review Queue
            </h3>
            <span className="bg-red-50 text-red-600 text-[10px] font-black px-2 py-1 rounded uppercase animate-pulse">
              Action Required
            </span>
          </div>
          <div className="flex items-center gap-3 w-full sm:w-auto flex-wrap">
            <input
              type="text"
              placeholder="Search..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="px-3 py-2 bg-gray-50 border border-gray-100 rounded-lg text-xs flex-1 sm:w-40 focus:outline-none focus:border-[#2E3192]"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 bg-gray-50 border border-gray-100 rounded-lg text-xs focus:outline-none focus:border-[#2E3192]"
            >
              <option value="">All Status</option>
              <option value="Submitted">Submitted</option>
              <option value="Pending Invoice">Pending Invoice</option>
              <option value="Invoiced">Invoiced</option>
              <option value="Payment Pending">Payment Pending</option>
              <option value="Paid">Paid</option>
              <option value="Assigned">Assigned</option>
              <option value="In Progress">In Progress</option>
              <option value="Awaiting Report">Awaiting Report</option>
              <option value="Completed">Completed</option>
              <option value="Closed">Closed</option>
            </select>
            <select
              value={serviceFilter}
              onChange={(e) => setServiceFilter(e.target.value)}
              className="px-3 py-2 bg-gray-50 border border-gray-100 rounded-lg text-xs focus:outline-none focus:border-[#2E3192]"
            >
              <option value="">All Services</option>
              {serviceTypes.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="px-3 py-2 bg-gray-50 border border-gray-100 rounded-lg text-xs focus:outline-none focus:border-[#2E3192]"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-xs uppercase font-bold border-b border-gray-50">
                <th className="px-6 py-4">Client</th>
                <th className="px-6 py-4">Service</th>
                <th className="px-6 py-4">Location</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Date</th>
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
                    Loading tasks...
                  </td>
                </tr>
              )}
              {!loading && filteredTasks.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-8 text-center text-gray-400"
                  >
                    No tasks awaiting review.
                  </td>
                </tr>
              )}
              {filteredTasks.map((task) => (
                <tr
                  key={task.id}
                  className={`hover:bg-gray-50/50 transition-colors border-l-4 ${rowBorderColor[task.status] || "border-l-gray-200"}`}
                >
                  <td className="px-6 py-4">
                    <div className="font-bold text-gray-900">
                      {task.profiles?.full_name || "Unknown"}
                    </div>
                    <div className="text-xs text-gray-400">
                      {task.profiles?.email || ""}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-gray-700">
                    {task.service_type}
                  </td>
                  <td className="px-6 py-4 text-gray-600">{task.location}</td>
                  <td className="px-6 py-4">
                    <StatusBadge status={task.status} />
                    {taskHistory[task.id] && taskHistory[task.id].length > 0 && (
                      <div className="mt-2">
                        <StatusHistoryTimeline steps={taskHistory[task.id]} compact />
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 text-xs text-gray-500">
                    {new Date(task.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 text-right">
                    {getActionButton(task)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Toast Notification */}
      {toastMessage && (
        <Toast message={toastMessage} onDismiss={() => setToastMessage("")} />
      )}
    </div>
  );
};

export default AdminDashboard;
