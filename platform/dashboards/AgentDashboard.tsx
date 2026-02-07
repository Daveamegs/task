import React, { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import { TaskStatus } from "../../types";

interface AssignedTask {
  task_id: string;
  tasks: {
    id: string;
    service_type: string;
    location: string;
    status: TaskStatus;
    created_at: string;
    profiles: {
      full_name: string | null;
    } | null;
  };
}

const AgentDashboard: React.FC = () => {
  const [tasks, setTasks] = useState<AssignedTask[]>([]);
  const [loading, setLoading] = useState(true);

  const loadAssignments = async () => {
    setLoading(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from("task_assignments")
      .select(
        `
        task_id,
        tasks:task_id (
          id,
          service_type,
          location,
          status,
          created_at,
          profiles:client_id ( full_name )
        )
      `
      )
      .eq("agent_id", user.id)
      .order("assigned_at", { ascending: false });

    if (error) {
      console.error(error);
      alert("Failed to load assignments");
    } else {
      setTasks(data || []);
    }

    setLoading(false);
  };

  useEffect(() => {
    loadAssignments();
  }, []);

  const activeTasks = tasks.filter(
    (t) =>
      t.tasks?.status === TaskStatus.IN_PROGRESS ||
      t.tasks?.status === TaskStatus.ASSIGNED
  );

  const completedThisMonth = tasks.filter((t) => {
    if (!t.tasks) return false;
    if (t.tasks.status !== TaskStatus.COMPLETED) return false;
    const d = new Date(t.tasks.created_at);
    const now = new Date();
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });

  return (
    <div className="space-y-8">
      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-8 rounded-2xl shadow-sm border-l-4 border-orange-500">
          <h4 className="text-gray-400 text-xs font-bold uppercase mb-2">Active Jobs</h4>
          <p className="text-4xl font-black brand-blue">{activeTasks.length}</p>
        </div>

        <div className="bg-white p-8 rounded-2xl shadow-sm border-l-4 border-green-500">
          <h4 className="text-gray-400 text-xs font-bold uppercase mb-2">
            Completed this Month
          </h4>
          <p className="text-4xl font-black brand-blue">{completedThisMonth.length}</p>
        </div>

        <div className="bg-white p-8 rounded-2xl shadow-sm border-l-4 border-blue-500">
          <h4 className="text-gray-400 text-xs font-bold uppercase mb-2">Earnings (Pending)</h4>
          <p className="text-4xl font-black brand-blue">₦0</p>
        </div>
      </div>

      {/* Assigned Tasks */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-50 flex items-center justify-between">
          <h3 className="font-bold brand-blue">Assigned Operations</h3>
          <span className="text-xs text-gray-400">Response standard: 2 hours</span>
        </div>

        <div className="p-6 space-y-6">
          {loading && <p className="text-sm text-gray-400">Loading assignments...</p>}

          {!loading && tasks.length === 0 && (
            <p className="text-sm text-gray-400">No assignments yet.</p>
          )}

          {tasks.map((row) => {
            const task = row.tasks;
            if (!task) return null;

            return (
              <div
                key={task.id}
                className="p-6 border border-gray-100 rounded-2xl hover:border-brand-blue/30 transition-all flex flex-col md:flex-row md:items-center justify-between space-y-4 md:space-y-0"
              >
                <div className="flex items-start space-x-4">
                  <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center text-xl">
                    📍
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="text-sm font-black brand-blue">
                        {task.id.slice(0, 8)}
                      </span>
                      <span className="px-2 py-0.5 bg-orange-100 text-orange-600 text-[9px] font-bold rounded uppercase">
                        {task.status}
                      </span>
                    </div>
                    <h4 className="font-bold text-gray-800">{task.service_type}</h4>
                    <p className="text-xs text-gray-500">
                      {task.location} • {task.profiles?.full_name || "Client"}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col md:items-end">
                  <p className="text-[10px] text-gray-400 font-bold uppercase mb-2">
                    Created: {new Date(task.created_at).toLocaleDateString()}
                  </p>
                  <div className="flex space-x-2">
                    <button className="px-4 py-2 border border-gray-200 rounded-lg text-xs font-bold hover:bg-gray-50">
                      View Details
                    </button>
                    <button className="px-4 py-2 bg-brand-blue text-white rounded-lg text-xs font-bold hover:opacity-90">
                      Upload Evidence
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Guidance */}
      <div className="bg-gray-50 p-6 rounded-2xl border border-dashed border-gray-300">
        <h4 className="text-sm font-bold brand-blue mb-2">💡 Reporting Guidelines</h4>
        <p className="text-xs text-gray-500 leading-relaxed">
          Remember to upload high-resolution photos and obtain digital signatures where required.
          All reports must be submitted within 3 hours of task completion to ensure same-day client
          delivery.
        </p>
      </div>
    </div>
  );
};

export default AgentDashboard;
