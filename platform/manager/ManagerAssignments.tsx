import React, { useEffect, useState, useMemo } from "react";
import { supabase } from "../../lib/supabase";
import StatusBadge from "../components/StatusBadge";
import Pagination from "../components/Pagination";
import AssignAgentModal from "../components/AssignAgentModal";
import BulkSelectionToolbar from "../components/BulkSelectionToolbar";
import TaskForm from "../components/TaskForm";

interface TaskRow {
  id: string;
  service_type: string;
  location: string;
  status: string;
  created_at: string;
  client_name: string;
  assigned_agent: string;
}

const PAGE_SIZE = 10;

const ManagerAssignments: React.FC = () => {
  const [tasks, setTasks] = useState<TaskRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [assignTaskId, setAssignTaskId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isTaskFormOpen, setIsTaskFormOpen] = useState(false);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const loadTasks = async () => {
    setLoading(true);

    // Load tasks that are ready to be assigned or already assigned
    const { data, error } = await supabase
      .from("tasks")
      .select(`
        id, service_type, location, status, created_at,
        client:client_id ( full_name ),
        agent:assigned_agent_id ( full_name )
      `)
      .in("status", ["Paid", "Assigned", "In Progress", "Awaiting Report", "Completed"])
      .order("created_at", { ascending: false });

    if (error) console.error(error);

    const rows: TaskRow[] = (data || []).map((t: any) => ({
      id: t.id,
      service_type: t.service_type || "\u2014",
      location: t.location || "Not Set",
      status: t.status,
      created_at: t.created_at,
      client_name: t.client?.full_name || "Unknown",
      assigned_agent: t.agent?.full_name || "Unassigned",
    }));

    setTasks(rows);
    setLoading(false);
  };

  useEffect(() => {
    loadTasks();
  }, []);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter]);

  const statusTabs = ["all", "Paid", "Assigned", "In Progress", "Awaiting Report", "Completed"];

  const filtered = useMemo(() => {
    return tasks.filter((t) => {
      const matchStatus = statusFilter === "all" || t.status === statusFilter;
      const term = search.toLowerCase();
      const matchSearch =
        !search ||
        t.service_type.toLowerCase().includes(term) ||
        t.location.toLowerCase().includes(term) ||
        t.client_name.toLowerCase().includes(term) ||
        t.assigned_agent.toLowerCase().includes(term) ||
        t.id.toLowerCase().includes(term);
      return matchStatus && matchSearch;
    });
  }, [tasks, search, statusFilter]);

  const paged = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  const stats = useMemo(() => {
    const pending = tasks.filter((t) => t.status === "Paid").length;
    const assigned = tasks.filter((t) => t.status === "Assigned").length;
    const inProgress = tasks.filter((t) => t.status === "In Progress").length;
    const completed = tasks.filter((t) => t.status === "Completed").length;
    return { pending, assigned, inProgress, completed };
  }, [tasks]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold" style={{ color: "#2E3192" }}>
          Task Assignments
        </h1>
        <button
          onClick={() => setIsTaskFormOpen(true)}
          className="px-5 py-2.5 bg-[#2E3192] text-white rounded-xl text-sm font-bold hover:opacity-90 transition-all flex items-center gap-2"
        >
          + Create Task
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-gray-100">
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">
            Awaiting Assignment
          </p>
          <p className="text-2xl font-black text-orange-600">{stats.pending}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-gray-100">
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">
            Assigned
          </p>
          <p className="text-2xl font-black" style={{ color: "#2E3192" }}>{stats.assigned}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-gray-100">
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">
            In Progress
          </p>
          <p className="text-2xl font-black text-blue-600">{stats.inProgress}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-gray-100">
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">
            Completed
          </p>
          <p className="text-2xl font-black text-green-600">{stats.completed}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {statusTabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setStatusFilter(tab)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
              statusFilter === tab
                ? "bg-[#2E3192] text-white"
                : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"
            }`}
          >
            {tab === "all" ? "All Tasks" : tab}
          </button>
        ))}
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

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-50">
          <input
            type="text"
            placeholder="Search by service, location, client, or agent..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full max-w-md px-4 py-2 bg-gray-50 border border-gray-100 rounded-lg text-sm focus:outline-none focus:border-[#2E3192]"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-xs uppercase font-bold border-b border-gray-50">
                <th className="px-4 py-4 w-10">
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
                <th className="px-6 py-4">Task</th>
                <th className="px-6 py-4">Client</th>
                <th className="px-6 py-4">Location</th>
                <th className="px-6 py-4">Agent</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-sm">
              {loading && (
                <tr>
                  <td colSpan={8} className="px-6 py-8 text-center text-gray-400">Loading...</td>
                </tr>
              )}
              {!loading && paged.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-6 py-8 text-center text-gray-400">No tasks found.</td>
                </tr>
              )}
              {paged.map((task) => (
                <tr key={task.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-4">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(task.id)}
                      onChange={() => toggleSelect(task.id)}
                      className="accent-[#2E3192]"
                    />
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-bold text-gray-900">{task.service_type}</div>
                    <div className="text-xs text-gray-400 font-mono">{task.id.slice(0, 8)}</div>
                  </td>
                  <td className="px-6 py-4 text-gray-600">{task.client_name}</td>
                  <td className="px-6 py-4 text-gray-600">{task.location}</td>
                  <td className="px-6 py-4">
                    {task.assigned_agent === "Unassigned" ? (
                      <span className="text-orange-500 font-bold text-xs">Unassigned</span>
                    ) : (
                      <span className="text-gray-800 font-medium">{task.assigned_agent}</span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <StatusBadge status={task.status} />
                  </td>
                  <td className="px-6 py-4 text-xs text-gray-400">
                    {new Date(task.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 text-right">
                    {task.status === "Paid" ? (
                      <button
                        onClick={() => setAssignTaskId(task.id)}
                        className="px-4 py-2 bg-[#2E3192] text-white rounded-lg text-xs font-bold hover:opacity-90"
                      >
                        Assign Agent
                      </button>
                    ) : (
                      <button
                        onClick={() => setAssignTaskId(task.id)}
                        className="px-4 py-2 bg-white border border-gray-200 text-gray-600 rounded-lg text-xs font-bold hover:bg-gray-50"
                      >
                        Reassign
                      </button>
                    )}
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

      {/* Assign Agent Modal */}
      {assignTaskId && (
        <AssignAgentModal
          taskId={assignTaskId}
          onClose={() => {
            setAssignTaskId(null);
            loadTasks();
          }}
        />
      )}

      {/* Create Task Modal */}
      {isTaskFormOpen && (
        <TaskForm
          onClose={() => {
            setIsTaskFormOpen(false);
            loadTasks();
          }}
        />
      )}
    </div>
  );
};

export default ManagerAssignments;
