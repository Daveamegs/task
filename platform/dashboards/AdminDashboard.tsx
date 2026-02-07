import React, { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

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

const AdminDashboard: React.FC = () => {
  const [pendingTasks, setPendingTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const loadTasks = async () => {
    setLoading(true);

    const { data, error } = await supabase
      .from("tasks")
      .select(
        `
        id,
        service_type,
        location,
        status,
        created_at,
        profiles:client_id ( full_name, email )
      `
      )
      .in("status", ["Submitted", "Pending Invoice"])
      .order("created_at", { ascending: false });

    if (error) {
      console.error(error);
      alert("Failed to load tasks");
    } else {
      setPendingTasks(data || []);
    }

    setLoading(false);
  };

  useEffect(() => {
    loadTasks();

    // Realtime updates
    const channel = supabase
      .channel("admin-tasks-realtime")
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

  const approveTask = async (taskId: string) => {
    if (!confirm("Approve this task and mark as Pending Invoice?")) return;

    setProcessingId(taskId);

    const { error } = await supabase
      .from("tasks")
      .update({ status: "Pending Invoice" })
      .eq("id", taskId);

    if (error) {
      alert("Failed to approve task: " + error.message);
    } else {
      await loadTasks();
    }

    setProcessingId(null);
  };

  return (
    <div className="space-y-8">
      {/* Top Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { label: "System Health", value: "99.9%", trend: "Operational" },
          {
            label: "Pending Verifications",
            value: pendingTasks.length.toString(),
            trend: "In Queue",
          },
          { label: "Weekly Revenue", value: "₦0.00", trend: "—" },
          { label: "Avg. Turnaround", value: "—", trend: "Within SLA" },
        ].map((card, i) => (
          <div
            key={i}
            className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm"
          >
            <h4 className="text-gray-400 text-[10px] font-black uppercase tracking-widest mb-2">
              {card.label}
            </h4>
            <p className="text-3xl font-black brand-blue mb-1">
              {card.value}
            </p>
            <p className="text-[10px] font-bold uppercase text-gray-500">
              {card.trend}
            </p>
          </div>
        ))}
      </div>

      {/* Task Review Queue */}
      <section className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-8 py-6 border-b border-gray-50 flex items-center justify-between bg-white">
          <h3 className="font-bold brand-blue flex items-center">
            📝 Task Review Queue
          </h3>
          <span className="bg-red-50 text-red-600 text-[10px] font-black px-2 py-1 rounded uppercase animate-pulse">
            Action Required
          </span>
        </div>

        <div className="p-8 space-y-4">
          {loading && (
            <p className="text-sm text-gray-400">Loading tasks...</p>
          )}

          {!loading && pendingTasks.length === 0 && (
            <p className="text-sm text-gray-400">
              No tasks awaiting review.
            </p>
          )}

          {pendingTasks.map((task) => (
            <div
              key={task.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between p-5 bg-gray-50/50 rounded-2xl border border-gray-100 gap-4"
            >
              <div>
                <div className="flex items-center space-x-2 mb-1">
                  <p className="text-sm font-bold text-gray-900">
                    {task.profiles?.full_name || "Unknown Client"}
                  </p>
                  <span className="text-[10px] text-gray-400">
                    • {new Date(task.created_at).toLocaleString()}
                  </span>
                </div>
                <p className="text-xs text-gray-500">
                  {task.service_type} in{" "}
                  <span className="font-bold text-gray-700">
                    {task.location}
                  </span>
                </p>
                <p className="text-[10px] text-gray-400 mt-1">
                  Status: {task.status}
                </p>
              </div>

              <div className="flex space-x-2">
                <button
                  disabled={processingId === task.id}
                  onClick={() => approveTask(task.id)}
                  className="px-4 py-2 bg-brand-blue text-white text-[11px] font-bold rounded-xl hover:opacity-90 disabled:opacity-50"
                >
                  {processingId === task.id ? "Processing..." : "Approve"}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Other panels left as-is */}
    </div>
  );
};

export default AdminDashboard;
