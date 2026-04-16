import React, { useState } from "react";
import { supabase, supabaseAdmin } from "../../lib/supabase";
import Toast from "./Toast";

interface Props {
  invoice: { id: string; task_id: string; amount: number };
  onClose: () => void;
  onComplete: () => void;
}

type PaymentStep = "method" | "upload" | "processing" | "success";

declare global {
  interface Window {
    PaystackPop: {
      setup: (opts: {
        key: string;
        email: string;
        amount: number;
        ref: string;
        currency?: string;
        metadata?: Record<string, any>;
        onClose: () => void;
        callback: (response: { reference: string; status: string }) => void;
      }) => { openIframe: () => void };
    };
  }
}

const PAYSTACK_KEY = import.meta.env.VITE_PAYSTACK_PUBLIC_KEY as string | undefined;

function loadPaystackScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.PaystackPop) { resolve(); return; }
    const script = document.createElement("script");
    script.src = "https://js.paystack.co/v1/inline.js";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Paystack"));
    document.head.appendChild(script);
  });
}

const PaymentFlowModal: React.FC<Props> = ({ invoice, onClose, onComplete }) => {
  const [step, setStep] = useState<PaymentStep>("method");
  const [paymentMethod, setPaymentMethod] = useState<"card" | "bank">("bank");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [cardProcessing, setCardProcessing] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [toast, setToast] = useState<{ message: string; variant: "info" | "success" | "warning" | "error" } | null>(null);

  const formatCurrency = (n: number) =>
    "\u20A6" + n.toLocaleString("en-NG", { minimumFractionDigits: 2 });

  // ── Record payment in DB (shared between card and bank transfer) ──────────
  const recordPayment = async (proofUrl: string, method: "card" | "bank") => {
    const { data: { user } } = await supabase.auth.getUser();

    const { error: insertError } = await supabaseAdmin.from("payments").insert({
      invoice_id: invoice.id,
      proof_url: proofUrl,
      status: method === "card" ? "verified" : "pending",
      payment_method: method,
    });
    if (insertError) throw new Error(insertError.message);

    // Update invoice status
    await supabaseAdmin
      .from("invoices")
      .update({ status: method === "card" ? "paid" : "pending_payment" })
      .eq("id", invoice.id);

    // Update task status
    await supabaseAdmin
      .from("tasks")
      .update({ status: method === "card" ? "Paid" : "Payment Pending" })
      .eq("id", invoice.task_id);

    // Status history
    await supabaseAdmin.from("task_status_history").insert({
      task_id: invoice.task_id,
      status: method === "card" ? "Paid" : "Payment Pending",
      changed_by: user?.id,
      note: method === "card"
        ? "Payment completed via card (Paystack)"
        : "Payment proof uploaded by client — awaiting verification",
    });

    // Notifications
    if (method === "bank") {
      await supabaseAdmin.from("notifications").insert([
        { title: "Payment Proof Uploaded", description: "A client has uploaded payment proof.", type: "payment", target_role: "Admin", is_read: false },
        { title: "Payment Proof Uploaded", description: "A client has uploaded payment proof.", type: "payment", target_role: "Manager", is_read: false },
      ]);
    } else {
      await supabaseAdmin.from("notifications").insert([
        { title: "Card Payment Received", description: `Card payment of ${formatCurrency(invoice.amount)} confirmed via Paystack.`, type: "payment", target_role: "Admin", is_read: false },
      ]);
    }

    if (user) {
      await supabaseAdmin.from("client_notifications").insert({
        user_id: user.id,
        task_id: invoice.task_id,
        title: method === "card" ? "Payment Successful" : "Payment Proof Submitted",
        message: method === "card"
          ? "Your card payment has been confirmed. Your task is now being processed."
          : "Your payment proof has been submitted. Our team will verify it shortly.",
        type: "payment",
        is_read: false,
      });
    }

    // Approval for bank transfer only
    if (method === "bank") {
      await supabaseAdmin.from("approvals").insert({
        title: "Payment Verification",
        type: "Expense",
        priority: "High",
        description: `Bank transfer proof uploaded for ${formatCurrency(invoice.amount)} — awaiting verification`,
        amount: invoice.amount,
        task_id: invoice.task_id,
        created_by: user?.id,
      }).catch(() => {});
    }
  };

  // ── Card payment via Paystack ─────────────────────────────────────────────
  const handleCardPayment = async () => {
    if (!PAYSTACK_KEY || PAYSTACK_KEY === "pk_test_your_key_here") {
      setToast({ message: "Paystack key not configured. Contact admin or use bank transfer.", variant: "error" });
      return;
    }

    setCardProcessing(true);
    try {
      await loadPaystackScript();

      const { data: { user } } = await supabase.auth.getUser();
      if (!user?.email) {
        setToast({ message: "Could not retrieve your account email.", variant: "error" });
        setCardProcessing(false);
        return;
      }

      const reference = `OUG-${invoice.id.slice(0, 8).toUpperCase()}-${Date.now()}`;

      const handler = window.PaystackPop.setup({
        key: PAYSTACK_KEY,
        email: user.email,
        amount: Math.round(invoice.amount * 100), // kobo
        ref: reference,
        currency: "NGN",
        metadata: {
          invoice_id: invoice.id,
          task_id: invoice.task_id,
          custom_fields: [
            { display_name: "Invoice ID", variable_name: "invoice_id", value: invoice.id },
            { display_name: "Task ID", variable_name: "task_id", value: invoice.task_id },
          ],
        },
        onClose: () => {
          setCardProcessing(false);
          setToast({ message: "Payment cancelled. You can try again or use bank transfer.", variant: "info" });
        },
        callback: async (response) => {
          if (response.status === "success" || response.reference) {
            try {
              await recordPayment(`paystack:${response.reference}`, "card");
              setStep("success");
              onComplete();
            } catch (err: any) {
              setToast({ message: "Payment received but recording failed: " + err.message, variant: "error" });
            }
          } else {
            setToast({ message: "Payment was not completed. Please try again.", variant: "error" });
          }
          setCardProcessing(false);
        },
      });

      handler.openIframe();
    } catch (err: any) {
      setToast({ message: "Could not load payment gateway: " + err.message, variant: "error" });
      setCardProcessing(false);
    }
  };

  // ── Bank transfer proof upload ────────────────────────────────────────────
  const handleUploadProof = async () => {
    if (!uploadFile || uploading) return;

    if (uploadFile.size > 5 * 1024 * 1024) {
      setToast({ message: `File too large (${(uploadFile.size / 1024 / 1024).toFixed(1)} MB). Max 5MB.`, variant: "error" });
      return;
    }
    const validTypes = ["image/png", "image/jpeg", "image/jpg", "application/pdf"];
    if (!validTypes.includes(uploadFile.type)) {
      setToast({ message: "Only PNG, JPG, or PDF files are accepted.", variant: "error" });
      return;
    }

    setUploading(true);

    const fileExt = uploadFile.name.split(".").pop();
    const filePath = `${invoice.task_id}/${Date.now()}.${fileExt}`;

    let { error: storageError } = await supabaseAdmin.storage
      .from("payment-proofs")
      .upload(filePath, uploadFile);

    if (storageError?.message?.includes("not found")) {
      await supabaseAdmin.storage.createBucket("payment-proofs", { public: true });
      const retry = await supabaseAdmin.storage.from("payment-proofs").upload(filePath, uploadFile);
      storageError = retry.error;
    }

    const proofUrl = storageError ? `proof-fallback-${Date.now()}` : filePath;

    try {
      await recordPayment(proofUrl, "bank");
      setStep("processing");
    } catch (err: any) {
      setToast({ message: "Failed to record payment: " + err.message, variant: "error" });
    }

    setUploading(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setToast({ message: `File too large. Max 5MB.`, variant: "error" });
      return;
    }
    if (!["image/png", "image/jpeg", "image/jpg", "application/pdf"].includes(file.type)) {
      setToast({ message: "Only PNG, JPG, or PDF accepted.", variant: "error" });
      return;
    }
    setUploadFile(file);
  };

  const handlePay = () => {
    if (paymentMethod === "card") {
      handleCardPayment();
    } else {
      setStep("upload");
    }
  };

  // ── Render: method selection ──────────────────────────────────────────────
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

        {/* Card */}
        <button
          onClick={() => setPaymentMethod("card")}
          className={`w-full p-4 rounded-xl border-2 text-left flex items-center gap-4 transition-all ${
            paymentMethod === "card" ? "border-[#2E3192] bg-blue-50" : "border-gray-100 hover:border-gray-200"
          }`}
        >
          <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center text-xl">💳</div>
          <div className="flex-1">
            <p className="text-sm font-bold text-gray-800">Pay with Card</p>
            <p className="text-xs text-gray-400">Visa, Mastercard, Verve — powered by Paystack</p>
          </div>
          {paymentMethod === "card" && (
            <span className="text-xs font-bold text-white bg-[#2E3192] px-2 py-0.5 rounded-full">Selected</span>
          )}
        </button>

        {/* Bank Transfer */}
        <button
          onClick={() => setPaymentMethod("bank")}
          className={`w-full p-4 rounded-xl border-2 text-left flex items-center gap-4 transition-all ${
            paymentMethod === "bank" ? "border-[#2E3192] bg-blue-50" : "border-gray-100 hover:border-gray-200"
          }`}
        >
          <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center text-xl">🏦</div>
          <div className="flex-1">
            <p className="text-sm font-bold text-gray-800">Bank Transfer</p>
            <p className="text-xs text-gray-400">GTBank — upload proof after transfer</p>
          </div>
          {paymentMethod === "bank" && (
            <span className="text-xs font-bold text-white bg-[#2E3192] px-2 py-0.5 rounded-full">Selected</span>
          )}
        </button>
      </div>

      {/* Paystack badge for card */}
      {paymentMethod === "card" && (
        <div className="flex items-center gap-2 bg-green-50 border border-green-100 rounded-xl p-3">
          <span className="text-lg">🔒</span>
          <p className="text-xs text-green-700 font-medium">
            Secured by <span className="font-bold">Paystack</span>. Your card details are never stored on our servers.
          </p>
        </div>
      )}

      {/* Order Summary */}
      <div className="bg-gray-50 rounded-xl p-4">
        <p className="text-xs font-bold text-gray-400 uppercase mb-2">Order Summary</p>
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">Total</span>
          <span className="font-bold text-gray-900">{formatCurrency(invoice.amount)}</span>
        </div>
      </div>

      <button
        onClick={handlePay}
        disabled={cardProcessing}
        className="w-full px-6 py-3.5 bg-[#2E3192] text-white rounded-xl font-bold hover:bg-[#1e2060] transition-all flex items-center justify-center gap-2 disabled:opacity-60"
      >
        {cardProcessing ? (
          <>
            <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            Opening payment...
          </>
        ) : (
          <>🔒 {paymentMethod === "card" ? "Pay with Card" : "Continue to Transfer"}</>
        )}
      </button>
    </div>
  );

  // ── Render: bank transfer upload ──────────────────────────────────────────
  const renderUploadStep = () => (
    <div className="space-y-5">
      <div className="bg-orange-50 border border-orange-100 rounded-xl p-5 space-y-3">
        <p className="text-sm font-bold text-orange-700 flex items-center gap-2">🏦 Transfer Details</p>
        <div className="space-y-2 text-sm">
          {[
            ["Bank", "GTBank (Guaranty Trust)"],
            ["Account Name", "OneUs Global Services"],
          ].map(([label, value]) => (
            <div key={label} className="flex justify-between">
              <span className="text-gray-500">{label}</span>
              <span className="font-bold text-gray-700">{value}</span>
            </div>
          ))}
          <div className="flex justify-between">
            <span className="text-gray-500">Account Number</span>
            <div className="flex items-center gap-2">
              <span className="font-mono font-bold text-gray-700">0123456789</span>
              <button
                onClick={() => navigator.clipboard.writeText("0123456789")}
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

      <div>
        <p className="text-xs font-bold text-gray-400 uppercase mb-3">Upload Payment Proof</p>
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all ${
            dragOver ? "border-[#2E3192] bg-blue-50"
              : uploadFile ? "border-green-300 bg-green-50"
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
            <div className={`w-14 h-14 rounded-xl flex items-center justify-center mx-auto mb-3 ${uploadFile ? "bg-green-100" : "bg-gray-100"}`}>
              <span className="text-2xl">{uploadFile ? "📎" : "⬆"}</span>
            </div>
            {uploadFile ? (
              <>
                <p className="text-sm font-bold text-green-700">{uploadFile.name}</p>
                <p className="text-[10px] text-gray-400 mt-1">{(uploadFile.size / 1024).toFixed(0)} KB — Click to change</p>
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
          className="flex-1 px-6 py-3 bg-[#2E3192] text-white rounded-xl font-bold hover:bg-[#1e2060] transition-all disabled:opacity-40"
        >
          {uploading ? "Uploading..." : "I have sent the money"}
        </button>
      </div>
    </div>
  );

  // ── Render: bank transfer pending ─────────────────────────────────────────
  const renderProcessingStep = () => (
    <div className="text-center py-8 space-y-6">
      <div className="w-20 h-20 bg-orange-50 rounded-full flex items-center justify-center mx-auto animate-pulse">
        <span className="text-4xl">⏳</span>
      </div>
      <div>
        <h3 className="text-xl font-bold text-gray-900 mb-2">Verification Pending</h3>
        <p className="text-sm text-gray-500 max-w-sm mx-auto">
          We've received your transfer proof. Our team is verifying the details — usually 15–30 minutes.
        </p>
      </div>
      <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 text-left max-w-sm mx-auto space-y-1.5">
        <p className="text-xs font-bold text-[#2E3192] mb-2">What happens next?</p>
        {["Our team will verify your transfer", "Task status will update to Paid", "An agent will be assigned"].map(t => (
          <p key={t} className="flex items-start gap-2 text-xs text-gray-600">
            <span className="text-green-500 mt-0.5">✓</span>{t}
          </p>
        ))}
      </div>
      <button
        onClick={() => { onComplete(); onClose(); }}
        className="px-6 py-3 bg-[#2E3192] text-white rounded-xl font-bold hover:bg-[#1e2060] transition-all"
      >
        Go to My Requests
      </button>
    </div>
  );

  // ── Render: card payment success ──────────────────────────────────────────
  const renderSuccessStep = () => (
    <div className="text-center py-8 space-y-6">
      <div className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center mx-auto">
        <span className="text-4xl">✅</span>
      </div>
      <div>
        <h3 className="text-xl font-bold text-gray-900 mb-2">Payment Successful!</h3>
        <p className="text-sm text-gray-500">Your card payment has been confirmed by Paystack.</p>
      </div>
      <div className="bg-gray-50 rounded-xl p-4 max-w-xs mx-auto space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-gray-400">Amount Paid</span>
          <span className="font-bold text-gray-900">{formatCurrency(invoice.amount)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-400">Method</span>
          <span className="font-bold text-gray-900">Card (Paystack)</span>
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
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[110] flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {(step === "method" || step === "upload") && (
          <div className="p-6 border-b border-gray-100 flex justify-between items-center">
            <h2 className="text-lg font-bold text-[#2E3192]">
              {step === "method" ? "Make Payment" : "Complete Transfer"}
            </h2>
            <button onClick={onClose} className="text-gray-400 hover:text-red-500 transition-colors text-lg">✕</button>
          </div>
        )}
        <div className="p-6 overflow-y-auto">
          {step === "method" && renderMethodStep()}
          {step === "upload" && renderUploadStep()}
          {step === "processing" && renderProcessingStep()}
          {step === "success" && renderSuccessStep()}
        </div>
        {toast && <Toast message={toast.message} variant={toast.variant} onDismiss={() => setToast(null)} />}
      </div>
    </div>
  );
};

export default PaymentFlowModal;
