import React, { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { supabase, supabaseAdmin } from "../../lib/supabase";
import { TaskStatus } from "../../types";
import AgentTaskDetail from "./AgentTaskDetail";

const nextStatusMap: Record<string, { label: string; status: TaskStatus }> = {
  [TaskStatus.ASSIGNED]: { label: "Start Task", status: TaskStatus.IN_PROGRESS },
  [TaskStatus.IN_PROGRESS]: { label: "Mark Report Due", status: TaskStatus.AWAITING_REPORT },
};

interface AgentTask {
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

const progressMap: Record<string, number> = {
  Submitted: 5,
  "Pending Invoice": 10,
  Invoiced: 15,
  "Payment Pending": 20,
  Paid: 25,
  Assigned: 30,
  "In Progress": 50,
  "Awaiting Report": 80,
  Completed: 100,
  Closed: 100,
};

const AgentTasks: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<AgentTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);

  const quickUpdateStatus = async (taskId: string, newStatus: TaskStatus) => {
    setUpdatingTaskId(taskId);
    await supabaseAdmin.from("tasks").update({ status: newStatus }).eq("id", taskId);
    await loadTasks();
    setUpdatingTaskId(null);
  };

  const loadTasks = async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setLoading(false); return; }

    const { data, error } = await supabaseAdmin
      .from("task_assignments")
      .select(`
        task_id,
        assigned_at,
        tasks:task_id (
          id, service_type, location, instructions, status, created_at,
          profiles:client_id ( full_name )
        )
      `)
      .eq("agent_id", user.id)
      .order("assigned_at", { ascending: false });

    if (error) console.error(error);
    else setTasks(data || []);
    setLoading(false);
  };

  useEffect(() => { loadTasks(); }, []);

  // Auto-open task from notification ?task= param
  useEffect(() => {
    const taskId = searchParams.get("task");
    if (taskId && !selectedTaskId) {
      setSelectedTaskId(taskId);
    }
  }, [searchParams]); // eslint-disable-line react-hooks/exhaustive-deps

  const filtered = tasks.filter((t) => {
    if (!t.tasks) return false;
    if (statusFilter !== "All" && t.tasks.status !== statusFilter) return false;
    if (search) {
      const term = search.toLowerCase();
      return (
        t.tasks.service_type.toLowerCase().includes(term) ||
        t.tasks.location.toLowerCase().includes(term) ||
        t.tasks.id.toLowerCase().includes(term) ||
        (t.tasks.profiles?.full_name || "").toLowerCase().includes(term)
      );
    }
    return true;
  });

  const statusCounts = tasks.reduce((acc, t) => {
    if (t.tasks) acc[t.tasks.status] = (acc[t.tasks.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  if (selectedTaskId) {
    return (
      <AgentTaskDetail
        taskId={selectedTaskId}
        onBack={() => {
          setSelectedTaskId(null);
          // Clear ?task= param from URL so useEffect doesn't re-open the modal
          navigate("/app/agent-tasks", { replace: true });
          loadTasks();
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold" style={{ color: "#2E3192" }}>Task Management</h1>
        <p className="text-sm text-gray-500 mt-1">Manage and track your assigned errands</p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 flex flex-col sm:flex-row gap-4 justify-between">
        <div className="flex items-center bg-gray-50 border border-gray-100 rounded-xl px-3 py-2 flex-1 max-w-md">
          <span className="text-gray-400 mr-2">&#128269;</span>
          <input
            type="text"
            placeholder="Search tasks..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="text-sm w-full bg-transparent focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 bg-gray-50 border border-gray-100 rounded-xl text-sm font-bold text-gray-600 focus:outline-none cursor-pointer"
        >
          <option value="All">All Tasks ({tasks.length})</option>
          <option value="Submitted">Submitted ({statusCounts["Submitted"] || 0})</option>
          <option value="Pending Invoice">Pending Invoice ({statusCounts["Pending Invoice"] || 0})</option>
          <option value="Invoiced">Invoiced ({statusCounts["Invoiced"] || 0})</option>
          <option value="Payment Pending">Payment Pending ({statusCounts["Payment Pending"] || 0})</option>
          <option value="Paid">Paid ({statusCounts["Paid"] || 0})</option>
          <option value="Assigned">Assigned ({statusCounts["Assigned"] || 0})</option>
          <option value="In Progress">In Progress ({statusCounts["In Progress"] || 0})</option>
          <option value="Awaiting Report">Awaiting Report ({statusCounts["Awaiting Report"] || 0})</option>
          <option value="Completed">Completed ({statusCounts["Completed"] || 0})</option>
          <option value="Closed">Closed ({statusCounts["Closed"] || 0})</option>
        </select>
      </div>

      {/* Task Cards Grid */}
      {loading ? (
        <div className="text-center py-12 text-gray-400">Loading tasks...</div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-12 text-center">
          <p className="text-4xl mb-3">&#128203;</p>
          <p className="text-gray-500 font-medium">No tasks found</p>
          <p className="text-xs text-gray-400 mt-1">Try adjusting your search or filter</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((row) => {
            const task = row.tasks;
            if (!task) return null;
            const colors = statusColors[task.status] || statusColors.Assigned;
            const progress = progressMap[task.status] || 0;

            return (
              <div
                key={task.id}
                className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md hover:border-[#2E3192]/20 transition-all group"
              >
                <div className="p-5 space-y-4">
                  {/* Status Badge */}
                  <div className="flex items-center justify-between">
                    <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide ${colors.bg} ${colors.text}`}>
                      {task.status}
                    </span>
                    <span className="text-[10px] text-gray-400 font-bold">{task.id.slice(0, 8).toUpperCase()}</span>
                  </div>

                  {/* Title & Description */}
                  <div>
                    <h3 className="font-bold text-gray-900 group-hover:text-[#2E3192] transition-colors">
                      {task.service_type}
                    </h3>
                    <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                      {task.instructions || "No description available"}
                    </p>
                  </div>

                  {/* Client & Location */}
                  <div className="flex items-center gap-2 text-xs text-gray-500">
                    <span>&#128205;</span>
                    <span>{task.location}</span>
                    <span className="text-gray-300">|</span>
                    <span>&#128100;</span>
                    <span>{task.profiles?.full_name || "Client"}</span>
                  </div>

                  {/* Due Date */}
                  <div className="flex items-center gap-2 text-xs">
                    <span>&#128197;</span>
                    <span className="text-gray-500">
                      Assigned: {new Date(row.assigned_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div>
                    <div className="flex justify-between text-[10px] font-bold mb-1">
                      <span className="text-gray-400">Progress</span>
                      <span style={{ color: "#2E3192" }}>{progress}%</span>
                    </div>
                    <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${progress}%`, backgroundColor: progress === 100 ? "#22c55e" : "#2E3192" }}
                      />
                    </div>
                  </div>
                </div>

                {/* Footer */}
                <div className="px-5 py-3 bg-gray-50/50 border-t border-gray-50 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center text-[10px] font-bold text-[#2E3192] flex-shrink-0">
                      {(task.profiles?.full_name || "C")[0]}
                    </div>
                    <span className="text-[10px] text-gray-500 truncate">{task.profiles?.full_name || "Client"}</span>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {nextStatusMap[task.status] && (
                      <button
                        onClick={(e) => { e.stopPropagation(); quickUpdateStatus(task.id, nextStatusMap[task.status].status); }}
                        disabled={updatingTaskId === task.id}
                        className="px-3 py-1.5 bg-green-600 text-white rounded-lg text-xs font-bold hover:bg-green-700 disabled:opacity-50 transition-colors"
                      >
                        {updatingTaskId === task.id ? "..." : nextStatusMap[task.status].label}
                      </button>
                    )}
                    <button
                      onClick={() => setSelectedTaskId(task.id)}
                      className="px-4 py-1.5 bg-[#2E3192] text-white rounded-lg text-xs font-bold hover:opacity-90 transition-colors"
                    >
                      {task.status === TaskStatus.COMPLETED ? "View" : "Details"}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AgentTasks;
