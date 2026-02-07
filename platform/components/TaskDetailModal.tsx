import React, { useEffect, useState } from "react";
import { TaskStatus } from "../../types";
import { supabase } from "../../lib/supabase";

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
  { status: TaskStatus.SUBMITTED, label: "Submitted" },
  { status: TaskStatus.PENDING_INVOICE, label: "Reviewed" },
  { status: TaskStatus.INVOICED, label: "Invoiced" },
  { status: TaskStatus.PAID, label: "Paid" },
  { status: TaskStatus.ASSIGNED, label: "Assigned" },
  { status: TaskStatus.IN_PROGRESS, label: "In Progress" },
  { status: TaskStatus.AWAITING_REPORT, label: "Reporting" },
  { status: TaskStatus.COMPLETED, label: "Completed" },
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

  const pct = statusProgress[task.status] || 0;
  const currentIdx = statusIndex[task.status] ?? -1;

  useEffect(() => {
    const fetchRelated = async () => {
      setLoading(true);

      if (
        task.status === TaskStatus.INVOICED ||
        task.status === TaskStatus.PENDING_INVOICE ||
        task.status === TaskStatus.PAYMENT_PENDING
      ) {
        const { data } = await supabase
          .from("invoices")
          .select("id, amount, status, issued_at")
          .eq("task_id", task.id)
          .order("issued_at", { ascending: false })
          .limit(1)
          .single();
        if (data) setInvoice(data);
      }

      if (task.status === TaskStatus.COMPLETED || task.status === TaskStatus.CLOSED) {
        const { data } = await supabase
          .from("reports")
          .select("id, content, file_urls, created_at")
          .eq("task_id", task.id)
          .order("created_at", { ascending: false })
          .limit(1)
          .single();
        if (data) setReport(data);
      }

      setLoading(false);
    };

    fetchRelated();
  }, [task.id, task.status]);

  const handleUploadProof = async () => {
    if (!uploadFile) return;
    setUploading(true);

    const fileExt = uploadFile.name.split(".").pop();
    const filePath = `${task.id}/${Date.now()}.${fileExt}`;

    const { error: storageError } = await supabase.storage
      .from("payment-proofs")
      .upload(filePath, uploadFile);

    if (storageError) {
      alert("Upload failed: " + storageError.message);
      setUploading(false);
      return;
    }

    const { data: urlData } = supabase.storage
      .from("payment-proofs")
      .getPublicUrl(filePath);

    const { error: insertError } = await supabase.from("payments").insert({
      invoice_id: invoice?.id,
      proof_url: urlData.publicUrl,
      status: "pending",
    });

    if (insertError) {
      alert("Failed to record payment: " + insertError.message);
      setUploading(false);
      return;
    }

    setUploadSuccess(true);
    setUploading(false);
  };

  // --- Render Sections ---

  const renderDraftSection = () => (
    <div className="text-center py-6">
      <div className="w-14 h-14 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
        <span className="text-2xl text-gray-400">&#9998;</span>
      </div>
      <p className="text-sm text-gray-500 mb-6">This task is still a draft and hasn't been submitted yet.</p>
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
      <div className="w-14 h-14 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
        <span className="text-2xl text-[#2E3192]">&#9203;</span>
      </div>
      <p className="text-sm font-bold text-gray-700 mb-1">Under Review</p>
      <p className="text-xs text-gray-500">
        Your request is being reviewed by our team. You'll receive an invoice within 1-2 business hours.
      </p>
    </div>
  );

  const renderInvoiceSection = () => (
    <div className="py-4">
      <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">Invoice Details</h4>
      {invoice ? (
        <div className="bg-gray-50 rounded-2xl p-5 space-y-3">
          <div className="flex justify-between text-sm">
            <span className="text-gray-500">Invoice ID</span>
            <span className="font-mono font-bold text-gray-700">#{invoice.id.slice(0, 8)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-500">Amount</span>
            <span className="font-bold text-gray-900 text-lg">
              &#8358;{invoice.amount.toLocaleString("en-NG", { minimumFractionDigits: 2 })}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-500">Issued</span>
            <span className="font-bold text-gray-700">
              {new Date(invoice.issued_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-500">Status</span>
            <span className={`px-2 py-0.5 rounded text-xs font-bold ${invoice.status === "paid" ? "bg-green-100 text-green-700" : "bg-orange-100 text-orange-700"}`}>
              {invoice.status === "paid" ? "Paid" : "Unpaid"}
            </span>
          </div>
          {invoice.status !== "paid" && (
            <div className="pt-3 border-t border-gray-200">
              <p className="text-[11px] text-gray-500 mb-3">
                Please make payment to proceed. Once paid, upload your proof of payment.
              </p>
            </div>
          )}
        </div>
      ) : (
        <p className="text-sm text-gray-400 text-center py-4">Invoice is being prepared...</p>
      )}
    </div>
  );

  const renderUploadProofSection = () => (
    <div className="py-4">
      <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">Upload Payment Proof</h4>
      {uploadSuccess ? (
        <div className="text-center py-6">
          <div className="w-14 h-14 bg-green-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <span className="text-2xl text-green-500">&#10003;</span>
          </div>
          <p className="text-sm font-bold text-green-700 mb-1">Proof Uploaded</p>
          <p className="text-xs text-gray-500">Your payment proof has been submitted for verification.</p>
        </div>
      ) : (
        <>
          {invoice && (
            <div className="bg-purple-50 rounded-xl p-4 mb-4 flex justify-between items-center">
              <span className="text-xs text-purple-600 font-bold">Amount Due</span>
              <span className="font-bold text-purple-900">
                &#8358;{invoice.amount.toLocaleString("en-NG", { minimumFractionDigits: 2 })}
              </span>
            </div>
          )}
          <div className="border-2 border-dashed border-gray-200 rounded-2xl p-6 text-center hover:border-[#2E3192] transition-colors">
            <input
              type="file"
              accept="image/*,.pdf"
              onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
              className="hidden"
              id="proof-upload"
            />
            <label htmlFor="proof-upload" className="cursor-pointer">
              <div className="w-12 h-12 bg-gray-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                <span className="text-xl text-gray-400">&#8679;</span>
              </div>
              <p className="text-sm font-bold text-gray-700">
                {uploadFile ? uploadFile.name : "Click to upload proof"}
              </p>
              <p className="text-[10px] text-gray-400 mt-1">PNG, JPG, or PDF (max 5MB)</p>
            </label>
          </div>
          <button
            onClick={handleUploadProof}
            disabled={!uploadFile || uploading}
            className="w-full mt-4 px-6 py-3 bg-[#2E3192] text-white rounded-xl font-bold hover:bg-[#1e2060] transition-all disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {uploading ? "Uploading..." : "Submit Proof of Payment"}
          </button>
        </>
      )}
    </div>
  );

  const renderTimelineSection = () => (
    <div className="py-4">
      <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-6">Progress Timeline</h4>
      <div className="space-y-0">
        {timelineSteps.map((step, i) => {
          const done = i <= currentIdx;
          const active = i === currentIdx;
          return (
            <div key={step.status} className="flex items-start gap-3">
              <div className="flex flex-col items-center">
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition-all ${
                    active
                      ? "bg-[#2E3192] text-white ring-4 ring-blue-100"
                      : done
                      ? "bg-green-500 text-white"
                      : "bg-gray-100 text-gray-400"
                  }`}
                >
                  {done && !active ? "\u2713" : i + 1}
                </div>
                {i < timelineSteps.length - 1 && (
                  <div className={`w-0.5 h-8 ${done ? "bg-green-300" : "bg-gray-100"}`} />
                )}
              </div>
              <div className="pt-1">
                <p className={`text-sm font-bold ${active ? "text-[#2E3192]" : done ? "text-gray-700" : "text-gray-400"}`}>
                  {step.label}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  const renderReportSection = () => (
    <div className="py-4">
      <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">Completion Report</h4>
      {report ? (
        <div className="space-y-4">
          <div className="bg-green-50 rounded-2xl p-5">
            <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">{report.content}</p>
          </div>
          {report.file_urls && report.file_urls.length > 0 && (
            <div>
              <p className="text-xs font-bold text-gray-400 uppercase mb-2">Attachments</p>
              <div className="space-y-2">
                {report.file_urls.map((url, i) => (
                  <a
                    key={i}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors text-sm font-bold text-[#2E3192]"
                  >
                    <span>&#128206;</span>
                    Attachment {i + 1}
                  </a>
                ))}
              </div>
            </div>
          )}
          <p className="text-[10px] text-gray-400">
            Report submitted on {new Date(report.created_at).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
          </p>
        </div>
      ) : (
        <div className="text-center py-6">
          <p className="text-sm text-gray-400">No report available yet.</p>
        </div>
      )}
    </div>
  );

  const renderStatusSection = () => {
    switch (task.status) {
      case TaskStatus.DRAFT:
        return renderDraftSection();
      case TaskStatus.SUBMITTED:
        return renderSubmittedSection();
      case TaskStatus.PENDING_INVOICE:
      case TaskStatus.INVOICED:
        return renderInvoiceSection();
      case TaskStatus.PAYMENT_PENDING:
        return renderUploadProofSection();
      case TaskStatus.COMPLETED:
      case TaskStatus.CLOSED:
        return renderReportSection();
      default:
        return renderTimelineSection();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-8 border-b border-gray-100 flex justify-between items-start">
          <div>
            <h2 className="text-xl font-bold brand-blue mb-1">{task.service_type}</h2>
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
            <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
              <div
                className="bg-[#2E3192] h-full rounded-full transition-all duration-1000"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          {/* Status-specific section */}
          {loading ? (
            <div className="text-center py-8 text-sm text-gray-400">Loading details...</div>
          ) : (
            renderStatusSection()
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
    </div>
  );
};

export default TaskDetailModal;
