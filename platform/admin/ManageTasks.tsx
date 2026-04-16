import React, { useEffect, useState, useMemo } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { supabase, supabaseAdmin } from "../../lib/supabase";
import StatusBadge from "../components/StatusBadge";
import Pagination from "../components/Pagination";
import QuoteGenerationModal from "../components/QuoteGenerationModal";
import AssignAgentModal from "../components/AssignAgentModal";
import TaskDetailAdmin from "../components/TaskDetailAdmin";
import ReportReviewModal from "../components/ReportReviewModal";
import StatusUpdateModal from "../components/StatusUpdateModal";
import Toast from "../components/Toast";

interface Task {
  id: string;
  client_id: string;
  service_type: string;
  location: string;
  instructions: string;
  status: string;
  created_at: string;
  client: { full_name: string; email: string } | null;
  agent: { full_name: string } | null;
}

const statusTabs = [
  "All",
  "Submitted",
  "Pending Invoice",
  "Invoiced",
  "Paid",
  "Assigned",
  "In Progress",
  "Awaiting Report",
  "Completed",
  "Closed",
];

const PAGE_SIZE = 10;

const ManageTasks: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const initialTab = searchParams.get("tab") || "All";
  const [activeTab, setActiveTab] = useState(statusTabs.includes(initialTab) ? initialTab : "All");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [page, setPage] = useState(1);

  // Modals
  const [quoteTask, setQuoteTask] = useState<Task | null>(null);
  const [assignTaskId, setAssignTaskId] = useState<string | null>(null);
  const [detailTask, setDetailTask] = useState<Task | null>(null);
  const [detailReadOnly, setDetailReadOnly] = useState(false);
  const [reviewTaskId, setReviewTaskId] = useState<string | null>(null);
  const [reviewTaskService, setReviewTaskService] = useState("");
  const [statusUpdateTask, setStatusUpdateTask] = useState<Task | null>(null);
  const [toastMessage, setToastMessage] = useState("");

  // Payment data
  const [paymentStatuses, setPaymentStatuses] = useState<Record<string, string>>({});

  const loadData = async () => {
    setLoading(true);
    const { data } = await supabaseAdmin
      .from("tasks")
      .select(
        `id, client_id, service_type, location, instructions, status, created_at,
        client:client_id ( full_name, email )`
      )
      .order("created_at", { ascending: false });

    const taskList: Task[] = ((data as any) || []).map((t: any) => ({
      ...t,
      agent: null,
    }));

    // Fetch agent assignments separately
    const taskIds = taskList.map((t) => t.id);
    if (taskIds.length > 0) {
      const { data: assignments } = await supabaseAdmin
        .from("task_assignments")
        .select("task_id, agent:agent_id ( full_name )")
        .in("task_id", taskIds);

      if (assignments) {
        const agentMap: Record<string, { full_name: string } | null> = {};
        assignments.forEach((a: any) => {
          agentMap[a.task_id] = a.agent;
        });
        taskList.forEach((t) => {
          t.agent = agentMap[t.id] || null;
        });
      }
    }

    setTasks(taskList);

    // Fetch payment statuses for all tasks
    if (taskIds.length > 0) {
      const { data: invoices } = await supabaseAdmin
        .from("invoices")
        .select("task_id, status")
        .in("task_id", taskIds);

      if (invoices) {
        const payMap: Record<string, string> = {};
        invoices.forEach((inv: any) => {
          payMap[inv.task_id] = inv.status;
        });
        setPaymentStatuses(payMap);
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
  }, []);

  // Auto-open task from notification ?task= param
  useEffect(() => {
    const taskId = searchParams.get("task");
    if (taskId && tasks.length > 0 && !detailTask) {
      const match = tasks.find((t) => t.id === taskId);
      if (match) {
        setDetailTask(match);
        setDetailReadOnly(true);
      }
    }
  }, [searchParams, tasks]);

  const filtered = useMemo(() => {
    let result = tasks;

    // Tab filter
    if (activeTab !== "All") {
      result = result.filter((t) => t.status === activeTab);
    }

    // Search
    if (search) {
      const term = search.toLowerCase();
      result = result.filter(
        (t) =>
          t.client?.full_name?.toLowerCase().includes(term) ||
          t.service_type.toLowerCase().includes(term) ||
          t.location.toLowerCase().includes(term) ||
          t.id.toLowerCase().includes(term)
      );
    }

    // Sort
    if (sortBy === "newest") {
      result = [...result].sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    } else if (sortBy === "oldest") {
      result = [...result].sort(
        (a, b) =>
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );
    } else if (sortBy === "service") {
      result = [...result].sort((a, b) =>
        a.service_type.localeCompare(b.service_type)
      );
    }

    return result;
  }, [tasks, activeTab, search, sortBy]);

  const paged = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  // Reset page when filters change
  useEffect(() => {
    setPage(1);
  }, [activeTab, search, sortBy]);

  const tabCounts = useMemo(() => {
    const counts: Record<string, number> = { All: tasks.length };
    tasks.forEach((t) => {
      counts[t.status] = (counts[t.status] || 0) + 1;
    });
    return counts;
  }, [tasks]);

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
            onClick={() => setQuoteTask(task)}
            className="px-4 py-2 bg-[#2E3192] text-white rounded-lg text-xs font-bold hover:opacity-90"
          >
            Create Quote
          </button>
        );
      case "Pending Invoice":
        return (
          <button
            onClick={() => setStatusUpdateTask(task)}
            className="px-4 py-2 bg-yellow-500 text-white rounded-lg text-xs font-bold hover:bg-yellow-600"
          >
            Generate Invoice
          </button>
        );
      case "Payment Pending":
        return (
          <button
            onClick={() => {
              setDetailTask(task);
              setDetailReadOnly(false);
            }}
            className="px-4 py-2 bg-orange-500 text-white rounded-lg text-xs font-bold hover:bg-orange-600"
          >
            Verify
          </button>
        );
      case "Paid":
        return (
          <button
            onClick={() => setAssignTaskId(task.id)}
            className="px-4 py-2 bg-green-600 text-white rounded-lg text-xs font-bold hover:bg-green-700"
          >
            Assign Agent
          </button>
        );
      case "Assigned":
        return (
          <div className="flex gap-2 justify-end">
            <button
              onClick={() => {
                setDetailTask(task);
                setDetailReadOnly(false);
              }}
              className="px-3 py-2 bg-white border border-gray-200 text-gray-600 rounded-lg text-xs font-bold hover:bg-gray-50"
            >
              Details
            </button>
            <button
              onClick={() => setAssignTaskId(task.id)}
              className="px-3 py-2 bg-indigo-50 text-indigo-700 rounded-lg text-xs font-bold hover:bg-indigo-100"
            >
              Reassign
            </button>
          </div>
        );
      case "In Progress":
        return (
          <div className="flex gap-2 justify-end">
            <button
              onClick={() => {
                setDetailTask(task);
                setDetailReadOnly(false);
              }}
              className="px-3 py-2 bg-blue-50 text-blue-700 rounded-lg text-xs font-bold hover:bg-blue-100"
            >
              Monitor
            </button>
            <button
              onClick={() => setAssignTaskId(task.id)}
              className="px-3 py-2 bg-indigo-50 text-indigo-700 rounded-lg text-xs font-bold hover:bg-indigo-100"
            >
              Reassign
            </button>
          </div>
        );
      case "Awaiting Report":
        return (
          <div className="flex gap-2 justify-end">
            <button
              onClick={() => {
                setReviewTaskId(task.id);
                setReviewTaskService(task.service_type);
              }}
              className="px-3 py-2 bg-orange-500 text-white rounded-lg text-xs font-bold hover:bg-orange-600"
            >
              Review
            </button>
            <button
              onClick={() => setAssignTaskId(task.id)}
              className="px-3 py-2 bg-indigo-50 text-indigo-700 rounded-lg text-xs font-bold hover:bg-indigo-100"
            >
              Reassign
            </button>
          </div>
        );
      case "Completed":
      case "Closed":
        return (
          <button
            onClick={() => {
              setDetailTask(task);
              setDetailReadOnly(true);
            }}
            className="px-4 py-2 bg-white border border-gray-200 text-gray-600 rounded-lg text-xs font-bold hover:bg-gray-50"
          >
            View
          </button>
        );
      default:
        return (
          <button
            onClick={() => {
              setDetailTask(task);
              setDetailReadOnly(false);
            }}
            className="px-4 py-2 bg-white border border-gray-200 text-gray-600 rounded-lg text-xs font-bold hover:bg-gray-50"
          >
            Details
          </button>
        );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold" style={{ color: "#2E3192" }}>
          Task Management
        </h1>
      </div>

      {/* Status Tabs */}
      <div className="flex flex-wrap gap-2">
        {statusTabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
              activeTab === tab
                ? "bg-[#2E3192] text-white shadow-sm"
                : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"
            }`}
          >
            {tab}
            {tabCounts[tab] !== undefined && (
              <span className="ml-1.5 opacity-70">
                ({tabCounts[tab] || 0})
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Search & Sort */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <input
            type="text"
            placeholder="Search by client, service, location, or ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full sm:w-80 px-4 py-2 bg-gray-50 border border-gray-100 rounded-lg text-sm focus:outline-none focus:border-[#2E3192]"
          />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-4 py-2 bg-gray-50 border border-gray-100 rounded-lg text-sm focus:outline-none focus:border-[#2E3192]"
          >
            <option value="newest">Sort: Newest First</option>
            <option value="oldest">Sort: Oldest First</option>
            <option value="service">Sort: Service Type</option>
          </select>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-xs uppercase font-bold border-b border-gray-50">
                <th className="px-6 py-4">Task ID</th>
                <th className="px-6 py-4">Client</th>
                <th className="px-6 py-4">Service</th>
                <th className="px-6 py-4">Location</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Payment</th>
                <th className="px-6 py-4">Agent</th>
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-sm">
              {loading && (
                <tr>
                  <td
                    colSpan={9}
                    className="px-6 py-8 text-center text-gray-400"
                  >
                    Loading...
                  </td>
                </tr>
              )}
              {!loading && paged.length === 0 && (
                <tr>
                  <td
                    colSpan={9}
                    className="px-6 py-8 text-center text-gray-400"
                  >
                    No tasks found.
                  </td>
                </tr>
              )}
              {paged.map((task) => (
                <tr
                  key={task.id}
                  className={`hover:bg-gray-50 transition-colors border-l-4 ${rowBorderColor[task.status] || "border-l-gray-200"}`}
                >
                  <td className="px-6 py-4 font-mono text-xs font-bold">
                    {task.id.slice(0, 8).toUpperCase()}
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-bold text-gray-900">
                      {task.client?.full_name || "Unknown"}
                    </div>
                    <div className="text-xs text-gray-400">
                      {task.client?.email || ""}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-gray-700">
                    {task.service_type}
                  </td>
                  <td className="px-6 py-4 text-gray-600">{task.location}</td>
                  <td className="px-6 py-4">
                    <StatusBadge status={task.status} />
                  </td>
                  <td className="px-6 py-4">
                    {paymentStatuses[task.id] ? (
                      <StatusBadge status={paymentStatuses[task.id]} />
                    ) : (
                      <span className="text-xs text-gray-400">—</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-gray-600">
                    {task.agent?.full_name || "Unassigned"}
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

        <Pagination
          currentPage={page}
          totalItems={filtered.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
        />
      </div>

      {/* Quote Generation Modal */}
      {quoteTask && (
        <QuoteGenerationModal
          task={quoteTask}
          onClose={() => setQuoteTask(null)}
          onCreated={() => {
            setQuoteTask(null);
            loadData();
          }}
        />
      )}

      {/* Assign Agent Modal */}
      {assignTaskId && (
        <AssignAgentModal
          taskId={assignTaskId}
          onClose={() => setAssignTaskId(null)}
          onAssigned={() => {
            setAssignTaskId(null);
            loadData();
          }}
        />
      )}

      {/* Task Detail Admin Modal */}
      {detailTask && (
        <TaskDetailAdmin
          task={detailTask}
          onClose={() => {
            setDetailTask(null);
            navigate("/app/manage-tasks", { replace: true });
          }}
          onStatusChange={() => {
            setDetailTask(null);
            navigate("/app/manage-tasks", { replace: true });
            loadData();
          }}
          readOnly={detailReadOnly}
        />
      )}

      {/* Report Review Modal */}
      {reviewTaskId && (
        <ReportReviewModal
          taskId={reviewTaskId}
          taskService={reviewTaskService}
          onClose={() => setReviewTaskId(null)}
          onStatusChange={() => {
            setReviewTaskId(null);
            loadData();
          }}
        />
      )}

      {/* Status Update Modal */}
      {statusUpdateTask && (
        <StatusUpdateModal
          taskId={statusUpdateTask.id}
          currentStatus={statusUpdateTask.status}
          onClose={() => setStatusUpdateTask(null)}
          onUpdated={() => {
            setStatusUpdateTask(null);
            loadData();
          }}
        />
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <Toast message={toastMessage} onDismiss={() => setToastMessage("")} />
      )}
    </div>
  );
};

export default ManageTasks;
