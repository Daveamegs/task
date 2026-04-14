import React, { useState } from "react";
import { supabase, supabaseAdmin } from "../../lib/supabase";
import { TaskStatus } from "../../types";
import Toast from "./Toast";

interface StatusUpdateModalProps {
  taskId: string;
  currentStatus: string;
  onClose: () => void;
  onUpdated: () => void;
}

const statusFlow: Record<string, string[]> = {
  [TaskStatus.SUBMITTED]: [TaskStatus.PENDING_INVOICE],
  [TaskStatus.PENDING_INVOICE]: [TaskStatus.INVOICED],
  [TaskStatus.INVOICED]: [TaskStatus.PAYMENT_PENDING],
  [TaskStatus.PAYMENT_PENDING]: [TaskStatus.PAID],
  [TaskStatus.PAID]: [TaskStatus.ASSIGNED],
  [TaskStatus.ASSIGNED]: [TaskStatus.IN_PROGRESS],
  [TaskStatus.IN_PROGRESS]: [TaskStatus.AWAITING_REPORT],
  [TaskStatus.AWAITING_REPORT]: [TaskStatus.COMPLETED, TaskStatus.IN_PROGRESS],
  [TaskStatus.COMPLETED]: [TaskStatus.CLOSED],
};

const statusColors: Record<string, string> = {
  [TaskStatus.SUBMITTED]: "bg-gray-100 text-gray-700 hover:bg-gray-200",
  [TaskStatus.PENDING_INVOICE]: "bg-yellow-100 text-yellow-700 hover:bg-yellow-200",
  [TaskStatus.INVOICED]: "bg-blue-100 text-blue-700 hover:bg-blue-200",
  [TaskStatus.PAYMENT_PENDING]: "bg-orange-100 text-orange-700 hover:bg-orange-200",
  [TaskStatus.PAID]: "bg-emerald-100 text-emerald-700 hover:bg-emerald-200",
  [TaskStatus.ASSIGNED]: "bg-indigo-100 text-indigo-700 hover:bg-indigo-200",
  [TaskStatus.IN_PROGRESS]: "bg-purple-100 text-purple-700 hover:bg-purple-200",
  [TaskStatus.AWAITING_REPORT]: "bg-cyan-100 text-cyan-700 hover:bg-cyan-200",
  [TaskStatus.COMPLETED]: "bg-green-100 text-green-700 hover:bg-green-200",
  [TaskStatus.CLOSED]: "bg-gray-100 text-gray-500 hover:bg-gray-200",
};

const StatusUpdateModal: React.FC<StatusUpdateModalProps> = ({
  taskId,
  currentStatus,
  onClose,
  onUpdated,
}) => {
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [processing, setProcessing] = useState(false);
  const [toast, setToast] = useState<{ message: string; variant: "info" | "success" | "warning" | "error" } | null>(null);

  const nextStatuses = statusFlow[currentStatus] || [];

  const handleUpdate = async () => {
    if (!selectedStatus || processing) return;
    setProcessing(true);

    const { data: { user } } = await supabase.auth.getUser();

    // Optimistic lock: verify task status hasn't changed since modal opened
    const { data: currentTask } = await supabaseAdmin
      .from("tasks")
      .select("status")
      .eq("id", taskId)
      .single();

    if (currentTask?.status !== currentStatus) {
      setToast({ message: "Task status was changed by another user. Please close and try again.", variant: "warning" });
      setProcessing(false);
      return;
    }

    const { error } = await supabaseAdmin
      .from("tasks")
      .update({ status: selectedStatus })
      .eq("id", taskId);

    if (error) {
      setToast({ message: "Failed to update status: " + error.message, variant: "error" });
      setProcessing(false);
      return;
    }

    await supabaseAdmin.from("task_status_history").insert({
      task_id: taskId,
      status: selectedStatus,
      changed_by: user?.id,
      note: note.trim() || `Status updated to ${selectedStatus}`,
    });

    // Notify client about the status change
    const { data: task } = await supabaseAdmin
      .from("tasks")
      .select("client_id")
      .eq("id", taskId)
      .single();

    if (task) {
      await supabaseAdmin.from("client_notifications").insert({
        user_id: task.client_id,
        task_id: taskId,
        title: "Task Status Updated",
        message: `Your task status has been updated to "${selectedStatus}".`,
        type: "task_update",
        is_read: false,
      });
    }

    // Notify Manager about the status change
    await supabaseAdmin.from("notifications").insert({
      title: "Task Status Updated",
      description: `Task #${taskId.slice(0, 8)} status changed to "${selectedStatus}".`,
      type: "task_update",
      target_role: "Manager",
      is_read: false,
    });

    // Notify the assigned agent specifically
    if (["Assigned", "In Progress", "Awaiting Report", "Completed", "Closed"].includes(selectedStatus)) {
      const { data: assignment } = await supabaseAdmin
        .from("task_assignments")
        .select("agent_id")
        .eq("task_id", taskId)
        .single();

      if (assignment?.agent_id) {
        await supabaseAdmin.from("client_notifications").insert({
          user_id: assignment.agent_id,
          task_id: taskId,
          title: "Task Status Updated",
          message: `Task #${taskId.slice(0, 8).toUpperCase()} status changed to "${selectedStatus}".`,
          type: "task_update",
          is_read: false,
        });
      }
    }

    setProcessing(false);
    onUpdated();
  };

  return (
    <div className="fixed inset-0 bg-black/40 z-[100] flex items-center justify-center p-4 animate-overlay">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md animate-scale-in">
        <div className="p-6 border-b border-gray-50 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold" style={{ color: "#2E3192" }}>
              Update Status
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              #{taskId.slice(0, 8).toUpperCase()} - Currently: {currentStatus}
            </p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            &#10005;
          </button>
        </div>

        <div className="p-6 space-y-5">
          {nextStatuses.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-4">
              No further status transitions available.
            </p>
          ) : (
            <>
              <div>
                <label className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3 block">
                  Select New Status
                </label>
                <div className="flex flex-wrap gap-2">
                  {nextStatuses.map((s) => (
                    <button
                      key={s}
                      onClick={() => setSelectedStatus(s)}
                      className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
                        selectedStatus === s
                          ? "ring-2 ring-[#2E3192] ring-offset-1 " + (statusColors[s] || "bg-gray-100")
                          : statusColors[s] || "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 block">
                  Note (optional)
                </label>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Add a reason or note for this status change..."
                  rows={3}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm focus:outline-none focus:border-[#2E3192]"
                />
              </div>

              <div className="flex gap-3">
                <button
                  onClick={onClose}
                  className="flex-1 px-4 py-3 border border-gray-200 text-gray-600 rounded-xl font-bold text-sm"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpdate}
                  disabled={!selectedStatus || processing}
                  className="flex-1 px-4 py-3 bg-[#2E3192] text-white rounded-xl font-bold text-sm hover:opacity-90 disabled:opacity-40"
                >
                  {processing ? "Updating..." : "Confirm Update"}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
      {toast && (
        <Toast message={toast.message} variant={toast.variant} onDismiss={() => setToast(null)} />
      )}
    </div>
  );
};

export default StatusUpdateModal;
