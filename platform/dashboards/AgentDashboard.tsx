import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase, supabaseAdmin } from "../../lib/supabase";
import { TaskStatus, StatusHistoryEntry } from "../../types";
import StatusHistoryTimeline from "../components/StatusHistoryTimeline";
import "../../lib/chartSetup";
import { Bar, Doughnut } from "react-chartjs-2";

interface AlertItem {
  id: string;
  title: string;
  description: string;
  type: string;
  is_critical: boolean;
  created_at: string;
}

interface AssignedTask {
  task_id: string;
  assigned_at: string;
  tasks: {
    id: string;
    service_type: string;
    location: string;
    instructions: string;
    status: TaskStatus;
    created_at: string;
    profiles: { full_name: string | null } | null;
  };
}

const statusColors: Record<string, { bg: string; text: string }> = {
  Submitted: { bg: "bg-sky-100", text: "text-sky-700" },
  "Pending Invoice": { bg: "bg-amber-100", text: "text-amber-700" },
  Invoiced: { bg: "bg-indigo-100", text: "text-indigo-700" },
  "Payment Pending": { bg: "bg-yellow-100", text: "text-yellow-700" },
  Paid: { bg: "bg-emerald-100", text: "text-emerald-700" },
  Assigned: { bg: "bg-purple-100", text: "text-purple-700" },
  "In Progress": { bg: "bg-blue-100", text: "text-blue-700" },
  "Awaiting Report": { bg: "bg-orange-100", text: "text-orange-700" },
  Completed: { bg: "bg-green-100", text: "text-green-700" },
  Closed: { bg: "bg-gray-100", text: "text-gray-600" },
};

const AgentDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<AssignedTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [taskHistory, setTaskHistory] = useState<Record<string, StatusHistoryEntry[]>>({});

  const loadAssignments = async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setLoading(false); return; }

    const { data, error } = await supabaseAdmin
      .from("task_assignments")
      .select(`
        task_id, assigned_at,
        tasks:task_id (
          id, service_type, location, instructions, status, created_at,
          profiles:client_id ( full_name )
        )
      `)
      .eq("agent_id", user.id)
      .order("assigned_at", { ascending: false });

    if (error) console.error(error);
    else {
      // Filter out any rows where the task join returned null
      const validData = (data || []).filter((row: any) => row.tasks !== null);
      setTasks(validData);

      // Fetch task history for timelines
      const taskIds = (data || []).map((t: any) => t.task_id);
      if (taskIds.length > 0) {
        const { data: historyData } = await supabaseAdmin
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

    // Fetch recent alerts from both broadcast and personal notifications
    // Only show broadcasts created after this user signed up
    const { data: broadcastAlerts } = await supabaseAdmin
      .from("notifications")
      .select("id, title, description, type, is_critical, created_at")
      .or("target_role.is.null,target_role.eq.Agent")
      .gte("created_at", user.created_at)
      .order("created_at", { ascending: false })
      .limit(5);

    const { data: personalAlerts } = await supabaseAdmin
      .from("client_notifications")
      .select("id, title, message, type, is_read, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(5);

    // Merge personal notifications into the same shape
    const personalMapped = (personalAlerts || []).map((n: any) => ({
      id: n.id,
      title: n.title,
      description: n.message,
      type: n.type || "assignment",
      is_critical: false,
      created_at: n.created_at,
    }));

    const merged = [...(broadcastAlerts || []), ...personalMapped]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 5);

    setAlerts(merged);

    setLoading(false);
  };

  useEffect(() => { loadAssignments(); }, []);

  const activeTasks = tasks.filter(
    (t) => t.tasks?.status === TaskStatus.IN_PROGRESS || t.tasks?.status === TaskStatus.ASSIGNED
  );
  const completedTasks = tasks.filter(
    (t) => t.tasks?.status === TaskStatus.COMPLETED || t.tasks?.status === TaskStatus.CLOSED
  );
  const completedThisMonth = completedTasks.filter((t) => {
    const d = new Date(t.tasks?.created_at || "");
    const now = new Date();
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });
  const pendingTasks = tasks.filter(
    (t) => t.tasks?.status === TaskStatus.AWAITING_REPORT
  );

  const completionRate = tasks.length > 0 ? Math.round((completedTasks.length / tasks.length) * 100) : 0;

  // Filtered active tasks
  const filteredTasks = tasks.filter((t) => {
    if (!t.tasks) return false;
    if (statusFilter !== "All" && t.tasks.status !== statusFilter) return false;
    if (search) {
      const term = search.toLowerCase();
      return (
        t.tasks.service_type.toLowerCase().includes(term) ||
        t.tasks.location.toLowerCase().includes(term) ||
        (t.tasks.profiles?.full_name || "").toLowerCase().includes(term)
      );
    }
    return true;
  });

  // Weekly activity data based on real task assignments
  const weekDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const weekData = (() => {
    const counts = [0, 0, 0, 0, 0, 0, 0];
    const now = new Date();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay() + 1); // Monday
    startOfWeek.setHours(0, 0, 0, 0);
    tasks.forEach((t) => {
      const d = new Date(t.assigned_at);
      if (d >= startOfWeek) {
        const dayIndex = (d.getDay() + 6) % 7; // Mon=0, Sun=6
        counts[dayIndex]++;
      }
    });
    return counts;
  })();

  const barData = {
    labels: weekDays,
    datasets: [{
      label: "Tasks Completed",
      data: weekData,
      backgroundColor: "#2E3192",
      borderRadius: 8,
      barThickness: 24,
    }],
  };

  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      y: { beginAtZero: true, ticks: { stepSize: 1 }, grid: { color: "#f3f4f6" } },
      x: { grid: { display: false } },
    },
  };

  const doughnutData = {
    labels: ["Completed", "Pending"],
    datasets: [{
      data: [completedTasks.length || 1, (tasks.length - completedTasks.length) || 1],
      backgroundColor: ["#2E3192", "#e5e7eb"],
      borderWidth: 0,
      cutout: "75%",
    }],
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
  };

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 border-l-4 border-l-gray-400 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-gray-400 text-xs font-bold uppercase mb-1">Total Tasks</h4>
              <p className="text-3xl font-black" style={{ color: "#2E3192" }}>{tasks.length}</p>
            </div>
            <div className="w-12 h-12 bg-gray-50 rounded-xl flex items-center justify-center text-xl">&#128203;</div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 border-l-4 border-l-[#2E3192] hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-gray-400 text-xs font-bold uppercase mb-1">Completed</h4>
              <p className="text-3xl font-black" style={{ color: "#2E3192" }}>{completedTasks.length}</p>
            </div>
            <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center text-xl">&#10003;</div>
          </div>
          {completedThisMonth.length > 0 && (
            <p className="text-[10px] text-green-600 font-bold mt-2">+{completedThisMonth.length} this month</p>
          )}
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 border-l-4 border-l-yellow-500 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-gray-400 text-xs font-bold uppercase mb-1">Active Jobs</h4>
              <p className="text-3xl font-black" style={{ color: "#2E3192" }}>{activeTasks.length}</p>
            </div>
            <div className="w-12 h-12 bg-yellow-50 rounded-xl flex items-center justify-center text-xl">&#9889;</div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 border-l-4 border-l-orange-500 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-gray-400 text-xs font-bold uppercase mb-1">Awaiting Report</h4>
              <p className="text-3xl font-black" style={{ color: "#2E3192" }}>{pendingTasks.length}</p>
            </div>
            <div className="w-12 h-12 bg-orange-50 rounded-xl flex items-center justify-center text-xl">&#9203;</div>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Weekly Activity */}
        <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h3 className="font-bold text-gray-900 mb-4">Weekly Activity</h3>
          <div style={{ height: "220px" }}>
            <Bar data={barData} options={barOptions} />
          </div>
        </div>

        {/* Completion Rate */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h3 className="font-bold text-gray-900 mb-4">Completion Rate</h3>
          <div className="relative" style={{ height: "180px" }}>
            <Doughnut data={doughnutData} options={doughnutOptions} />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <p className="text-3xl font-black" style={{ color: "#2E3192" }}>{completionRate}%</p>
                <p className="text-[10px] text-gray-400 font-bold">COMPLETE</p>
              </div>
            </div>
          </div>
          <div className="mt-4 flex justify-center gap-6 text-xs">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-[#2E3192]" />
              <span className="text-gray-600">Completed ({completedTasks.length})</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-gray-200" />
              <span className="text-gray-600">Pending ({tasks.length - completedTasks.length})</span>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Alerts */}
      {alerts.length > 0 && (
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
              onClick={() => navigate("/app/agent-notifications")}
              className="text-[10px] font-bold text-[#2E3192] hover:underline"
            >
              View All
            </button>
          </div>
          <div className="space-y-3">
            {alerts.map((alert) => (
              <div
                key={alert.id}
                className={`flex items-start gap-3 p-3 rounded-xl hover:bg-gray-50 transition-colors ${
                  alert.is_critical ? "border-l-3 border-l-red-500 bg-red-50/30" : ""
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
                <span className="text-[10px] text-gray-400 flex-shrink-0">
                  {new Date(alert.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Active Tasks */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <h3 className="font-bold" style={{ color: "#2E3192" }}>My Tasks</h3>
          <div className="flex gap-3">
            <div className="flex items-center bg-gray-50 border border-gray-100 rounded-xl px-3 py-2">
              <span className="text-gray-400 mr-2 text-xs">&#128269;</span>
              <input
                type="text"
                placeholder="Search..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="text-xs bg-transparent focus:outline-none w-32"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 bg-gray-50 border border-gray-100 rounded-xl text-xs font-bold text-gray-600 focus:outline-none cursor-pointer"
            >
              <option value="All">All Statuses</option>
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
          </div>
        </div>

        <div className="p-6">
          {loading && <p className="text-sm text-gray-400 text-center py-6">Loading...</p>}

          {!loading && filteredTasks.length === 0 && (
            <p className="text-sm text-gray-400 text-center py-6">No tasks found.</p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredTasks.slice(0, 6).map((row) => {
              const task = row.tasks;
              if (!task) return null;
              const colors = statusColors[task.status] || statusColors.Assigned;
              const progress = task.status === TaskStatus.COMPLETED || task.status === TaskStatus.CLOSED ? 100
                : task.status === TaskStatus.AWAITING_REPORT ? 80
                : task.status === TaskStatus.IN_PROGRESS ? 50 : 10;

              return (
                <div key={task.id} className="border border-gray-100 rounded-xl p-4 hover:border-[#2E3192]/20 hover:shadow-sm transition-all">
                  <div className="flex items-center justify-between mb-2">
                    <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${colors.bg} ${colors.text}`}>
                      {task.status}
                    </span>
                    <span className="text-[9px] text-gray-400 font-bold">{task.id.slice(0, 8).toUpperCase()}</span>
                  </div>
                  <h4 className="font-bold text-sm text-gray-900 mb-1">{task.service_type}</h4>
                  <p className="text-xs text-gray-500 mb-3">
                    {task.location} - {task.profiles?.full_name || "Client"}
                  </p>
                  {/* Progress */}
                  <div className="mb-3">
                    <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${progress}%`, backgroundColor: progress === 100 ? "#22c55e" : "#2E3192" }}
                      />
                    </div>
                    <p className="text-[9px] text-gray-400 font-bold mt-1 text-right">{progress}%</p>
                  </div>
                  {/* Status Timeline */}
                  {taskHistory[task.id] && taskHistory[task.id].length > 0 && (
                    <div className="mb-3">
                      <StatusHistoryTimeline steps={taskHistory[task.id]} compact />
                    </div>
                  )}

                  <button
                    onClick={() => navigate(`/app/agent-tasks?task=${task.id}`)}
                    className="w-full py-2 border border-gray-200 rounded-lg text-xs font-bold text-gray-600 hover:bg-[#2E3192] hover:text-white hover:border-[#2E3192] transition-colors"
                  >
                    View Details
                  </button>
                </div>
              );
            })}
          </div>

          {filteredTasks.length > 6 && (
            <div className="text-center mt-4">
              <button
                onClick={() => navigate("/app/agent-tasks")}
                className="text-sm font-bold text-[#2E3192] hover:underline"
              >
                View All Tasks ({filteredTasks.length})
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Guidelines */}
      <div className="bg-gray-50 p-6 rounded-2xl border border-dashed border-gray-300">
        <h4 className="text-sm font-bold mb-2" style={{ color: "#2E3192" }}>Reporting Guidelines</h4>
        <p className="text-xs text-gray-500 leading-relaxed">
          Remember to upload high-resolution photos and obtain digital signatures where required.
          All reports must be submitted within 3 hours of task completion to ensure same-day client delivery.
        </p>
      </div>
    </div>
  );
};

export default AgentDashboard;
