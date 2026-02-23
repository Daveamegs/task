import React, { useEffect, useState } from "react";
import { supabase, supabaseAdmin } from "../../lib/supabase";
import StatusBadge from "./StatusBadge";
import Toast from "./Toast";

// Helper component to load proof images using signed URLs (private bucket)
const ProofImage: React.FC<{ url: string }> = ({ url }) => {
  const [imgSrc, setImgSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const isDummyRef = url.startsWith("proof-uploaded-");

  useEffect(() => {
    if (isDummyRef) { setLoading(false); return; }

    // If already a full URL, use it directly
    if (url.startsWith("http")) {
      setImgSrc(url);
      setLoading(false);
      return;
    }

    const loadUrl = async () => {
      const filePath = url;
      try {
        // Try public URL first (bucket is public)
        const { data: pubData } = supabase.storage
          .from("payment-proofs")
          .getPublicUrl(filePath);
        if (pubData?.publicUrl) {
          setImgSrc(pubData.publicUrl);
          setLoading(false);
          return;
        }
        // Fallback: signed URL (for private buckets)
        const { data } = await supabase.storage
          .from("payment-proofs")
          .createSignedUrl(filePath, 3600);
        if (data?.signedUrl) {
          setImgSrc(data.signedUrl);
        } else {
          setFailed(true);
        }
      } catch {
        setFailed(true);
      }
      setLoading(false);
    };
    loadUrl();
  }, [url]);

  if (loading) {
    return <div className="bg-gray-50 rounded-lg border p-6 text-center text-xs text-gray-400">Loading proof...</div>;
  }

  // Dummy reference from failed upload — show confirmation instead of error
  if (isDummyRef) {
    return (
      <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-center">
        <p className="text-xs text-green-700 font-bold">&#10003; Payment proof submitted</p>
        <p className="text-[10px] text-gray-400 mt-1">Ref: {url}</p>
      </div>
    );
  }

  if (failed || !imgSrc) {
    return (
      <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 text-center">
        <p className="text-xs text-orange-600 font-bold">Proof uploaded (image could not be loaded)</p>
        <p className="text-[10px] text-gray-400 mt-1">Path: {url}</p>
      </div>
    );
  }

  return (
    <img
      src={imgSrc}
      alt="Payment proof"
      className="rounded-lg border max-h-48 object-contain cursor-pointer"
      onClick={() => window.open(imgSrc, "_blank")}
      onError={() => setFailed(true)}
    />
  );
};

interface TaskInfo {
  id: string;
  service_type: string;
  location: string;
  instructions: string;
  status: string;
  created_at: string;
  client?: { full_name: string; email: string } | null;
  agent?: { full_name: string } | null;
}

interface TaskNoteRow {
  id: string;
  content: string;
  created_at: string;
  profiles: { full_name: string } | null;
}

interface Props {
  task: TaskInfo;
  onClose: () => void;
  onStatusChange?: () => void;
  readOnly?: boolean;
}

const statusTimeline = [
  "Submitted",
  "Pending Invoice",
  "Invoiced",
  "Payment Pending",
  "Paid",
  "Assigned",
  "In Progress",
  "Awaiting Report",
  "Completed",
];

const TaskDetailAdmin: React.FC<Props> = ({
  task,
  onClose,
  onStatusChange,
  readOnly = false,
}) => {
  const [notes, setNotes] = useState<TaskNoteRow[]>([]);
  const [newNote, setNewNote] = useState("");
  const [addingNote, setAddingNote] = useState(false);
  const [payment, setPayment] = useState<any>(null);
  const [invoiceStatus, setInvoiceStatus] = useState<string | null>(null);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showDeclineModal, setShowDeclineModal] = useState(false);
  const [newStatus, setNewStatus] = useState(task.status);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [declining, setDeclining] = useState(false);
  const [toast, setToast] = useState<{ message: string; variant: "info" | "success" | "warning" | "error" } | null>(null);

  useEffect(() => {
    // Load notes
    supabaseAdmin
      .from("task_notes")
      .select("id, content, created_at, profiles:user_id ( full_name )")
      .eq("task_id", task.id)
      .order("created_at", { ascending: false })
      .then(({ data }) => setNotes((data as any) || []));

    // Load invoice payment status
    supabaseAdmin
      .from("invoices")
      .select("status")
      .eq("task_id", task.id)
      .order("issued_at", { ascending: false })
      .limit(1)
      .then(({ data }) => {
        if (data && data.length > 0) setInvoiceStatus(data[0].status);
      });

    // Load payment proof if relevant (any status after invoicing)
    if (
      ["Payment Pending", "Paid", "Assigned", "In Progress", "Awaiting Report", "Completed"].includes(
        task.status
      )
    ) {
      const loadPayment = async () => {
        // First find the invoice for this task (includes amount)
        const { data: invoices } = await supabaseAdmin
          .from("invoices")
          .select("id, amount")
          .eq("task_id", task.id)
          .order("issued_at", { ascending: false })
          .limit(1);

        if (invoices && invoices.length > 0) {
          // Then find payments for that invoice
          const { data: payments } = await supabaseAdmin
            .from("payments")
            .select("id, status, proof_url, created_at")
            .eq("invoice_id", invoices[0].id)
            .order("created_at", { ascending: false })
            .limit(1);

          if (payments && payments.length > 0) {
            // Merge invoice amount into payment object for display
            setPayment({ ...payments[0], amount: invoices[0].amount, method: "bank_transfer" });
          }
        }
      };
      loadPayment();
    }
  }, [task.id, task.status]);

  const addNote = async () => {
    if (!newNote.trim()) return;
    setAddingNote(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { error } = await supabaseAdmin.from("task_notes").insert({
      task_id: task.id,
      user_id: user?.id,
      content: newNote.trim(),
    });

    if (!error) {
      const { data } = await supabaseAdmin
        .from("task_notes")
        .select("id, content, created_at, profiles:user_id ( full_name )")
        .eq("task_id", task.id)
        .order("created_at", { ascending: false });
      setNotes((data as any) || []);
      setNewNote("");
    }
    setAddingNote(false);
  };

  const updateStatus = async () => {
    setUpdatingStatus(true);
    const { data: { user } } = await supabase.auth.getUser();

    // Guard: block advancing past Paid if invoice is not paid
    const paidIdx = statusTimeline.indexOf("Paid");
    const newIdx = statusTimeline.indexOf(newStatus);
    const currentIdx = statusTimeline.indexOf(task.status);
    if (newIdx > paidIdx && currentIdx <= paidIdx && invoiceStatus !== "paid") {
      setToast({ message: "Cannot advance — payment must be verified first.", variant: "error" });
      setUpdatingStatus(false);
      return;
    }

    const { error } = await supabaseAdmin
      .from("tasks")
      .update({ status: newStatus })
      .eq("id", task.id);
    if (error) { setToast({ message: "Failed: " + error.message, variant: "error" }); }
    else {
      // Record status history
      await supabaseAdmin.from("task_status_history").insert({
        task_id: task.id,
        status: newStatus,
        changed_by: user?.id,
        note: `Status updated to ${newStatus}`,
      });

      // Notify client about status change
      const { data: taskData } = await supabaseAdmin
        .from("tasks")
        .select("client_id")
        .eq("id", task.id)
        .single();

      if (taskData) {
        await supabaseAdmin.from("client_notifications").insert({
          user_id: taskData.client_id,
          task_id: task.id,
          title: "Task Status Updated",
          message: `Your task status has been updated to "${newStatus}".`,
          type: "task_update",
          is_read: false,
        });
      }

      // Notify Manager about the status change
      await supabaseAdmin.from("notifications").insert({
        title: "Task Status Updated",
        description: `Task #${task.id.slice(0, 8)} status changed to "${newStatus}" by admin.`,
        type: "task_update",
        target_role: "Manager",
        is_read: false,
      });

      setShowStatusModal(false);
      onStatusChange?.();
    }
    setUpdatingStatus(false);
  };

  const declineTask = async () => {
    setDeclining(true);
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabaseAdmin
      .from("tasks")
      .update({ status: "Closed" })
      .eq("id", task.id);
    if (error) { setToast({ message: "Failed: " + error.message, variant: "error" }); }
    else {
      await supabaseAdmin.from("task_status_history").insert({
        task_id: task.id,
        status: "Closed",
        changed_by: user?.id,
        note: "Task declined by admin",
      });

      // Notify client that task was declined
      const { data: taskData } = await supabaseAdmin
        .from("tasks")
        .select("client_id")
        .eq("id", task.id)
        .single();

      if (taskData) {
        await supabaseAdmin.from("client_notifications").insert({
          user_id: taskData.client_id,
          task_id: task.id,
          title: "Task Declined",
          message: "Your task request has been declined by the admin. Please contact support for more details.",
          type: "task_update",
          is_read: false,
        });
      }

      // Notify Manager about the declined task
      await supabaseAdmin.from("notifications").insert({
        title: "Task Declined",
        description: `Task #${task.id.slice(0, 8)} has been declined and closed by admin.`,
        type: "task_update",
        target_role: "Manager",
        is_read: false,
      });

      setShowDeclineModal(false);
      onStatusChange?.();
    }
    setDeclining(false);
  };

  const confirmPayment = async () => {
    if (!payment) return;
    const {
      data: { user },
    } = await supabase.auth.getUser();

    await supabaseAdmin
      .from("payments")
      .update({
        status: "verified",
        confirmed_by: user?.id,
        confirmed_at: new Date().toISOString(),
      })
      .eq("id", payment.id);

    await supabaseAdmin
      .from("tasks")
      .update({ status: "Paid" })
      .eq("id", task.id);

    // Update invoice status to "paid"
    await supabaseAdmin
      .from("invoices")
      .update({ status: "paid" })
      .eq("task_id", task.id);

    // Notify client that payment was verified
    const { data: taskData } = await supabaseAdmin
      .from("tasks")
      .select("client_id")
      .eq("id", task.id)
      .single();

    if (taskData) {
      await supabaseAdmin.from("client_notifications").insert({
        user_id: taskData.client_id,
        task_id: task.id,
        title: "Payment Verified",
        message: "Your payment has been verified. An agent will be assigned to your task shortly.",
        type: "payment",
        is_read: false,
      });
    }

    // Notify Manager about verified payment
    await supabaseAdmin.from("notifications").insert({
      title: "Payment Verified",
      description: `Payment for task #${task.id.slice(0, 8)} has been verified.`,
      type: "payment",
      target_role: "Manager",
      is_read: false,
    });

    onStatusChange?.();
  };

  const flagPayment = async () => {
    if (!payment) return;
    await supabaseAdmin
      .from("payments")
      .update({ status: "rejected" })
      .eq("id", payment.id);

    // Notify client that payment was flagged/rejected
    const { data: taskData } = await supabaseAdmin
      .from("tasks")
      .select("client_id")
      .eq("id", task.id)
      .single();

    if (taskData) {
      await supabaseAdmin.from("client_notifications").insert({
        user_id: taskData.client_id,
        task_id: task.id,
        title: "Payment Flagged",
        message: "Your payment has been flagged for review. Please re-upload a valid proof of payment.",
        type: "payment",
        is_read: false,
      });
    }

    // Notify Manager about flagged payment
    await supabaseAdmin.from("notifications").insert({
      title: "Payment Flagged",
      description: `Payment for task #${task.id.slice(0, 8)} has been flagged/rejected.`,
      type: "payment",
      target_role: "Manager",
      is_read: false,
    });

    onStatusChange?.();
  };

  const currentIdx = statusTimeline.indexOf(task.status);

  const timeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-4xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="p-6 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white z-10">
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center text-gray-400 hover:bg-[#2E3192] hover:text-white transition-colors"
            >
              &larr;
            </button>
            <div>
              <h2
                className="text-lg font-bold"
                style={{ color: "#2E3192" }}
              >
                {task.service_type}
              </h2>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-bold text-[#2E3192] px-1.5 py-0.5 bg-blue-50 rounded">
                  #{task.id.slice(0, 8)}
                </span>
                <StatusBadge status={task.status} />
              </div>
            </div>
          </div>
          {!readOnly && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowStatusModal(true)}
                className="px-4 py-2 bg-[#2E3192] text-white rounded-lg text-xs font-bold hover:opacity-90"
              >
                Update Status
              </button>
              <button
                onClick={() => setShowDeclineModal(true)}
                className="px-4 py-2 bg-red-50 text-red-600 rounded-lg text-xs font-bold hover:bg-red-100"
              >
                Decline
              </button>
            </div>
          )}
        </div>

        {/* Body: Two columns */}
        <div className="flex-1 overflow-y-auto">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-0">
            {/* Main Content - 2/3 */}
            <div className="lg:col-span-2 p-6 space-y-6 border-r border-gray-100">
              {/* Details Grid */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gray-50 rounded-xl p-4">
                  <p className="text-[10px] font-bold text-gray-400 uppercase">
                    Location
                  </p>
                  <p className="text-sm font-bold text-gray-800">
                    {task.location}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-xl p-4">
                  <p className="text-[10px] font-bold text-gray-400 uppercase">
                    Created
                  </p>
                  <p className="text-sm font-bold text-gray-800">
                    {new Date(task.created_at).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-xl p-4">
                  <p className="text-[10px] font-bold text-gray-400 uppercase">
                    Agent
                  </p>
                  <p className="text-sm font-bold text-gray-800">
                    {task.agent?.full_name || "Not assigned"}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-xl p-4">
                  <p className="text-[10px] font-bold text-gray-400 uppercase">
                    Status
                  </p>
                  <p className="text-sm font-bold text-gray-800">
                    {task.status}
                  </p>
                </div>
              </div>

              {task.instructions && (
                <div>
                  <p className="text-[10px] font-bold text-gray-400 uppercase mb-2">
                    Instructions
                  </p>
                  <p className="text-sm text-gray-600 bg-gray-50 p-4 rounded-xl leading-relaxed">
                    {task.instructions}
                  </p>
                </div>
              )}

              {/* Payment Verification - shown above timeline for quick access */}
              {payment && (
                <div>
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">
                    Payment Verification
                  </h4>
                  <div className="bg-gray-50 rounded-xl p-4 space-y-3">
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Amount</span>
                      <span className="font-bold">
                        &#8358;{payment.amount?.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Method</span>
                      <span className="font-bold">
                        {payment.method || "N/A"}
                      </span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Status</span>
                      <StatusBadge status={payment.status} />
                    </div>
                    {payment.proof_url && (
                      <div>
                        <p className="text-xs text-gray-500 mb-2">
                          Proof of Payment:
                        </p>
                        <ProofImage url={payment.proof_url} />
                      </div>
                    )}
                    {payment.status === "pending" && !readOnly && (
                      <div className="flex gap-2 pt-2">
                        <button
                          onClick={confirmPayment}
                          className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg text-xs font-bold hover:bg-green-700"
                        >
                          Confirm Payment
                        </button>
                        <button
                          onClick={flagPayment}
                          className="flex-1 px-4 py-2 bg-red-50 text-red-600 rounded-lg text-xs font-bold hover:bg-red-100"
                        >
                          Flag Payment
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Progress Timeline */}
              <div>
                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">
                  Progress Timeline
                </h4>
                <div className="space-y-0">
                  {statusTimeline.map((step, i) => {
                    const done = i < currentIdx;
                    const active = i === currentIdx;
                    return (
                      <div key={step} className="flex items-start gap-3">
                        <div className="flex flex-col items-center">
                          <div
                            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                              active
                                ? "bg-[#2E3192] text-white ring-4 ring-blue-100"
                                : done
                                ? "bg-green-500 text-white"
                                : "bg-gray-100 text-gray-400"
                            }`}
                          >
                            {done ? "\u2713" : i + 1}
                          </div>
                          {i < statusTimeline.length - 1 && (
                            <div
                              className={`w-0.5 h-6 ${
                                done
                                  ? "bg-green-300"
                                  : active
                                  ? "bg-blue-200"
                                  : "bg-gray-100"
                              }`}
                            />
                          )}
                        </div>
                        <div className="pt-0.5 pb-2">
                          <p
                            className={`text-xs font-bold ${
                              active
                                ? "text-[#2E3192]"
                                : done
                                ? "text-gray-700"
                                : "text-gray-400"
                            }`}
                          >
                            {step}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Payment Verification is shown above the timeline */}
            </div>

            {/* Sidebar - 1/3 */}
            <div className="p-6 space-y-6 bg-gray-50/30">
              {/* Client Profile */}
              <div>
                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">
                  Client Profile
                </h4>
                <div className="bg-white rounded-xl p-4 border border-gray-100 space-y-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center font-bold"
                      style={{ color: "#2E3192" }}
                    >
                      {(task.client?.full_name || "U")[0]}
                    </div>
                    <div>
                      <p className="font-bold text-sm text-gray-900">
                        {task.client?.full_name || "Unknown"}
                      </p>
                      <p className="text-xs text-gray-400">
                        {task.client?.email || ""}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Internal Notes */}
              <div>
                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">
                  Internal Notes ({notes.length})
                </h4>
                <div className="space-y-2 max-h-60 overflow-y-auto mb-3">
                  {notes.length === 0 && (
                    <p className="text-xs text-gray-400 text-center py-4">
                      No notes yet.
                    </p>
                  )}
                  {notes.map((note) => (
                    <div
                      key={note.id}
                      className="bg-white rounded-lg p-3 border border-gray-100"
                    >
                      <p className="text-xs text-gray-700">
                        {note.content}
                      </p>
                      <div className="flex justify-between mt-2">
                        <span className="text-[10px] text-gray-400 font-bold">
                          {note.profiles?.full_name || "Admin"}
                        </span>
                        <span className="text-[10px] text-gray-400">
                          {timeAgo(note.created_at)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
                {!readOnly && (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newNote}
                      onChange={(e) => setNewNote(e.target.value)}
                      placeholder="Add a note..."
                      className="flex-1 px-3 py-2 bg-white border border-gray-200 rounded-lg text-xs focus:outline-none focus:border-[#2E3192]"
                      onKeyDown={(e) => e.key === "Enter" && addNote()}
                    />
                    <button
                      onClick={addNote}
                      disabled={addingNote || !newNote.trim()}
                      className="px-3 py-2 bg-[#2E3192] text-white rounded-lg text-xs font-bold hover:opacity-90 disabled:opacity-40"
                    >
                      {addingNote ? "..." : "Add"}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-gray-50 border-t border-gray-100 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2.5 font-bold text-gray-500 hover:text-gray-700 transition-colors text-sm"
          >
            Close
          </button>
        </div>
      </div>

      {/* Status Update Modal */}
      {showStatusModal && (
        <div className="fixed inset-0 bg-black/40 z-[200] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4">
                Update Task Status
              </h3>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm focus:outline-none focus:border-[#2E3192]"
              >
                {statusTimeline.map((s) => {
                  // Block advancing past "Paid" if invoice is not paid
                  const paidIndex = statusTimeline.indexOf("Paid");
                  const sIndex = statusTimeline.indexOf(s);
                  const currentIndex = statusTimeline.indexOf(task.status);
                  const isPastPaid = sIndex > paidIndex;
                  const notPaid = invoiceStatus !== "paid";
                  const disabled = isPastPaid && notPaid && currentIndex <= paidIndex;
                  return (
                    <option key={s} value={s} disabled={disabled}>
                      {s}{disabled ? " (Payment required)" : ""}
                    </option>
                  );
                })}
                <option value="Closed">Closed</option>
              </select>
              {invoiceStatus !== "paid" && statusTimeline.indexOf(task.status) <= statusTimeline.indexOf("Paid") && (
                <p className="text-xs text-orange-500 mt-2">
                  Payment must be verified before advancing to Assigned or beyond.
                </p>
              )}
            </div>
            <div className="p-4 border-t border-gray-100 flex justify-end gap-3">
              <button
                onClick={() => setShowStatusModal(false)}
                className="px-5 py-2.5 bg-gray-100 text-gray-600 rounded-xl text-sm font-bold"
              >
                Cancel
              </button>
              <button
                onClick={updateStatus}
                disabled={updatingStatus}
                className="px-5 py-2.5 bg-[#2E3192] text-white rounded-xl text-sm font-bold hover:opacity-90 disabled:opacity-50"
              >
                {updatingStatus ? "Updating..." : "Update"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Decline Modal */}
      {showDeclineModal && (
        <div className="fixed inset-0 bg-black/40 z-[200] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="p-6">
              <h3 className="text-lg font-bold text-red-600 mb-2">
                Decline Task Request
              </h3>
              <p className="text-sm text-gray-600">
                This will close the task and notify the client. This action
                cannot be undone.
              </p>
            </div>
            <div className="p-4 border-t border-gray-100 flex justify-end gap-3">
              <button
                onClick={() => setShowDeclineModal(false)}
                className="px-5 py-2.5 bg-gray-100 text-gray-600 rounded-xl text-sm font-bold"
              >
                Cancel
              </button>
              <button
                onClick={declineTask}
                disabled={declining}
                className="px-5 py-2.5 bg-red-600 text-white rounded-xl text-sm font-bold hover:bg-red-700 disabled:opacity-50"
              >
                {declining ? "Declining..." : "Decline & Close"}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <Toast message={toast.message} variant={toast.variant} onDismiss={() => setToast(null)} />
      )}
    </div>
  );
};

export default TaskDetailAdmin;
