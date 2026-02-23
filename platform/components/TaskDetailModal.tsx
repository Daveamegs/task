import React, { useEffect, useState } from "react";
import { TaskStatus } from "../../types";
import { supabase, supabaseAdmin } from "../../lib/supabase";
import PaymentFlowModal from "./PaymentFlowModal";
import DeclineReasonModal from "./DeclineReasonModal";

/** Resolve a storage path to a downloadable public URL */
const resolveFileUrl = (path: string): string => {
  if (path.startsWith("http")) return path;
  const { data } = supabase.storage.from("payment-proofs").getPublicUrl(path);
  return data?.publicUrl || path;
};
import Toast from "./Toast";

interface Task {
  id: string;
  service_type: string;
  location: string;
  instructions: string;
  status: TaskStatus;
  created_at: string;
}

interface Invoice {
  id: string;
  amount: number;
  status: string;
  issued_at: string;
}

interface Report {
  id: string;
  content: string;
  file_urls: string[] | null;
  created_at: string;
}

interface TaskNote {
  id: string;
  content: string;
  created_at: string;
  profiles: { full_name: string } | null;
  user_id: string;
}

interface Props {
  task: Task;
  onClose: () => void;
  onContinueDraft: () => void;
}

const statusProgress: Record<string, number> = {
  [TaskStatus.DRAFT]: 5,
  [TaskStatus.SUBMITTED]: 10,
  [TaskStatus.PENDING_INVOICE]: 20,
  [TaskStatus.INVOICED]: 30,
  [TaskStatus.PAYMENT_PENDING]: 40,
  [TaskStatus.PAID]: 50,
  [TaskStatus.ASSIGNED]: 60,
  [TaskStatus.IN_PROGRESS]: 75,
  [TaskStatus.AWAITING_REPORT]: 90,
  [TaskStatus.COMPLETED]: 100,
  [TaskStatus.CLOSED]: 100,
};

const timelineSteps = [
  { status: TaskStatus.SUBMITTED, label: "Submitted", desc: "Your request has been received" },
  { status: TaskStatus.PENDING_INVOICE, label: "Under Review", desc: "Our team is preparing your quote" },
  { status: TaskStatus.INVOICED, label: "Invoiced", desc: "Invoice ready for review" },
  { status: TaskStatus.PAYMENT_PENDING, label: "Payment Pending", desc: "Awaiting your payment confirmation" },
  { status: TaskStatus.PAID, label: "Paid & Confirmed", desc: "Payment verified successfully" },
  { status: TaskStatus.ASSIGNED, label: "Agent Assigned", desc: "A field agent has been assigned" },
  { status: TaskStatus.IN_PROGRESS, label: "In Progress", desc: "Agent is working on your task" },
  { status: TaskStatus.AWAITING_REPORT, label: "Reporting", desc: "Agent is preparing the report" },
  { status: TaskStatus.COMPLETED, label: "Completed", desc: "Task completed successfully" },
];

const statusIndex: Record<string, number> = {};
timelineSteps.forEach((s, i) => {
  statusIndex[s.status] = i;
});

