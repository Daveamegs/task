import React, { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

interface Props {
  invoiceId: string;
  onClose: () => void;
}

interface PaymentDetail {
  id: string;
  amount: number;
  method: string;
  status: string;
  reference: string | null;
  proof_url: string | null;
  confirmed_at: string | null;
  created_at: string;
}

const PaymentDetailsModal: React.FC<Props> = ({ invoiceId, onClose }) => {
  const [payment, setPayment] = useState<PaymentDetail | null>(null);
  const [loading, setLoading] = useState(true);

  const formatCurrency = (n: number) =>
    "\u20A6" + n.toLocaleString("en-NG", { minimumFractionDigits: 2 });

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase
        .from("payments")
        .select("*")
        .eq("invoice_id", invoiceId)
        .order("created_at", { ascending: false })
        .limit(1)
        .single();
      if (data) setPayment(data);
      setLoading(false);
    };
    load();
  }, [invoiceId]);

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[110] flex items-center justify-center p-4 animate-overlay">
        <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl p-8 text-center text-gray-400 animate-scale-in">
          Loading payment details...
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[110] flex items-center justify-center p-4 animate-overlay">
      <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-scale-in">
        {/* Header */}
        <div className="p-6 border-b border-gray-100 flex justify-between items-center">
          <h2 className="text-lg font-bold text-[#2E3192]">Payment Details</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-red-500 transition-colors text-lg">
            &#10005;
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {payment ? (
            <>
              {/* Status Banner */}
              <div className={`rounded-2xl p-5 text-center ${
                payment.status === "verified"
                  ? "bg-green-50 border border-green-100"
                  : payment.status === "pending"
                  ? "bg-orange-50 border border-orange-100"
                  : "bg-red-50 border border-red-100"
              }`}>
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-3 ${
                  payment.status === "verified" ? "bg-green-100" : payment.status === "pending" ? "bg-orange-100" : "bg-red-100"
                }`}>
                  <span className="text-2xl">
                    {payment.status === "verified" ? "\u2713" : payment.status === "pending" ? "\u23F3" : "\u2717"}
                  </span>
                </div>
                <p className={`text-sm font-bold ${
                  payment.status === "verified" ? "text-green-700" : payment.status === "pending" ? "text-orange-700" : "text-red-700"
                }`}>
                  {payment.status === "verified" ? "Payment Confirmed" : payment.status === "pending" ? "Verification Pending" : "Payment Rejected"}
                </p>
              </div>

              {/* Transaction Summary */}
              <div className="bg-gray-50 rounded-xl p-5 space-y-3">
                <p className="text-xs font-bold text-gray-400 uppercase mb-2">Transaction Summary</p>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Amount Paid</span>
                  <span className="font-bold text-gray-900">{formatCurrency(payment.amount)}</span>
                </div>
                {payment.reference && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Reference ID</span>
                    <span className="font-mono font-bold text-gray-900">{payment.reference}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Date</span>
                  <span className="font-bold text-gray-900">
                    {new Date(payment.created_at).toLocaleDateString("en-US", {
                      month: "short", day: "numeric", year: "numeric",
                    })}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Method</span>
                  <span className="font-bold text-gray-900">
                    {payment.method === "bank_transfer" ? "Bank Transfer" : payment.method}
                  </span>
                </div>
                {payment.confirmed_at && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Confirmed</span>
                    <span className="font-bold text-gray-900">
                      {new Date(payment.confirmed_at).toLocaleDateString("en-US", {
                        month: "short", day: "numeric", year: "numeric",
                      })}
                    </span>
                  </div>
                )}
              </div>

              {/* Proof of Payment */}
              {payment.proof_url && (
                <div>
                  <p className="text-xs font-bold text-gray-400 uppercase mb-2">Payment Proof</p>
                  <a
                    href={payment.proof_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 p-3 bg-white border border-gray-100 rounded-xl hover:border-[#2E3192] hover:shadow-sm transition-all group"
                  >
                    <div className="w-9 h-9 bg-blue-50 rounded-lg flex items-center justify-center">
                      <span className="text-sm">&#128206;</span>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-gray-700 group-hover:text-[#2E3192]">View uploaded proof</p>
                      <p className="text-[10px] text-gray-400">Click to open</p>
                    </div>
                  </a>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-8">
              <div className="w-14 h-14 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-3">
                <span className="text-2xl text-gray-300">&#128179;</span>
              </div>
              <p className="text-sm font-bold text-gray-400">No payment record found</p>
              <p className="text-xs text-gray-300 mt-1">Payment details will appear after payment is made.</p>
            </div>
          )}
        </div>

        <div className="p-6 bg-gray-50 border-t border-gray-100 flex justify-end">
          <button onClick={onClose} className="px-6 py-3 font-bold text-gray-500 hover:text-gray-700 transition-colors">
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default PaymentDetailsModal;
