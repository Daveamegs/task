import React, { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

interface Task {
  id: string;
  service_type: string;
  location: string;
  status: string;
  created_at: string;
  client: { full_name: string } | null;
  agent: { full_name: string } | null;
}

interface Agent {
  id: string;
  full_name: string;
}

const ManageTasks: React.FC = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);

    const { data: taskData } = await supabase
      .from("tasks")
      .select(`
        id,
        service_type,
        location,
        status,
        created_at,
        client:client_id ( full_name ),
        agent:assigned_agent_id ( full_name )
      `)
      .order("created_at", { ascending: false });

    const { data: agentData } = await supabase
      .from("profiles")
      .select("id, full_name")
      .eq("role", "AGENT");

    setTasks(taskData || []);
    setAgents(agentData || []);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const approveTask = async (taskId: string) => {
    await supabase.from("tasks").update({ status: "Approved" }).eq("id", taskId);
    loadData();
  };

  const assignAgent = async (taskId: string, agentId: string) => {
    await supabase
      .from("tasks")
      .update({
        assigned_agent_id: agentId,
        status: "Assigned",
      })
      .eq("id", taskId);

    loadData();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Manage Tasks</h1>

      {loading && <p>Loading...</p>}

      {!loading && (
        <div className="bg-white rounded-xl border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="p-4 text-left">Client</th>
                <th className="p-4">Service</th>
                <th className="p-4">Location</th>
                <th className="p-4">Status</th>
                <th className="p-4">Assigned</th>
                <th className="p-4">Action</th>
              </tr>
            </thead>

            <tbody>
              {tasks.map((task) => (
                <tr key={task.id} className="border-t">
                  <td className="p-4">{task.client?.full_name || "Unknown"}</td>
                  <td className="p-4">{task.service_type}</td>
                  <td className="p-4">{task.location}</td>
                  <td className="p-4 font-bold">{task.status}</td>
                  <td className="p-4">
                    {task.agent?.full_name || "Unassigned"}
                  </td>
                  <td className="p-4 space-x-2">
                    {task.status === "Submitted" && (
                      <button
                        onClick={() => approveTask(task.id)}
                        className="px-3 py-1 bg-green-600 text-white rounded"
                      >
                        Approve
                      </button>
                    )}

                    {task.status === "Approved" && (
                      <select
                        onChange={(e) =>
                          assignAgent(task.id, e.target.value)
                        }
                        defaultValue=""
                        className="border p-1"
                      >
                        <option value="" disabled>
                          Assign Agent
                        </option>
                        {agents.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.full_name}
                          </option>
                        ))}
                      </select>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default ManageTasks;
