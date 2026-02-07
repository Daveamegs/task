import React, { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import { TaskStatus, UserRole } from "../../types";

interface Task {
  id: string;
  service_type: string;
  location: string;
  status: TaskStatus;
}

interface Agent {
  id: string;
  full_name: string | null;
}

const ManagerDashboard: React.FC = () => {
  const [pendingTasks, setPendingTasks] = useState<Task[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);

      // 1. Load tasks that should be assigned
      const { data: tasksData, error: tasksError } = await supabase
        .from("tasks")
        .select("id, service_type, location, status")
        .in("status", [TaskStatus.PAID, TaskStatus.INVOICED])
        .order("created_at", { ascending: false });

      if (tasksError) {
        console.error(tasksError);
        alert("Failed to load tasks");
      } else {
        setPendingTasks(tasksData || []);
      }

      // 2. Load agents
      const { data: agentsData, error: agentsError } = await supabase
        .from("profiles")
        .select("id, full_name")
        .eq("role", UserRole.AGENT);

      if (agentsError) {
        console.error(agentsError);
        alert("Failed to load agents");
      } else {
        setAgents(agentsData || []);
      }

      setLoading(false);
    };

    loadData();
  }, []);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold brand-blue">Management Hub</h1>
          <p className="text-gray-500 text-sm">
            Overseeing {agents.length} agents and nationwide operations.
          </p>
        </div>
        <div className="flex space-x-3">
          <button className="px-5 py-2.5 bg-gray-100 text-gray-600 rounded-lg text-sm font-bold">
            Broadcast Update
          </button>
          <button className="px-5 py-2.5 bg-brand-blue text-white rounded-lg text-sm font-bold">
            + Onboard Agent
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Pending Assignments */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
          <h3 className="font-bold brand-blue mb-6">Pending Assignments</h3>

          {loading && <p className="text-sm text-gray-400">Loading tasks...</p>}

          {!loading && pendingTasks.length === 0 && (
            <p className="text-sm text-gray-400">No tasks awaiting assignment.</p>
          )}

          <div className="space-y-4">
            {pendingTasks.map((task) => (
              <div
                key={task.id}
                className="flex items-center justify-between p-4 bg-gray-50 rounded-xl"
              >
                <div>
                  <p className="text-sm font-bold brand-blue">
                    {task.service_type} ({task.id.slice(0, 8)})
                  </p>
                  <p className="text-xs text-gray-500">{task.location}</p>
                </div>
                <button className="text-xs font-bold text-white bg-[#4ade80] px-3 py-1.5 rounded-lg">
                  Assign Now
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Agent Performance */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
          <h3 className="font-bold brand-blue mb-6">Active Agent Performance</h3>

          {loading && <p className="text-sm text-gray-400">Loading agents...</p>}

          <div className="space-y-6">
            {agents.map((agent) => (
              <div key={agent.id} className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center font-bold text-brand-blue text-xs">
                    {agent.full_name?.[0] || "A"}
                  </div>
                  <div>
                    <p className="text-sm font-bold">
                      {agent.full_name || "Unnamed Agent"}
                    </p>
                    <p className="text-[10px] text-gray-400 uppercase font-bold">
                      Active agent
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs font-bold text-gray-700">⭐ —</p>
                  <p className="text-[9px] font-bold uppercase text-green-500">
                    Available
                  </p>
                </div>
              </div>
            ))}

            {!loading && agents.length === 0 && (
              <p className="text-sm text-gray-400">No agents found.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ManagerDashboard;
