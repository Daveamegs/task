import React, { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { TaskStatus, StatusHistoryEntry } from "../../types";
import TaskForm from "../components/TaskForm";
import TaskDetailModal from "../components/TaskDetailModal";
import StatusHistoryTimeline from "../components/StatusHistoryTimeline";
import { supabase } from "../../lib/supabase";
import {
  Chart as ChartJS,
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
  DoughnutController,
  BarController,
} from "chart.js";
import { Doughnut, Bar } from "react-chartjs-2";

ChartJS.register(
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
  DoughnutController,
  BarController
);

interface Task {
  id: string;
  service_type: string;
  location: string;
  instructions: string;
  status: TaskStatus;
  created_at: string;
}

// Progress percentage per status
const statusProgress: Record<string, number> = {
  [TaskStatus.DRAFT]: 5,
  [TaskStatus.SUBMITTED]: 10,
  [TaskStatus.PENDING_INVOICE]: 20,
  [TaskStatus.INVOICED]: 30,
  [TaskStatus.PAYMENT_PENDING]: 40,
  [TaskStatus.PAID]: 50,
  [TaskStatus.ASSIGNED]: 60,
  [TaskStatus.IN_PROGRESS]: 75,
  [TaskStatus.AWAITING_REPORT]: 90,
  [TaskStatus.COMPLETED]: 100,
  [TaskStatus.CLOSED]: 100,
};

// Status color config
const statusStyle: Record<string, { text: string; bar: string; badge: string }> = {
  [TaskStatus.DRAFT]: { text: "text-gray-400", bar: "bg-gray-200", badge: "bg-gray-100 text-gray-500" },
  [TaskStatus.SUBMITTED]: { text: "text-gray-600", bar: "bg-gray-400", badge: "bg-gray-100 text-gray-600" },
  [TaskStatus.PENDING_INVOICE]: { text: "text-orange-500", bar: "bg-orange-400", badge: "bg-orange-50 text-orange-600" },
  [TaskStatus.INVOICED]: { text: "text-orange-600", bar: "bg-orange-500", badge: "bg-orange-100 text-orange-700" },
  [TaskStatus.PAYMENT_PENDING]: { text: "text-purple-600", bar: "bg-purple-500", badge: "bg-purple-100 text-purple-700" },
  [TaskStatus.PAID]: { text: "text-green-500", bar: "bg-green-500", badge: "bg-green-50 text-green-600" },
  [TaskStatus.ASSIGNED]: { text: "text-blue-500", bar: "bg-blue-500", badge: "bg-blue-50 text-blue-600" },
  [TaskStatus.IN_PROGRESS]: { text: "text-blue-600", bar: "bg-[#2E3192]", badge: "bg-blue-100 text-blue-700" },
  [TaskStatus.AWAITING_REPORT]: { text: "text-indigo-600", bar: "bg-indigo-500", badge: "bg-indigo-100 text-indigo-700" },
  [TaskStatus.COMPLETED]: { text: "text-green-600", bar: "bg-green-500", badge: "bg-green-100 text-green-700" },
  [TaskStatus.CLOSED]: { text: "text-gray-500", bar: "bg-gray-400", badge: "bg-gray-100 text-gray-500" },
};

// Action button text per status
const getActionText = (status: TaskStatus): string => {
  switch (status) {
    case TaskStatus.DRAFT: return "Continue";
    case TaskStatus.INVOICED: return "Review Quote & Pay";
    case TaskStatus.PAYMENT_PENDING: return "Upload Proof";
    case TaskStatus.COMPLETED:
    case TaskStatus.CLOSED: return "View Report";
    default: return "Track";
  }
};

// Notification config per task status
const notifConfig: Record<string, { title: string; icon: string; iconBg: string; iconColor: string; actionRequired: boolean }> = {
  [TaskStatus.SUBMITTED]: { title: "Task Submitted", icon: "\u2709", iconBg: "bg-gray-50", iconColor: "text-gray-500", actionRequired: false },
  [TaskStatus.PENDING_INVOICE]: { title: "Under Review", icon: "\uD83D\uDD0D", iconBg: "bg-yellow-50", iconColor: "text-yellow-600", actionRequired: false },
  [TaskStatus.INVOICED]: { title: "Invoice Ready", icon: "\uD83D\uDCB3", iconBg: "bg-orange-50", iconColor: "text-orange-500", actionRequired: true },
  [TaskStatus.PAYMENT_PENDING]: { title: "Payment Awaited", icon: "\uD83D\uDCB0", iconBg: "bg-purple-50", iconColor: "text-purple-600", actionRequired: true },
  [TaskStatus.PAID]: { title: "Payment Confirmed", icon: "\u2713", iconBg: "bg-green-50", iconColor: "text-green-500", actionRequired: false },
  [TaskStatus.ASSIGNED]: { title: "Agent Assigned", icon: "\uD83D\uDC64", iconBg: "bg-blue-50", iconColor: "text-blue-500", actionRequired: false },
  [TaskStatus.IN_PROGRESS]: { title: "Task In Progress", icon: "\u2699", iconBg: "bg-blue-50", iconColor: "text-blue-700", actionRequired: false },
  [TaskStatus.AWAITING_REPORT]: { title: "Report Pending", icon: "\uD83D\uDCC4", iconBg: "bg-indigo-50", iconColor: "text-indigo-600", actionRequired: false },
  [TaskStatus.COMPLETED]: { title: "Task Completed", icon: "\uD83C\uDFC6", iconBg: "bg-green-50", iconColor: "text-green-600", actionRequired: false },
  [TaskStatus.CLOSED]: { title: "Task Closed", icon: "\uD83D\uDD12", iconBg: "bg-gray-50", iconColor: "text-gray-500", actionRequired: false },
};

const ClientDashboard: React.FC = () => {
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  // Task history for timelines
  const [taskHistory, setTaskHistory] = useState<Record<string, StatusHistoryEntry[]>>({});

  // Filter state
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [locationFilter, setLocationFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");

  const loadTasks = async () => {
    setLoading(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from("tasks")
      .select("*")
      .eq("client_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error loading tasks:", error.message);
    } else {
      setTasks(data || []);

      // Fetch status history for timelines
      const taskIds = (data || []).map((t: any) => t.id);
      if (taskIds.length > 0) {
        const { data: historyData } = await supabase
          .from("task_status_history")
          .select("id, task_id, status, changed_by, note, created_at")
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
    }

    setLoading(false);
  };

  useEffect(() => {
    loadTasks();

    const channel = supabase
      .channel("tasks-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tasks" },
        () => {
          loadTasks();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Computed stats
  const stats = useMemo(() => ({
    total: tasks.length,
    pendingInvoice: tasks.filter((t) => t.status === TaskStatus.PENDING_INVOICE || t.status === TaskStatus.INVOICED).length,
    inProgress: tasks.filter((t) => t.status === TaskStatus.IN_PROGRESS || t.status === TaskStatus.ASSIGNED).length,
    completed: tasks.filter((t) => t.status === TaskStatus.COMPLETED || t.status === TaskStatus.CLOSED).length,
  }), [tasks]);

  // Unique locations for filter dropdown
  const locations = useMemo(() => {
    const locs = [...new Set(tasks.map((t) => t.location))];
    return locs.sort();
  }, [tasks]);

  // Filtered tasks
  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const matchSearch = searchTerm === "" ||
        task.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        task.service_type.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (task.instructions || "").toLowerCase().includes(searchTerm.toLowerCase());
      const matchStatus = statusFilter === "" || task.status === statusFilter;
      const matchLocation = locationFilter === "" || task.location.includes(locationFilter);
      const matchDate = dateFilter === "" || task.created_at.startsWith(dateFilter);
      return matchSearch && matchStatus && matchLocation && matchDate;
    });
  }, [tasks, searchTerm, statusFilter, locationFilter, dateFilter]);

  // Doughnut chart data
  const doughnutData = useMemo(() => {
    const completed = tasks.filter((t) => t.status === TaskStatus.COMPLETED || t.status === TaskStatus.CLOSED).length;
    const active = tasks.filter((t) => t.status === TaskStatus.IN_PROGRESS || t.status === TaskStatus.ASSIGNED).length;
    const pending = tasks.length - completed - active;
    return {
      labels: ["Completed", "Active", "Pending"],
      datasets: [{
        data: [completed, active, pending],
        backgroundColor: ["#22c55e", "#2E3192", "#f97316"],
        borderWidth: 0,
        hoverOffset: 4,
      }],
    };
  }, [tasks]);

  // Bar chart data - monthly activity (last 6 months)
  const barData = useMemo(() => {
    const months: string[] = [];
    const counts: number[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const label = d.toLocaleString("default", { month: "short" });
      months.push(label);
      const yearMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const count = tasks.filter((t) => t.created_at.startsWith(yearMonth)).length;
      counts.push(count);
    }
    return {
      labels: months,
      datasets: [{
        label: "Requests",
        data: counts,
        backgroundColor: "#2E3192",
        borderRadius: 4,
        hoverBackgroundColor: "#1e2060",
      }],
    };
  }, [tasks]);

  // Real notifications derived from tasks
  const recentAlerts = useMemo(() => {
    return tasks
      .filter((t) => t.status !== TaskStatus.DRAFT)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 5)
      .map((t) => {
        const config = notifConfig[t.status] || { title: t.status, icon: "\uD83D\uDD14", iconBg: "bg-gray-50", iconColor: "text-gray-500", actionRequired: false };
        return {
          taskId: t.id,
          title: config.title,
          description: `${t.service_type} — ${t.location}`,
          iconBg: config.iconBg,
          iconColor: config.iconColor,
          icon: config.icon,
          actionRequired: config.actionRequired,
        };
      });
  }, [tasks]);

  const actionCount = useMemo(() =>
    tasks.filter((t) => t.status === TaskStatus.INVOICED || t.status === TaskStatus.PAYMENT_PENDING).length
  , [tasks]);

  const progress = (status: TaskStatus) => statusProgress[status] || 0;
  const style = (status: TaskStatus) => statusStyle[status] || statusStyle[TaskStatus.DRAFT];

  return (
    <div className="space-y-8">
      {isTaskModalOpen && (
        <TaskForm
          onClose={() => {
            setIsTaskModalOpen(false);
            loadTasks();
          }}
        />
      )}

      {selectedTask && (
        <TaskDetailModal
          task={selectedTask}
          onClose={() => {
            setSelectedTask(null);
            loadTasks();
          }}
          onContinueDraft={() => {
            setSelectedTask(null);
            setIsTaskModalOpen(true);
          }}
        />
      )}

      {/* Welcome Banner */}
      <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-50/50 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none" />
        <div className="z-10">
          <h1 className="text-2xl font-bold brand-blue mb-2">Enterprise Portal</h1>
          <p className="text-gray-500">Welcome back. Manage your nationwide remote operations.</p>
        </div>
        <button
          onClick={() => setIsTaskModalOpen(true)}
          className="z-10 px-6 py-3 gradient-brand text-white rounded-xl font-bold shadow-lg shadow-blue-900/20 flex items-center gap-2 transition-all transform hover:-translate-y-0.5"
        >
          + Request New Execution
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: "Total Tasks", value: stats.total, iconColor: "text-blue-100 group-hover:text-[#2E3192]" },
          { label: "Pending Invoice", value: stats.pendingInvoice, iconColor: "text-orange-100 group-hover:text-orange-500" },
          { label: "In Progress", value: stats.inProgress, iconColor: "text-blue-100 group-hover:text-blue-500" },
          { label: "Completed", value: stats.completed, iconColor: "text-green-100 group-hover:text-green-500" },
        ].map((card) => (
          <div
            key={card.label}
            className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow group"
          >
            <div className="flex justify-between items-start mb-2">
              <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">{card.label}</p>
              <span className={`text-lg ${card.iconColor} transition-colors`}>
                {card.label === "Total Tasks" ? "\u25A6" :
                  card.label === "Pending Invoice" ? "\u2709" :
                  card.label === "In Progress" ? "\u21BB" : "\u2713"}
              </span>
            </div>
            <p className="text-4xl font-black brand-blue">{card.value}</p>
          </div>
        ))}
      </div>

      {/* Charts & Alerts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Alerts */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col">
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold brand-blue">Recent Alerts</h3>
              {actionCount > 0 && (
                <span className="w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                  {actionCount}
                </span>
              )}
            </div>
            <Link to="/app/notifications" className="text-[10px] font-bold text-[#2E3192] hover:underline">View All</Link>
          </div>
          <div className="space-y-3 flex-1">
            {recentAlerts.length === 0 && (
              <div className="text-center py-6 text-gray-400">
                <p className="text-2xl mb-1">{"\uD83D\uDD14"}</p>
                <p className="text-xs font-bold">No notifications yet</p>
              </div>
            )}
            {recentAlerts.map((notif, i) => (
              <div key={i} className="flex gap-3 items-start p-3 rounded-xl hover:bg-gray-50 transition-colors cursor-pointer">
                <div className={`w-8 h-8 rounded-lg ${notif.iconBg} ${notif.iconColor} flex items-center justify-center text-xs font-bold shrink-0`}>
                  {notif.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start">
                    <p className="text-xs font-bold text-gray-900 truncate">{notif.title}</p>
                    {notif.actionRequired && <span className="w-2 h-2 bg-orange-400 rounded-full shrink-0 animate-pulse" />}
                  </div>
                  <p className="text-[10px] text-gray-500 truncate mt-0.5">{notif.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Doughnut Chart - Task Status */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col">
          <h3 className="text-sm font-bold brand-blue mb-4">Task Status</h3>
          <div className="h-40 w-full flex justify-center">
            <Doughnut
              data={doughnutData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                cutout: "65%",
                plugins: {
                  legend: { display: false },
                  tooltip: {
                    callbacks: {
                      label: (context) => context.label + ": " + context.raw + " tasks",
                    },
                  },
                },
              }}
            />
          </div>
          <div className="flex flex-wrap justify-center gap-3 mt-4 text-[10px]">
            <div className="flex items-center gap-1 text-gray-500">
              <div className="w-2 h-2 rounded-full bg-green-500" /> Done
            </div>
            <div className="flex items-center gap-1 text-gray-500">
              <div className="w-2 h-2 rounded-full bg-[#2E3192]" /> Active
            </div>
            <div className="flex items-center gap-1 text-gray-500">
              <div className="w-2 h-2 rounded-full bg-orange-500" /> Pending
            </div>
          </div>
        </div>

        {/* Bar Chart - Monthly Activity */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-sm font-bold brand-blue">Monthly Activity</h3>
            <span className="text-[10px] text-gray-400 font-bold">L6M</span>
          </div>
          <div className="relative h-48 w-full">
            <Bar
              data={barData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                  y: {
                    beginAtZero: true,
                    ticks: { stepSize: 1 },
                    grid: { color: "#f3f4f6" },
                  },
                  x: {
                    grid: { display: false },
                  },
                },
              }}
            />
          </div>
        </div>
      </div>

      {/* Operations Section with Filters & Card Grid */}
      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
        {/* Header + Filters */}
        <div className="p-6 border-b border-gray-50">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold brand-blue">Recent Operations</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs">{"\uD83D\uDD0D"}</span>
              <input
                type="text"
                placeholder="Search tasks..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-100 rounded-lg text-sm focus:outline-none focus:border-[#2E3192] transition-all"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 bg-gray-50 border border-gray-100 rounded-lg text-sm focus:outline-none focus:border-[#2E3192]"
            >
              <option value="">All Statuses</option>
              {Object.values(TaskStatus).map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <select
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              className="w-full px-3 py-2 bg-gray-50 border border-gray-100 rounded-lg text-sm focus:outline-none focus:border-[#2E3192]"
            >
              <option value="">All Locations</option>
              {locations.map((loc) => (
                <option key={loc} value={loc}>{loc}</option>
              ))}
            </select>
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="w-full px-3 py-2 bg-gray-50 border border-gray-100 rounded-lg text-sm focus:outline-none focus:border-[#2E3192] text-gray-500"
            />
          </div>
        </div>

        {/* Task Cards Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 p-6">
          {loading && (
            <div className="col-span-2 py-12 text-center text-sm text-gray-400">
              Loading tasks...
            </div>
          )}

          {!loading && filteredTasks.length === 0 && (
            <div className="col-span-2 py-12 text-center text-gray-400">
              <p className="text-3xl mb-3">{"\uD83D\uDD0D"}</p>
              <p className="font-bold">No matching operations found</p>
              <p className="text-xs mt-1">Try adjusting your filters</p>
            </div>
          )}

          {!loading &&
            filteredTasks.map((task) => {
              const pct = progress(task.status);
              const s = style(task.status);
              return (
                <div
                  key={task.id}
                  className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all overflow-hidden flex flex-col"
                >
                  {/* Card Header */}
                  <div className="p-5 border-b border-gray-50 bg-gray-50/30">
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex-1">
                        <h4 className="font-bold text-gray-900 leading-tight">{task.service_type}</h4>
                        <span className="text-[10px] font-mono text-[#2E3192] font-bold px-1.5 py-0.5 bg-blue-50 rounded">
                          #{task.id.slice(0, 8)}
                        </span>
                      </div>
                      <span className="px-2 py-1 bg-white border border-gray-100 rounded text-[10px] font-bold text-gray-400 whitespace-nowrap ml-2">
                        {task.location}
                      </span>
                    </div>
                    {task.instructions && (
                      <p className="text-[11px] text-gray-500 italic mb-4 line-clamp-2">
                        &ldquo;{task.instructions}&rdquo;
                      </p>
                    )}

                    {/* Progress bar */}
                    <div className="flex justify-between text-[10px] font-bold mb-1.5">
                      <span className={`${s.text} px-2 py-0.5 bg-gray-50 rounded-full`}>{task.status}</span>
                      <span className="text-gray-400">{pct}%</span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
                      <div
                        className={`${s.bar} h-full rounded-full transition-all duration-1000`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  {/* Status Timeline */}
                  {taskHistory[task.id] && taskHistory[task.id].length > 0 && (
                    <div className="px-5 pt-3 bg-white border-b border-gray-50">
                      <StatusHistoryTimeline steps={taskHistory[task.id]} compact />
                    </div>
                  )}

                  {/* Status Info */}
                  <div className="p-5 flex-1 bg-white">
                    <h5 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">
                      Task Details
                    </h5>
                    <div className="space-y-2">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-gray-500">Created</span>
                        <span className="font-bold text-gray-700">{new Date(task.created_at).toLocaleDateString()}</span>
                      </div>
                      <div className="flex justify-between text-[11px]">
                        <span className="text-gray-500">Status</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${s.badge}`}>{task.status}</span>
                      </div>
                      <div className="flex justify-between text-[11px]">
                        <span className="text-gray-500">Location</span>
                        <span className="font-bold text-gray-700">{task.location}</span>
                      </div>
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="p-4 bg-gray-50 border-t border-gray-100 flex justify-between items-center">
                    <span className="text-[10px] text-gray-400">
                      {new Date(task.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                    </span>
                    <button
                      onClick={() => setSelectedTask(task)}
                      className="px-3 py-1.5 bg-[#2E3192] text-white rounded-lg text-xs font-bold hover:bg-[#1e2060] transition-all shadow-sm active:scale-95"
                    >
                      {getActionText(task.status)}
                    </button>
                  </div>
                </div>
              );
            })}
        </div>

        {/* Footer link */}
        <div className="p-6 text-center border-t border-gray-50">
          <Link to="/app/tasks" className="text-sm font-bold text-[#2E3192] hover:underline">
            View All Operations
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ClientDashboard;
