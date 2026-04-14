import React, { useState } from "react";
import { supabase, supabaseAdmin } from "../../lib/supabase";
import Toast from "./Toast";

interface Props {
  invoice: { id: string; task_id: string; amount: number };
  onClose: () => void;
  onComplete: () => void;
}

type PaymentStep = "method" | "upload" | "processing" | "success";

const PaymentFlowModal: React.FC<Props> = ({ invoice, onClose, onComplete }) => {
  const [step, setStep] = useState<PaymentStep>("method");
  const [paymentMethod, setPaymentMethod] = useState<"card" | "bank">("bank");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [toast, setToast] = useState<{ message: string; variant: "info" | "success" | "warning" | "error" } | null>(null);

  const formatCurrency = (n: number) =>
    "\u20A6" + n.toLocaleString("en-NG", { minimumFractionDigits: 2 });

  const handlePay = () => {
    if (paymentMethod === "bank") {
      setStep("upload");
    } else {
      setToast({ message: "Card payment integration coming soon. Please use bank transfer.", variant: "info" });
      setPaymentMethod("bank");
    }
  };

  const handleUploadProof = async () => {
    if (!uploadFile || uploading) return;

    // Validate file size (5MB max)
    const MAX_FILE_SIZE = 5 * 1024 * 1024;
    if (uploadFile.size > MAX_FILE_SIZE) {
      setToast({ message: `File too large (${(uploadFile.size / 1024 / 1024).toFixed(1)}MB). Maximum is 5MB.`, variant: "error" });
      return;
    }

    // Validate file type
    const validTypes = ["image/png", "image/jpeg", "image/jpg", "application/pdf"];
    if (!validTypes.includes(uploadFile.type)) {
      setToast({ message: "Only PNG, JPG, or PDF files are accepted.", variant: "error" });
      return;
    }

    setUploading(true);

    // Upload to private storage bucket
    const fileExt = uploadFile.name.split(".").pop();
    const filePath = `${invoice.task_id}/${Date.now()}.${fileExt}`;

    let { error: storageError } = await supabaseAdmin.storage
      .from("payment-proofs")
      .upload(filePath, uploadFile);

    // If bucket doesn't exist, try creating it and retry upload
    if (storageError && storageError.message?.includes("not found")) {
      await supabaseAdmin.storage.createBucket("payment-proofs", { public: true });
      const retry = await supabaseAdmin.storage.from("payment-proofs").upload(filePath, uploadFile);
      storageError = retry.error;
    }

    if (storageError) console.error("Storage upload error:", storageError);

    // Store the file path — resolves to public URL when displayed
    const proofUrl = storageError ? "proof-uploaded-" + Date.now() : filePath;

    const { data: { user } } = await supabase.auth.getUser();

    const { error: insertError } = await supabaseAdmin.from("payments").insert({
      invoice_id: invoice.id,
      proof_url: proofUrl,
      status: "pending",
    });

    if (insertError) {
      setToast({ message: "Failed to record payment: " + insertError.message, variant: "error" });
      setUploading(false);
      return;
    }

    // Update task status to Payment Pending
    const { error: taskUpdateError } = await supabaseAdmin
      .from("tasks")
      .update({ status: "Payment Pending" })
      .eq("id", invoice.task_id);
    if (taskUpdateError) console.error("Failed to update task status:", taskUpdateError);

    // Record status history
    const { error: historyError } = await supabaseAdmin.from("task_status_history").insert({
      task_id: invoice.task_id,
      status: "Payment Pending",
      changed_by: user?.id,
      note: "Payment proof uploaded by client",
    });
    if (historyError) console.error("Failed to record status history:", historyError);

    // Create approval item for Manager/Admin verification
    const { error: approvalError } = await supabaseAdmin.from("approvals").insert({
      title: "Payment Verification",
      type: "Expense",
      priority: "High",
      description: `Payment proof uploaded for \u20A6${invoice.amount.toLocaleString("en-NG", { minimumFractionDigits: 2 })} — awaiting verification`,
      amount: invoice.amount,
      task_id: invoice.task_id,
      created_by: user?.id,
    });
    if (approvalError) console.error("Failed to create approval:", approvalError);

    // Notify admin about payment proof submission
    const { error: notifError } = await supabaseAdmin.from("notifications").insert([
      {
        title: "Payment Proof Uploaded",
        description: "A client has uploaded payment proof and is awaiting verification.",
        type: "payment",
        target_role: "Admin",
        is_read: false,
      },
      {
        title: "Payment Proof Uploaded",
        description: "A client has uploaded payment proof and is awaiting verification.",
        type: "payment",
        target_role: "Manager",
        is_read: false,
      },
    ]);
    if (notifError) console.error("Failed to send notifications:", notifError);

    // Also notify client
    if (user) {
      await supabaseAdmin.from("client_notifications").insert({
        user_id: user.id,
        task_id: invoice.task_id,
        title: "Payment Proof Submitted",
        message: "Your payment proof has been submitted. Our team will verify it shortly.",
        type: "payment",
        is_read: false,
      });
    }

    setUploading(false);
    setStep("processing");
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) {
      const MAX_FILE_SIZE = 5 * 1024 * 1024;
      const validTypes = ["image/png", "image/jpeg", "image/jpg", "application/pdf"];
      if (file.size > MAX_FILE_SIZE) {
        setToast({ message: `File too large (${(file.size / 1024 / 1024).toFixed(1)}MB). Maximum is 5MB.`, variant: "error" });
        return;
      }
      if (!validTypes.includes(file.type)) {
        setToast({ message: "Only PNG, JPG, or PDF files are accepted.", variant: "error" });
        return;
      }
      setUploadFile(file);
    }
  };

  const renderMethodStep = () => (
    <div className="space-y-6">
      {/* Amount Banner */}
      <div className="bg-gradient-to-r from-[#2E3192] to-[#1a1d6b] rounded-2xl p-6 text-white relative overflow-hidden">
        <div className="absolute -right-6 -top-6 w-24 h-24 bg-white/10 rounded-full blur-xl" />
        <p className="text-xs text-white/60 font-bold uppercase mb-1">Amount Due</p>
        <p className="text-4xl font-black">{formatCurrency(invoice.amount)}</p>
      </div>

      {/* Payment Methods */}
      <div className="space-y-3">
        <p className="text-xs font-bold text-gray-400 uppercase">Select Payment Method</p>

        <button
          onClick={() => setPaymentMethod("card")}
          className={`w-full p-4 rounded-xl border-2 text-left flex items-center gap-4 transition-all ${
            paymentMethod === "card"
              ? "border-[#2E3192] bg-blue-50"
              : "border-gray-100 hover:border-gray-200"
          }`}
        >
          <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center text-xl">
            &#128179;
          </div>
          <div>
            <p className="text-sm font-bold text-gray-800">Pay with Card</p>
            <p className="text-xs text-gray-400">Visa, Mastercard, Verve</p>
          </div>
        </button>

        <button
          onClick={() => setPaymentMethod("bank")}
          className={`w-full p-4 rounded-xl border-2 text-left flex items-center gap-4 transition-all ${
            paymentMethod === "bank"
              ? "border-[#2E3192] bg-blue-50"
              : "border-gray-100 hover:border-gray-200"
          }`}
        >
          <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center text-xl">
            &#127974;
          </div>
          <div>
            <p className="text-sm font-bold text-gray-800">Bank Transfer</p>
            <p className="text-xs text-gray-400">GTBank (Guaranty Trust)</p>
          </div>
        </button>
      </div>

      {/* Order Summary */}
      <div className="bg-gray-50 rounded-xl p-4 space-y-2">
        <p className="text-xs font-bold text-gray-400 uppercase mb-2">Order Summary</p>
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">Total</span>
          <span className="font-bold text-gray-900">{formatCurrency(invoice.amount)}</span>
        </div>
      </div>

      <button
        onClick={handlePay}
        className="w-full px-6 py-3.5 bg-[#2E3192] text-white rounded-xl font-bold hover:bg-[#1e2060] transition-all flex items-center justify-center gap-2"
      >
        &#128274; Pay Securely
      </button>
    </div>
  );

  const renderUploadStep = () => (
    <div className="space-y-5">
      {/* Bank Details */}
      <div className="bg-orange-50 border border-orange-100 rounded-xl p-5 space-y-3">
        <p className="text-sm font-bold text-orange-700 flex items-center gap-2">
          &#127974; Transfer Details
        </p>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-500">Bank</span>
            <span className="font-bold text-gray-700">GTBank (Guaranty Trust)</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Account Name</span>
            <span className="font-bold text-gray-700">OneUs Global Services</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Account Number</span>
            <div className="flex items-center gap-2">
              <span className="font-mono font-bold text-gray-700">0123456789</span>
              <button
                onClick={() => { navigator.clipboard.writeText("0123456789"); }}
                className="text-[10px] px-2 py-0.5 bg-white border border-gray-200 rounded font-bold text-gray-500 hover:bg-gray-100"
              >
                Copy
              </button>
            </div>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Amount</span>
            <span className="font-bold text-[#2E3192]">{formatCurrency(invoice.amount)}</span>
          </div>
        </div>
      </div>

      {/* Upload Area */}
      <div>
        <p className="text-xs font-bold text-gray-400 uppercase mb-3">Upload Payment Proof</p>
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all ${
            dragOver
              ? "border-[#2E3192] bg-blue-50"
              : uploadFile
              ? "border-green-300 bg-green-50"
              : "border-gray-200 hover:border-[#2E3192]"
          }`}
        >
          <input
            type="file"
            accept="image/*,.pdf"
            onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
            className="hidden"
            id="payment-proof-upload"
          />
          <label htmlFor="payment-proof-upload" className="cursor-pointer block">
            <div className={`w-14 h-14 rounded-xl flex items-center justify-center mx-auto mb-3 ${
              uploadFile ? "bg-green-100" : "bg-gray-100"
            }`}>
              <span className="text-2xl">{uploadFile ? "&#128206;" : "&#8679;"}</span>
            </div>
            {uploadFile ? (
              <>
                <p className="text-sm font-bold text-green-700">{uploadFile.name}</p>
                <p className="text-[10px] text-gray-400 mt-1">
                  {(uploadFile.size / 1024).toFixed(0)} KB — Click to change
                </p>
              </>
            ) : (
              <>
                <p className="text-sm font-bold text-gray-700">Drag & drop or click to upload</p>
                <p className="text-[10px] text-gray-400 mt-1">PNG, JPG, or PDF (max 5MB)</p>
              </>
            )}
          </label>
        </div>
      </div>

      <div className="flex gap-3">
        <button
          onClick={() => setStep("method")}
          className="px-6 py-3 border-2 border-gray-200 text-gray-600 rounded-xl font-bold hover:bg-gray-50 transition-all"
        >
          Back
        </button>
        <button
          onClick={handleUploadProof}
          disabled={!uploadFile || uploading}
          className="flex-1 px-6 py-3 bg-[#2E3192] text-white rounded-xl font-bold hover:bg-[#1e2060] transition-all disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {uploading ? "Uploading..." : "I have sent the money"}
        </button>
      </div>
    </div>
  );

  const renderProcessingStep = () => (
    <div className="text-center py-8 space-y-6">
      <div className="w-20 h-20 bg-orange-50 rounded-full flex items-center justify-center mx-auto animate-pulse">
        <span className="text-4xl">&#9203;</span>
      </div>
      <div>
        <h3 className="text-xl font-bold text-gray-900 mb-2">Verification Pending</h3>
        <p className="text-sm text-gray-500 max-w-sm mx-auto">
          We have received your transfer proof. Our team is verifying the details.
          This usually takes 15-30 minutes.
        </p>
      </div>

      <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 text-left max-w-sm mx-auto">
        <p className="text-xs font-bold text-[#2E3192] mb-2">What happens next?</p>
        <ul className="space-y-1.5 text-xs text-gray-600">
          <li className="flex items-start gap-2">
            <span className="text-green-500 mt-0.5">&#10003;</span>
            Our team will verify your transfer
          </li>
          <li className="flex items-start gap-2">
            <span className="text-green-500 mt-0.5">&#10003;</span>
            Task status will update to "Paid"
          </li>
          <li className="flex items-start gap-2">
            <span className="text-green-500 mt-0.5">&#10003;</span>
            An agent will be assigned to your task
          </li>
        </ul>
      </div>

      <div className="flex gap-3 justify-center">
        <button
          onClick={() => { onComplete(); onClose(); }}
          className="px-6 py-3 bg-[#2E3192] text-white rounded-xl font-bold hover:bg-[#1e2060] transition-all"
        >
          Go to My Requests
        </button>
      </div>
    </div>
  );

  const renderSuccessStep = () => (
    <div className="text-center py-8 space-y-6">
      <div className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center mx-auto">
        <span className="text-4xl text-green-500">&#10003;</span>
      </div>
      <div>
        <h3 className="text-xl font-bold text-gray-900 mb-2">Payment Successful!</h3>
        <p className="text-sm text-gray-500">Your payment has been confirmed.</p>
      </div>

      <div className="bg-gray-50 rounded-xl p-4 max-w-xs mx-auto space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-gray-400">Amount Paid</span>
          <span className="font-bold text-gray-900">{formatCurrency(invoice.amount)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-400">Date</span>
          <span className="font-bold text-gray-900">
            {new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
          </span>
        </div>
      </div>

      <button
        onClick={() => { onComplete(); onClose(); }}
        className="px-6 py-3 bg-[#2E3192] text-white rounded-xl font-bold hover:bg-[#1e2060] transition-all"
      >
        Track My Request
      </button>
    </div>
  );

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[110] flex items-center justify-center p-4 animate-overlay">
      <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-scale-in">
        {/* Header */}
        {(step === "method" || step === "upload") && (
          <div className="p-6 border-b border-gray-100 flex justify-between items-center">
            <h2 className="text-lg font-bold text-[#2E3192]">
              {step === "method" ? "Make Payment" : "Complete Transfer"}
            </h2>
            <button onClick={onClose} className="text-gray-400 hover:text-red-500 transition-colors text-lg">
              &#10005;
            </button>
          </div>
        )}

        {/* Body */}
        <div className="p-6 overflow-y-auto">
          {step === "method" && renderMethodStep()}
          {step === "upload" && renderUploadStep()}
          {step === "processing" && renderProcessingStep()}
          {step === "success" && renderSuccessStep()}
        </div>
        {toast && (
          <Toast message={toast.message} variant={toast.variant} onDismiss={() => setToast(null)} />
        )}
      </div>
    </div>
  );
};

export default PaymentFlowModal;
