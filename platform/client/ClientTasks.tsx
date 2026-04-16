import React, { useState, useEffect, useMemo } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { supabase, supabaseAdmin } from "../../lib/supabase";
import { TaskStatus } from "../../types";
import TaskDetailModal from "../components/TaskDetailModal";
import TaskForm from "../components/TaskForm";
import Pagination from "../components/Pagination";
import BulkSelectionToolbar from "../components/BulkSelectionToolbar";

interface Task {
  id: string;
  service_type: string;
  location: string;
  instructions: string;
  status: TaskStatus;
  created_at: string;
}

const statusColors: Record<string, string> = {
  Draft: "bg-gray-100 text-gray-500",
  Submitted: "bg-gray-100 text-gray-600",
  "Pending Invoice": "bg-yellow-50 text-yellow-700",
  Invoiced: "bg-orange-50 text-orange-600",
  "Payment Pending": "bg-purple-50 text-purple-600",
  Paid: "bg-green-50 text-green-600",
  Assigned: "bg-blue-50 text-blue-600",
  "In Progress": "bg-blue-50 text-blue-700",
  "Awaiting Report": "bg-indigo-50 text-indigo-600",
  Completed: "bg-green-50 text-green-700",
  Closed: "bg-gray-100 text-gray-500",
};

const actionConfig: Record<string, { text: string; style: string }> = {
  Draft: { text: "Continue", style: "bg-gray-500 text-white" },
  Submitted: { text: "Track", style: "bg-gray-500 text-white" },
  Invoiced: { text: "Review & Pay", style: "bg-[#2E3192] text-white animate-pulse" },
  "Payment Pending": { text: "Upload Proof", style: "bg-green-500 text-white" },
  Completed: { text: "View Report", style: "bg-[#2E3192] text-white" },
  Closed: { text: "View Report", style: "bg-gray-500 text-white" },
};

const subStatusHints: Record<string, string> = {
  Invoiced: "Quote Ready!",
  "Payment Pending": "Upload Required",
  Assigned: "Agent Matched",
  "Awaiting Report": "Almost Done",
};

const PAGE_SIZE = 10;

