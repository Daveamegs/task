import React, { useEffect, useState } from "react";
import { supabase, supabaseAdmin } from "../../lib/supabase";
import StatusBadge from "./StatusBadge";

/** Resolve a storage path to a downloadable public URL */
const resolveFileUrl = (path: string): string => {
  if (path.startsWith("http")) return path;
  const { data } = supabase.storage.from("payment-proofs").getPublicUrl(path);
  return data?.publicUrl || path;
};

interface ReportReviewModalProps {
  taskId: string;
  taskService: string;
  onClose: () => void;
  onStatusChange: () => void;
}

interface ReportData {
  id: string;
  content: string;
  file_urls: string[] | null;
  created_at: string;
}

const ReportReviewModal: React.FC<ReportReviewModalProps> = ({
  taskId,
  taskService,
  onClose,
  onStatusChange,
}) => {
  const [report, setReport] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [correctionNote, setCorrectionNote] = useState("");
  const [showCorrectionForm, setShowCorrectionForm] = useState(false);
  const [zoomImage, setZoomImage] = useState<string | null>(null);

  useEffect(() => {
    const fetchReport = async () => {
      setLoading(true);
      const { data } = await supabaseAdmin
        .from("reports")
        .select("*")
        .eq("task_id", taskId)
        .order("created_at", { ascending: false })
        .limit(1)
        .single();
      setReport(data);
      setLoading(false);
    };
    fetchReport();
  }, [taskId]);

  const updateTaskStatus = async (status: string, note?: string) => {
    setProcessing(true);
    const { data: { user } } = await supabase.auth.getUser();

    await supabaseAdmin.from("tasks").update({ status }).eq("id", taskId);

    await supabaseAdmin.from("task_status_history").insert({
      task_id: taskId,
      status,
      changed_by: user?.id,
      note: note || `Status changed to ${status}`,
    });

    // Get task details for notifications
    const { data: task } = await supabaseAdmin
      .from("tasks")
      .select("client_id")
      .eq("id", taskId)
      .single();

    // Send client notification for all report review actions
    if (task) {
      const clientMessages: Record<string, { title: string; message: string }> = {
        Completed: {
          title: "Task Completed",
          message: "Your task has been completed. The report is now available for download.",
        },
        Assigned: {
          title: "Report Rejected",
          message: "The agent's report was rejected and the task will be reassigned. We apologize for the delay.",
        },
        "In Progress": {
          title: "Correction Requested",
          message: "A correction has been requested on your task report. The agent will address this shortly.",
        },
      };

      const msg = clientMessages[status];
      if (msg) {
        await supabaseAdmin.from("client_notifications").insert({
          user_id: task.client_id,
          task_id: taskId,
          title: msg.title,
          message: msg.message,
          type: status === "Completed" ? "report" : "task_update",
          is_read: false,
        });
      }
    }

    // Notify the specific assigned agent about report review outcomes
    if (status === "Assigned" || status === "In Progress" || status === "Completed") {
      const { data: assignment } = await supabaseAdmin
        .from("task_assignments")
        .select("agent_id")
        .eq("task_id", taskId)
        .single();

      if (assignment?.agent_id) {
        const agentMessages: Record<string, { title: string; message: string }> = {
          Assigned: {
            title: "Report Rejected",
            message: `Your report for task #${taskId.slice(0, 8).toUpperCase()} was rejected. The task has been reassigned.`,
          },
          "In Progress": {
            title: "Correction Requested",
            message: `A correction was requested on your report for task #${taskId.slice(0, 8).toUpperCase()}: ${note || ""}`,
          },
          Completed: {
            title: "Task Completed",
            message: `Your report for task #${taskId.slice(0, 8).toUpperCase()} has been approved. The task is now complete. Great work!`,
          },
        };

        const agentMsg = agentMessages[status];
        if (agentMsg) {
          await supabaseAdmin.from("client_notifications").insert({
            user_id: assignment.agent_id,
            task_id: taskId,
            title: agentMsg.title,
            message: agentMsg.message,
            type: status === "Completed" ? "report" : "task_update",
            is_read: false,
          });
        }
      }
    }

    // Notify Manager when report is approved (task completed)
    if (status === "Completed") {
      await supabaseAdmin.from("notifications").insert({
        title: "Task Completed",
        description: `Task #${taskId.slice(0, 8)} report has been approved and the task is now complete.`,
        type: "task_update",
        target_role: "Manager",
        is_read: false,
      });
    }

    setProcessing(false);
    onStatusChange();
  };

  const handleApprove = () => updateTaskStatus("Completed", "Report approved by admin");
  const handleReject = () => updateTaskStatus("Assigned", "Report rejected - agent must redo task");

  const handleRequestCorrection = () => {
    if (!correctionNote.trim()) return;
    updateTaskStatus("In Progress", `Correction requested: ${correctionNote}`);
  };

  return (
    <div className="fixed inset-0 bg-black/40 z-[100] flex items-center justify-center p-4 animate-overlay">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto animate-scale-in">
        {/* Header */}
        <div className="p-6 border-b border-gray-50 flex items-center justify-between sticky top-0 bg-white rounded-t-3xl z-10">
          <div>
            <h2 className="text-lg font-bold" style={{ color: "#2E3192" }}>
              Review Report
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              {taskService} - #{taskId.slice(0, 8).toUpperCase()}
            </p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            &#10005;
          </button>
        </div>

        <div className="p-6 space-y-6">
          {loading ? (
            <div className="text-center py-8 text-gray-400">Loading report...</div>
          ) : !report ? (
            <div className="text-center py-8">
              <p className="text-gray-400">No report submitted yet.</p>
            </div>
          ) : (
            <>
              {/* Report Content */}
              <div>
                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">
                  Agent Report
                </h4>
                <div className="bg-gray-50 rounded-xl p-4 text-sm text-gray-700 whitespace-pre-wrap">
                  {report.content || "No written report provided."}
                </div>
                <p className="text-[10px] text-gray-400 mt-2">
                  Submitted {new Date(report.created_at).toLocaleString()}
                </p>
              </div>

              {/* Proof / Attachments */}
              {report.file_urls && report.file_urls.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">
                    Proof & Attachments ({report.file_urls.length})
                  </h4>
                  <div className="grid grid-cols-3 gap-3">
                    {report.file_urls.map((url, idx) => {
                      const resolved = resolveFileUrl(url);
                      return (
                        <button
                          key={idx}
                          onClick={() => setZoomImage(resolved)}
                          className="relative group rounded-xl overflow-hidden border border-gray-100 hover:border-[#2E3192] transition-colors"
                        >
                          <img
                            src={resolved}
                            alt={`Proof ${idx + 1}`}
                            className="w-full h-28 object-cover"
                          />
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
                            <span className="text-white opacity-0 group-hover:opacity-100 text-xs font-bold">
                              View
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Info Box */}
              <div className="bg-blue-50 rounded-xl p-4 flex gap-3">
                <span className="text-blue-500 flex-shrink-0">&#9432;</span>
                <div className="text-xs text-blue-700">
                  <p className="font-bold mb-1">Review Guidelines</p>
                  <p>
                    Approve if the report meets requirements. Request correction if
                    additional details are needed. Reject only if the task must be
                    completely redone.
                  </p>
                </div>
              </div>

              {/* Correction Form */}
              {showCorrectionForm && (
                <div className="space-y-3">
                  <textarea
                    value={correctionNote}
                    onChange={(e) => setCorrectionNote(e.target.value)}
                    placeholder="Describe what corrections are needed..."
                    rows={3}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#2E3192]"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={handleRequestCorrection}
                      disabled={processing || !correctionNote.trim()}
                      className="px-4 py-2 bg-orange-500 text-white rounded-lg text-xs font-bold hover:bg-orange-600 disabled:opacity-50"
                    >
                      {processing ? "Sending..." : "Send Correction Request"}
                    </button>
                    <button
                      onClick={() => setShowCorrectionForm(false)}
                      className="px-4 py-2 text-gray-500 text-xs font-bold"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              {!showCorrectionForm && (
                <div className="flex gap-3">
                  <button
                    onClick={handleApprove}
                    disabled={processing}
                    className="flex-1 px-4 py-3 bg-green-600 text-white rounded-xl font-bold text-sm hover:bg-green-700 disabled:opacity-50"
                  >
                    {processing ? "Processing..." : "Approve & Complete"}
                  </button>
                  <button
                    onClick={() => setShowCorrectionForm(true)}
                    disabled={processing}
                    className="flex-1 px-4 py-3 bg-orange-50 text-orange-600 rounded-xl font-bold text-sm hover:bg-orange-100 disabled:opacity-50"
                  >
                    Request Correction
                  </button>
                  <button
                    onClick={handleReject}
                    disabled={processing}
                    className="px-4 py-3 bg-red-50 text-red-600 rounded-xl font-bold text-sm hover:bg-red-100 disabled:opacity-50"
                  >
                    Reject
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Zoom Image Overlay */}
      {zoomImage && (
        <div
          className="fixed inset-0 bg-black/70 z-[200] flex items-center justify-center p-8 cursor-pointer"
          onClick={() => setZoomImage(null)}
        >
          <img
            src={zoomImage}
            alt="Zoomed proof"
            className="max-w-full max-h-full rounded-xl shadow-2xl"
          />
        </div>
      )}
    </div>
  );
};

export default ReportReviewModal;