const TaskDetailModal: React.FC<Props> = ({ task, onClose, onContinueDraft }) => {
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [showPaymentFlow, setShowPaymentFlow] = useState(false);
  const [showDecline, setShowDecline] = useState(false);
  const [adminNote, setAdminNote] = useState("");
  const [toast, setToast] = useState<{ message: string; variant: "info" | "success" | "warning" | "error" } | null>(null);
  const [notes, setNotes] = useState<TaskNote[]>([]);
  const [newNote, setNewNote] = useState("");
  const [sendingNote, setSendingNote] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  const pct = statusProgress[task.status] || 0;
  const currentIdx = statusIndex[task.status] ?? -1;

  useEffect(() => {
    const fetchRelated = async () => {
      setLoading(true);

      // Fetch invoice for relevant statuses
      if ([TaskStatus.INVOICED, TaskStatus.PENDING_INVOICE, TaskStatus.PAYMENT_PENDING, TaskStatus.PAID, TaskStatus.ASSIGNED, TaskStatus.IN_PROGRESS, TaskStatus.AWAITING_REPORT, TaskStatus.COMPLETED, TaskStatus.CLOSED].includes(task.status as TaskStatus)) {
        const { data } = await supabaseAdmin
          .from("invoices")
          .select("id, amount, status, issued_at, admin_note")
          .eq("task_id", task.id)
          .order("issued_at", { ascending: false })
          .limit(1)
          .single();
        if (data) {
          setInvoice(data);
          if ((data as any).admin_note) setAdminNote((data as any).admin_note);
        }
      }

      // Fetch report for completed/closed
      if (task.status === TaskStatus.COMPLETED || task.status === TaskStatus.CLOSED) {
        const { data } = await supabaseAdmin
          .from("reports")
          .select("id, content, file_urls, created_at")
          .eq("task_id", task.id)
          .order("created_at", { ascending: false })
          .limit(1)
          .single();
        if (data) setReport(data);
      }

      // Fetch task notes (from managers, agents, and client replies)
      const { data: notesData } = await supabaseAdmin
        .from("task_notes")
        .select("id, content, created_at, user_id, profiles:user_id(full_name)")
        .eq("task_id", task.id)
        .order("created_at", { ascending: true });
      if (notesData) setNotes(notesData as any);

      // Get current user ID
      const { data: { user: authUser } } = await supabase.auth.getUser();
      if (authUser) setCurrentUserId(authUser.id);

      setLoading(false);
    };

    fetchRelated();
  }, [task.id, task.status]);

  const handleUploadProof = async () => {
    if (!uploadFile) return;
    setUploading(true);

    const fileExt = uploadFile.name.split(".").pop();
    const filePath = `${task.id}/${Date.now()}.${fileExt}`;

    let { error: storageError } = await supabaseAdmin.storage
      .from("payment-proofs")
      .upload(filePath, uploadFile);

    // If bucket doesn't exist, try creating it and retry
    if (storageError && storageError.message?.includes("not found")) {
      await supabaseAdmin.storage.createBucket("payment-proofs", { public: true });
      const retry = await supabaseAdmin.storage.from("payment-proofs").upload(filePath, uploadFile);
      storageError = retry.error;
    }

    if (storageError) {
      setToast({ message: "Upload failed: " + storageError.message, variant: "error" });
      setUploading(false);
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();

    // Store file path (not public URL) since bucket is private
    const { error: insertError } = await supabase.from("payments").insert({
      invoice_id: invoice?.id,
      client_id: user?.id,
      amount: invoice?.amount,
      method: "bank_transfer",
      proof_url: filePath,
      status: "pending",
    });

    if (insertError) {
      setToast({ message: "Failed to record payment: " + insertError.message, variant: "error" });
      setUploading(false);
      return;
    }

    setUploadSuccess(true);
    setUploading(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) setUploadFile(file);
  };

  // --- Render Sections ---

  const renderDraftSection = () => (
    <div className="text-center py-6">
      <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
        <span className="text-3xl text-gray-400">&#9998;</span>
      </div>
      <p className="text-sm font-bold text-gray-700 mb-1">Draft Task</p>
      <p className="text-xs text-gray-500 mb-6">This task hasn't been submitted yet. Continue editing to complete and submit it.</p>
      <button
        onClick={onContinueDraft}
        className="px-6 py-3 bg-[#2E3192] text-white rounded-xl font-bold hover:bg-[#1e2060] transition-all"
      >
        Continue Editing
      </button>
    </div>
  );

  const renderSubmittedSection = () => (
    <div className="text-center py-6">
      <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
        <span className="text-3xl text-[#2E3192]">&#9203;</span>
      </div>
      <p className="text-sm font-bold text-gray-700 mb-1">Under Review</p>
      <p className="text-xs text-gray-500">
        Your request is being reviewed by our team. You'll receive an invoice within 1-2 business hours.
      </p>
    </div>
  );

  const renderQuoteReviewSection = () => {
    const subtotal = invoice ? invoice.amount / 1.075 : 0;
    const vat = invoice ? invoice.amount - subtotal : 0;

    return (
      <div className="py-4 space-y-4">
        <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest">Quote Review</h4>
        {invoice ? (
          <>
            {/* Admin Note */}
            {adminNote && (
              <div className="bg-gray-50 border-l-4 border-[#2E3192] rounded-r-xl p-4">
                <p className="text-[10px] font-bold text-gray-400 uppercase mb-1">Note from Admin</p>
                <p className="text-sm text-gray-600 italic leading-relaxed">{adminNote}</p>
              </div>
            )}

            {/* Fee Breakdown Card */}
            <div className="bg-blue-50 border border-blue-100 rounded-2xl p-5 space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Service Fee</span>
                <span className="font-bold text-gray-800">
                  &#8358;{(subtotal * 0.85).toLocaleString("en-NG", { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Logistics &amp; Transport</span>
                <span className="font-bold text-gray-800">
                  &#8358;{(subtotal * 0.15).toLocaleString("en-NG", { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">VAT (7.5%)</span>
                <span className="font-bold text-gray-800">
                  &#8358;{vat.toLocaleString("en-NG", { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="border-t border-blue-200 pt-3 flex justify-between items-center">
                <span className="font-bold text-gray-700">Total Amount</span>
                <span className="text-2xl font-black text-[#2E3192]">
                  &#8358;{invoice.amount.toLocaleString("en-NG", { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            {/* Invoice Details */}
            <div className="bg-gray-50 rounded-xl p-4 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-gray-400">Invoice ID</span>
                <span className="font-mono font-bold text-gray-600">#{invoice.id.slice(0, 8)}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-gray-400">Issued</span>
                <span className="font-bold text-gray-600">
                  {new Date(invoice.issued_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            {invoice.status !== "paid" && (
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setShowDecline(true)}
                  className="flex-1 px-4 py-3 border-2 border-gray-200 text-gray-600 rounded-xl font-bold hover:bg-gray-50 transition-all text-sm"
                >
                  Decline / Discuss
                </button>
                <button
                  onClick={() => setShowPaymentFlow(true)}
                  className="flex-1 px-4 py-3 bg-[#2E3192] text-white rounded-xl font-bold hover:bg-[#1e2060] transition-all text-sm flex items-center justify-center gap-2"
                >
                  <span>&#10003;</span> Review &amp; Pay
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-6">
            <div className="w-12 h-12 bg-yellow-50 rounded-xl flex items-center justify-center mx-auto mb-3">
              <span className="text-xl">&#128270;</span>
            </div>
            <p className="text-sm text-gray-400">Invoice is being prepared...</p>
          </div>
        )}
      </div>
    );
  };

  const renderUploadProofSection = () => (
    <div className="py-4 space-y-4">
      <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest">Payment Pending</h4>

      {/* Amount Due Card */}
      {invoice && (
        <div className="bg-gradient-to-r from-[#2E3192] to-[#1a1d6b] rounded-2xl p-5 text-white relative overflow-hidden">
          <div className="absolute -right-4 -top-4 w-20 h-20 bg-white/10 rounded-full blur-xl" />
          <p className="text-xs text-white/60 font-bold uppercase mb-1">Amount Due</p>
          <p className="text-3xl font-black">
            &#8358;{invoice.amount.toLocaleString("en-NG", { minimumFractionDigits: 2 })}
          </p>
          <p className="text-xs text-white/50 mt-1">
            Due by {new Date(new Date(invoice.issued_at).getTime() + 3 * 24 * 60 * 60 * 1000).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
          </p>
        </div>
      )}

      <div className="bg-orange-50 border border-orange-100 rounded-xl p-4 text-center">
        <p className="text-sm font-bold text-orange-700 mb-1">Payment Proof Required</p>
        <p className="text-xs text-gray-500">Complete your payment and upload proof to proceed.</p>
      </div>

      <button
        onClick={() => setShowPaymentFlow(true)}
        className="w-full px-6 py-3 bg-[#2E3192] text-white rounded-xl font-bold hover:bg-[#1e2060] transition-all flex items-center justify-center gap-2"
      >
        <span>&#128274;</span> Make Payment
      </button>
    </div>
  );

  const renderTimelineSection = () => (
    <div className="py-4">
      <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-6">Progress Timeline</h4>
      <div className="space-y-0">
        {timelineSteps.map((step, i) => {
          const done = i < currentIdx;
          const active = i === currentIdx;
          const upcoming = i > currentIdx;

          return (
            <div key={step.status} className="flex items-start gap-4">
              {/* Connector + Dot */}
              <div className="flex flex-col items-center">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition-all ${
                    active
                      ? "bg-[#2E3192] text-white ring-4 ring-blue-100 animate-pulse"
                      : done
                      ? "bg-green-500 text-white"
                      : "bg-gray-100 text-gray-400"
                  }`}
                >
                  {done ? "\u2713" : i + 1}
                </div>
                {i < timelineSteps.length - 1 && (
                  <div className={`w-0.5 h-10 transition-colors ${
                    done ? "bg-green-300" : active ? "bg-blue-200" : "bg-gray-100"
                  }`} />
                )}
              </div>

              {/* Content */}
              <div className="pt-1 pb-4 flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className={`text-sm font-bold ${
                    active ? "text-[#2E3192]" : done ? "text-gray-700" : "text-gray-400"
                  }`}>
                    {step.label}
                  </p>
                  {done && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-green-50 text-green-600">Done</span>
                  )}
                  {active && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-[#2E3192] animate-pulse">Active</span>
                  )}
                </div>
                <p className={`text-xs mt-0.5 ${active ? "text-gray-600" : upcoming ? "text-gray-300" : "text-gray-400"}`}>
                  {step.desc}
                </p>

                {/* Inline action hints for specific active steps */}
                {active && step.status === TaskStatus.PAYMENT_PENDING && (
                  <div className="mt-2 px-3 py-2 bg-red-50 border border-red-100 rounded-lg text-xs text-red-600 font-bold">
                    &#9888; Action Required — Upload payment proof to proceed
                  </div>
                )}
                {active && step.status === TaskStatus.INVOICED && (
                  <div className="mt-2 px-3 py-2 bg-orange-50 border border-orange-100 rounded-lg text-xs text-orange-600 font-bold">
                    &#9888; Action Required — Review invoice and make payment
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  const renderReportSection = () => (
    <div className="py-4 space-y-4">
      <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest">Completion Report</h4>
      {report ? (
        <div className="space-y-4">
          {/* Success Banner */}
          <div className="bg-green-50 border border-green-100 rounded-2xl p-5 text-center">
            <div className="w-14 h-14 bg-green-100 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <span className="text-2xl">&#127942;</span>
            </div>
            <p className="text-sm font-bold text-green-700 mb-1">Task Completed Successfully!</p>
            <p className="text-xs text-gray-500">
              Completed on {new Date(report.created_at).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
            </p>
          </div>

          {/* Report Content */}
          <div className="bg-gray-50 rounded-2xl p-5">
            <p className="text-[10px] font-bold text-gray-400 uppercase mb-2">Agent Report</p>
            <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">{report.content}</p>
          </div>

          {/* Attachments with download buttons */}
          {report.file_urls && report.file_urls.length > 0 && (
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase mb-2">
                Attachments ({report.file_urls.length})
              </p>
              {/* Image previews */}
              <div className="grid grid-cols-2 gap-2 mb-2">
                {report.file_urls
                  .filter((f) => f.match(/\.(png|jpg|jpeg|gif|webp)/i))
                  .map((f, i) => (
                    <img
                      key={i}
                      src={resolveFileUrl(f)}
                      alt={`Attachment ${i + 1}`}
                      className="rounded-xl border max-h-40 w-full object-contain cursor-pointer hover:opacity-80"
                      onClick={() => window.open(resolveFileUrl(f), "_blank")}
                    />
                  ))}
              </div>
              <div className="space-y-2">
                {report.file_urls.map((url, i) => {
                  const resolved = resolveFileUrl(url);
                  const rawName = url.split("/").pop() || `Attachment ${i + 1}`;
                  const fileName = rawName.replace(/^\d+_/, "");
                  return (
                    <a
                      key={i}
                      href={resolved}
                      target="_blank"
                      rel="noopener noreferrer"
                      download={fileName}
                      className="flex items-center justify-between p-3 bg-white border border-gray-100 rounded-xl hover:border-[#2E3192] hover:shadow-sm transition-all group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-blue-50 rounded-lg flex items-center justify-center">
                          <span className="text-sm">&#128206;</span>
                        </div>
                        <div>
                          <p className="text-xs font-bold text-gray-700 group-hover:text-[#2E3192] transition-colors">{fileName}</p>
                          <p className="text-[10px] text-gray-400">Click to download</p>
                        </div>
                      </div>
                      <span className="text-xs font-bold text-[#2E3192] opacity-0 group-hover:opacity-100 transition-opacity">
                        &#8595; Download
                      </span>
                    </a>
                  );
                })}
              </div>
            </div>
          )}

          {/* Download All Files */}
          {report.file_urls && report.file_urls.length > 0 && (
            <button
              onClick={() => {
                report.file_urls!.forEach((f) => {
                  const a = document.createElement("a");
                  a.href = resolveFileUrl(f);
                  a.target = "_blank";
                  a.download = (f.split("/").pop() || "file").replace(/^\d+_/, "");
                  a.click();
                });
              }}
              className="w-full px-4 py-3 bg-green-600 text-white rounded-xl font-bold hover:bg-green-700 transition-all text-sm flex items-center justify-center gap-2"
            >
              <span>&#128196;</span> Download All Files ({report.file_urls.length})
            </button>
          )}
        </div>
      ) : (
        <div className="text-center py-8">
          <div className="w-14 h-14 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-3">
            <span className="text-2xl text-gray-300">&#128196;</span>
          </div>
          <p className="text-sm text-gray-400 font-bold">No report available yet</p>
          <p className="text-xs text-gray-300 mt-1">The agent's report will appear here once submitted.</p>
        </div>
      )}
    </div>
  );

  const handleSendNote = async () => {
    if (!newNote.trim() || !currentUserId) return;
    setSendingNote(true);

    const { error } = await supabase.from("task_notes").insert({
      task_id: task.id,
      user_id: currentUserId,
      content: newNote.trim(),
    });

    if (error) {
      setToast({ message: "Failed to send message: " + error.message, variant: "error" });
      setSendingNote(false);
      return;
    }

    // Notify admin/manager about client reply
    await supabaseAdmin.from("notifications").insert([
      {
        title: "Client Reply on Task",
        description: `Client replied on task #${task.id.slice(0, 8)}: "${newNote.trim().slice(0, 80)}"`,
        type: "task_update",
        target_role: "Admin",
        is_read: false,
      },
      {
        title: "Client Reply on Task",
        description: `Client replied on task #${task.id.slice(0, 8)}: "${newNote.trim().slice(0, 80)}"`,
        type: "task_update",
        target_role: "Manager",
        is_read: false,
      },
    ]);

    // Reload notes
    const { data: notesData } = await supabaseAdmin
      .from("task_notes")
      .select("id, content, created_at, user_id, profiles:user_id(full_name)")
      .eq("task_id", task.id)
      .order("created_at", { ascending: true });
    if (notesData) setNotes(notesData as any);

    setNewNote("");
    setSendingNote(false);
    setToast({ message: "Message sent successfully", variant: "success" });
  };

  const renderNotesSection = () => {
    if (notes.length === 0 && task.status === TaskStatus.DRAFT) return null;

    return (
      <div className="py-4 space-y-4">
        <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest">
          Notes & Communication
        </h4>

        {notes.length === 0 ? (
          <div className="bg-gray-50 rounded-xl p-4 text-center">
            <p className="text-xs text-gray-400">No messages yet. Notes from Admin or Agent will appear here.</p>
          </div>
        ) : (
          <div className="space-y-3 max-h-64 overflow-y-auto">
            {notes.map((note) => {
              const isOwnMessage = note.user_id === currentUserId;
              const authorName = (note.profiles as any)?.full_name || "Team Member";

              return (
                <div
                  key={note.id}
                  className={`flex ${isOwnMessage ? "justify-end" : "justify-start"}`}
                >
                  <div className={`max-w-[80%] rounded-2xl p-4 ${
                    isOwnMessage
                      ? "bg-[#2E3192] text-white rounded-br-md"
                      : "bg-gray-50 border border-gray-100 rounded-bl-md"
                  }`}>
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-[10px] font-bold ${
                        isOwnMessage ? "text-white/70" : "text-[#2E3192]"
                      }`}>
                        {isOwnMessage ? "You" : authorName}
                      </span>
                      <span className={`text-[10px] ${
                        isOwnMessage ? "text-white/50" : "text-gray-400"
                      }`}>
                        {new Date(note.created_at).toLocaleString("en-US", {
                          month: "short", day: "numeric", hour: "numeric", minute: "2-digit"
                        })}
                      </span>
                    </div>
                    <p className={`text-sm leading-relaxed whitespace-pre-wrap ${
                      isOwnMessage ? "text-white" : "text-gray-700"
                    }`}>
                      {note.content}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Reply box - shown for non-draft, non-closed tasks */}
        {task.status !== TaskStatus.DRAFT && task.status !== TaskStatus.CLOSED && (
          <div className="flex gap-2">
            <input
              type="text"
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSendNote(); } }}
              placeholder="Type a reply..."
              className="flex-1 px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#2E3192] transition-colors"
            />
            <button
              onClick={handleSendNote}
              disabled={sendingNote || !newNote.trim()}
              className="px-4 py-2.5 bg-[#2E3192] text-white rounded-xl text-sm font-bold hover:bg-[#1e2060] disabled:opacity-40 transition-all"
            >
              {sendingNote ? "..." : "Send"}
            </button>
          </div>
        )}
      </div>
    );
  };

  const renderStatusSection = () => {
    switch (task.status) {
      case TaskStatus.DRAFT:
        return renderDraftSection();
      case TaskStatus.SUBMITTED:
        return renderSubmittedSection();
      case TaskStatus.PENDING_INVOICE:
      case TaskStatus.INVOICED:
        return renderQuoteReviewSection();
      case TaskStatus.PAYMENT_PENDING:
        return renderUploadProofSection();
      case TaskStatus.COMPLETED:
      case TaskStatus.CLOSED:
        return renderReportSection();
      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-overlay">
      <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-scale-in">
        {/* Header */}
        <div className="p-8 border-b border-gray-100 flex justify-between items-start">
          <div>
            <h2 className="text-xl font-bold text-[#2E3192] mb-1">{task.service_type}</h2>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono font-bold text-[#2E3192] px-1.5 py-0.5 bg-blue-50 rounded">
                #{task.id.slice(0, 8)}
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-gray-100 text-gray-600">
                {task.status}
              </span>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-red-500 transition-colors text-lg">
            &#10005;
          </button>
        </div>

        {/* Body */}
        <div className="p-8 overflow-y-auto space-y-6">
          {/* Task Info */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-gray-50 rounded-xl p-4">
              <p className="text-[10px] font-bold text-gray-400 uppercase mb-1">Location</p>
              <p className="text-sm font-bold text-gray-800">{task.location}</p>
            </div>
            <div className="bg-gray-50 rounded-xl p-4">
              <p className="text-[10px] font-bold text-gray-400 uppercase mb-1">Created</p>
              <p className="text-sm font-bold text-gray-800">
                {new Date(task.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
              </p>
            </div>
          </div>

          {task.instructions && (
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase mb-2">Instructions</p>
              <p className="text-sm text-gray-600 leading-relaxed bg-gray-50 p-4 rounded-xl">{task.instructions}</p>
            </div>
          )}

          {/* Progress bar */}
          <div>
            <div className="flex justify-between text-[10px] font-bold mb-1.5">
              <span className="text-gray-500">Overall Progress</span>
              <span className="text-[#2E3192]">{pct}%</span>
            </div>
            <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
              <div
                className="bg-gradient-to-r from-[#2E3192] to-blue-500 h-full rounded-full transition-all duration-1000"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          {/* Always show timeline for non-draft, non-submitted tasks */}
          {task.status !== TaskStatus.DRAFT && task.status !== TaskStatus.SUBMITTED && renderTimelineSection()}

          {/* Status-specific section */}
          {loading ? (
            <div className="text-center py-8 text-sm text-gray-400">Loading details...</div>
          ) : (
            <>
              {renderStatusSection()}
              {renderNotesSection()}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 bg-gray-50 border-t border-gray-100 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-3 font-bold text-gray-500 hover:text-gray-700 transition-colors"
          >
            Close
          </button>
        </div>
      </div>

      {/* Payment Flow Modal */}
      {showPaymentFlow && invoice && (
        <PaymentFlowModal
          invoice={{ id: invoice.id, task_id: task.id, amount: invoice.amount }}
          onClose={() => setShowPaymentFlow(false)}
          onComplete={() => { setShowPaymentFlow(false); onClose(); }}
        />
      )}

      {/* Decline Reason Modal */}
      {showDecline && (
        <DeclineReasonModal
          task={task}
          onClose={() => setShowDecline(false)}
        />
      )}

      {toast && (
        <Toast message={toast.message} variant={toast.variant} onDismiss={() => setToast(null)} />
      )}
    </div>
  );
};

export default TaskDetailModal;