const ClientTasks: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [isTaskFormOpen, setIsTaskFormOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const loadTasks = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabaseAdmin
      .from("tasks")
      .select("*")
      .eq("client_id", user.id)
      .order("created_at", { ascending: false });
    if (data) setTasks(data);
    setLoading(false);
  };

  useEffect(() => {
    loadTasks();
    const channel = supabase
      .channel("client-tasks")
      .on("postgres_changes", { event: "*", schema: "public", table: "tasks" }, () => loadTasks())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  // Auto-open task from notification ?task= param
  useEffect(() => {
    const taskId = searchParams.get("task");
    if (taskId && tasks.length > 0 && !selectedTask) {
      const match = tasks.find((t) => t.id === taskId);
      if (match) setSelectedTask(match);
    }
  }, [searchParams, tasks]);

  const filtered = useMemo(() => {
    return tasks
      .filter((t) => {
        const matchSearch = !searchTerm || t.service_type.toLowerCase().includes(searchTerm.toLowerCase()) || t.id.includes(searchTerm) || t.location.toLowerCase().includes(searchTerm.toLowerCase());
        const matchStatus = !statusFilter || t.status === statusFilter;
        return matchSearch && matchStatus;
      })
      .sort((a, b) => {
        if (sortBy === "newest") return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        if (sortBy === "oldest") return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        return 0;
      });
  }, [tasks, searchTerm, statusFilter, sortBy]);

  const paged = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  // Reset page when filters change
  useEffect(() => { setPage(1); }, [searchTerm, statusFilter, sortBy]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const statuses = ["", "Submitted", "Invoiced", "Payment Pending", "Paid", "In Progress", "Completed"];

  if (loading) return <div className="p-8 text-center text-gray-400">Loading tasks...</div>;

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-[#2E3192]">My Requests</h1>
          <p className="text-sm text-gray-500">{tasks.length} total requests</p>
        </div>
        <button
          onClick={() => setIsTaskFormOpen(true)}
          className="px-5 py-2.5 bg-[#2E3192] text-white rounded-xl font-bold hover:opacity-90 transition-all flex items-center gap-2"
        >
          + New Task
        </button>
      </div>

      {/* Status Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {statuses.map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
              statusFilter === s
                ? "bg-[#2E3192] text-white"
                : "bg-gray-100 text-gray-500 hover:bg-gray-200"
            }`}
          >
            {s || "All"}
          </button>
        ))}
      </div>

      {/* Search & Sort */}
      <div className="flex gap-4">
        <div className="relative flex-1">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">&#128269;</span>
          <input
            type="text"
            placeholder="Search tasks..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-100 rounded-xl text-sm focus:outline-none focus:border-[#2E3192]"
          />
        </div>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="px-4 py-2.5 bg-gray-50 border border-gray-100 rounded-xl text-sm focus:outline-none focus:border-[#2E3192]"
        >
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
        </select>
      </div>

      {/* Bulk Selection Toolbar */}
      <BulkSelectionToolbar
        selectedCount={selectedIds.size}
        totalCount={filtered.length}
        onSelectAll={() => setSelectedIds(new Set(filtered.map((t) => t.id)))}
        onDeselectAll={() => setSelectedIds(new Set())}
        actions={[
          { label: "Export CSV", onClick: () => {}, variant: "primary" },
        ]}
      />

      {/* Tasks Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-50 text-xs font-bold text-gray-400 uppercase">
              <th className="p-4 w-10">
                <input
                  type="checkbox"
                  checked={paged.length > 0 && paged.every((t) => selectedIds.has(t.id))}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setSelectedIds((prev) => { const next = new Set(prev); paged.forEach((t) => next.add(t.id)); return next; });
                    } else {
                      setSelectedIds((prev) => { const next = new Set(prev); paged.forEach((t) => next.delete(t.id)); return next; });
                    }
                  }}
                  className="accent-[#2E3192]"
                />
              </th>
              <th className="text-left p-4">Task ID</th>
              <th className="text-left p-4">Service</th>
              <th className="text-left p-4">Location</th>
              <th className="text-left p-4">Status</th>
              <th className="text-left p-4">Created</th>
              <th className="text-right p-4">Action</th>
            </tr>
          </thead>
          <tbody>
            {paged.map((task) => {
              const action = actionConfig[task.status] || { text: "View Details", style: "bg-gray-100 text-gray-600" };
              const subHint = subStatusHints[task.status];
              return (
                <tr key={task.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                  <td className="p-4">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(task.id)}
                      onChange={() => toggleSelect(task.id)}
                      className="accent-[#2E3192]"
                    />
                  </td>
                  <td className="p-4">
                    <span className="text-xs font-mono font-bold text-[#2E3192] bg-blue-50 px-2 py-0.5 rounded">
                      #{task.id.slice(0, 8)}
                    </span>
                  </td>
                  <td className="p-4">
                    <p className="text-sm font-bold text-gray-900">{task.service_type}</p>
                    <p className="text-xs text-gray-400 truncate max-w-[200px]">{task.instructions}</p>
                  </td>
                  <td className="p-4 text-sm text-gray-600">{task.location}</td>
                  <td className="p-4">
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${statusColors[task.status] || "bg-gray-100 text-gray-500"}`}>
                      {task.status}
                    </span>
                    {subHint && (
                      <p className="text-[10px] font-bold text-orange-500 mt-0.5">{subHint}</p>
                    )}
                  </td>
                  <td className="p-4 text-xs text-gray-400">
                    {new Date(task.created_at).toLocaleDateString()}
                  </td>
                  <td className="p-4 text-right">
                    <button
                      onClick={() => setSelectedTask(task)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${action.style}`}
                    >
                      {action.text}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {filtered.length === 0 && (
          <div className="p-12 text-center text-gray-400">
            <p className="text-3xl mb-2">&#128269;</p>
            <p className="font-bold">No matching tasks found</p>
            <p className="text-xs">Try adjusting your filters</p>
          </div>
        )}

        <Pagination
          currentPage={page}
          totalItems={filtered.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
        />
      </div>

      {/* Modals */}
      {selectedTask && (
        <TaskDetailModal
          task={selectedTask}
          onClose={() => {
            setSelectedTask(null);
            // Clear ?task= param so useEffect doesn't re-open the modal
            navigate("/app/tasks", { replace: true });
            loadTasks();
          }}
          onContinueDraft={() => {
            setSelectedTask(null);
            navigate("/app/tasks", { replace: true });
            setIsTaskFormOpen(true);
          }}
        />
      )}
      {isTaskFormOpen && (
        <TaskForm
          onClose={() => { setIsTaskFormOpen(false); loadTasks(); }}
        />
      )}
    </div>
  );
};

export default ClientTasks;
