import React, { useState } from "react";
import { supabase, supabaseAdmin } from "../../lib/supabase";
import Toast from "./Toast";

interface TaskInfo {
  id: string;
  client_id: string;
  service_type: string;
  location: string;
  instructions: string;
  client?: { full_name: string; email: string } | null;
}

interface Props {
  task: TaskInfo;
  onClose: () => void;
  onCreated: () => void;
}

const QuoteGenerationModal: React.FC<Props> = ({ task, onClose, onCreated }) => {
  const [baseFee, setBaseFee] = useState("");
  const [logistics, setLogistics] = useState("");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; variant: "info" | "success" | "warning" | "error" } | null>(null);

  const rawTotal = (parseFloat(baseFee) || 0) + (parseFloat(logistics) || 0);
  const total = Math.round(rawTotal * 100) / 100; // Round to 2 decimal places

  const handleSubmit = async () => {
    if (saving) return; // Prevent double-click

    const baseFeeNum = parseFloat(baseFee) || 0;
    const logisticsNum = parseFloat(logistics) || 0;

    if (baseFeeNum < 0 || logisticsNum < 0) {
      setToast({ message: "Amounts cannot be negative", variant: "warning" });
      return;
    }

    if (total <= 0) {
      setToast({ message: "Total must be greater than zero", variant: "warning" });
      return;
    }

    setSaving(true);

    const { data: { user } } = await supabase.auth.getUser();

    const { error: invError } = await supabaseAdmin.from("invoices").insert({
      task_id: task.id,
      amount: parseFloat(total.toFixed(2)),
      status: "unpaid",
      issued_by: user?.id,
    });

    if (invError) {
      setToast({ message: "Failed to create invoice: " + invError.message, variant: "error" });
      setSaving(false);
      return;
    }

    const { error: taskError } = await supabaseAdmin
      .from("tasks")
      .update({ status: "Invoiced" })
      .eq("id", task.id);

    if (taskError) {
      setToast({ message: "Invoice created but failed to update task: " + taskError.message, variant: "warning" });
    }

    // Record status history
    const { error: historyError } = await supabaseAdmin.from("task_status_history").insert({
      task_id: task.id,
      status: "Invoiced",
      changed_by: user?.id,
      note: `Quote generated: ₦${total.toLocaleString("en-NG", { minimumFractionDigits: 2 })}`,
    });
    if (historyError) console.error("Failed to record status history:", historyError);

    // Create approval item for Manager review
    const { error: approvalError } = await supabaseAdmin.from("approvals").insert({
      title: `Quote: ${task.service_type}`,
      type: "Quote",
      priority: "High",
      description: `Invoice of \u20A6${total.toLocaleString("en-NG", { minimumFractionDigits: 2 })} generated for ${task.client?.full_name || "client"} — ${task.service_type} in ${task.location}`,
      amount: total,
      task_id: task.id,
      created_by: user?.id,
    });
    if (approvalError) console.error("Failed to create approval:", approvalError);

    // Send client notification about invoice
    if (task.client_id) {
      await supabaseAdmin.from("client_notifications").insert({
        user_id: task.client_id,
        task_id: task.id,
        title: "Invoice Ready",
        message: `An invoice for \u20A6${total.toLocaleString("en-NG", { minimumFractionDigits: 2 })} has been generated for your ${task.service_type} request. Please review and make payment.`,
        type: "invoice",
        is_read: false,
      });
    }

    setSaving(false);
    onCreated();
  };

  return (
    <div className="fixed inset-0 bg-black/40 z-[100] flex items-center justify-center p-4 animate-overlay">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto animate-scale-in">
        {/* Header */}
        <div className="p-6 border-b border-gray-50 flex items-center justify-between sticky top-0 bg-white rounded-t-3xl z-10">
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
                Generate Quote
              </h2>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                Task #{task.id.slice(0, 8).toUpperCase()}
              </p>
            </div>
          </div>
        </div>

        <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left: Request Details */}
          <div className="space-y-5">
            <h3 className="font-bold text-gray-900 border-l-4 border-[#22c55e] pl-3">
              Request Details
            </h3>

            <div className="bg-gray-50 rounded-xl p-4 space-y-3">
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase">
                  Service Type
                </p>
                <p className="text-sm font-bold text-gray-900">
                  {task.service_type}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase">
                  Location
                </p>
                <p className="text-sm font-bold text-gray-900">
                  {task.location}
                </p>
              </div>
              {task.client && (
                <div>
                  <p className="text-[10px] font-bold text-gray-400 uppercase">
                    Client
                  </p>
                  <p className="text-sm font-bold text-gray-900">
                    {task.client.full_name}
                  </p>
                  <p className="text-xs text-gray-500">
                    {task.client.email}
                  </p>
                </div>
              )}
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
          </div>

          {/* Right: Fee Inputs */}
          <div className="space-y-5">
            <h3 className="font-bold text-gray-900 border-l-4 border-[#2E3192] pl-3">
              Fee Breakdown
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-2">
                  Base Service Fee
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold">
                    &#8358;
                  </span>
                  <input
                    type="number"
                    value={baseFee}
                    onChange={(e) => setBaseFee(e.target.value)}
                    placeholder="0.00"
                    min="0"
                    className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm focus:outline-none focus:border-[#2E3192]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-2">
                  Logistics & Transport
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold">
                    &#8358;
                  </span>
                  <input
                    type="number"
                    value={logistics}
                    onChange={(e) => setLogistics(e.target.value)}
                    placeholder="0.00"
                    min="0"
                    className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm focus:outline-none focus:border-[#2E3192]"
                  />
                </div>
              </div>

              {/* Total */}
              <div className="bg-gradient-to-r from-[#2E3192] to-[#1a1d6b] rounded-2xl p-5 text-white">
                <p className="text-xs text-white/60 font-bold uppercase mb-1">
                  Total Quote
                </p>
                <p className="text-3xl font-black">
                  &#8358;{total.toLocaleString("en-NG", { minimumFractionDigits: 2 })}
                </p>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={onClose}
                className="flex-1 px-4 py-3 border border-gray-200 text-gray-600 rounded-xl font-bold text-sm hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                disabled={total <= 0 || saving}
                className="flex-1 px-4 py-3 bg-[#2E3192] text-white rounded-xl font-bold text-sm hover:opacity-90 disabled:opacity-40"
              >
                {saving ? "Creating..." : "Create Invoice & Send"}
              </button>
            </div>
          </div>
        </div>
      </div>
      {toast && (
        <Toast message={toast.message} variant={toast.variant} onDismiss={() => setToast(null)} />
      )}
    </div>
  );
};

export default QuoteGenerationModal;
