import React, { useState, useEffect } from "react";
import { supabase, supabaseAdmin } from "../../lib/supabase";
import PaymentFlowModal from "../components/PaymentFlowModal";
import PaymentDetailsModal from "../components/PaymentDetailsModal";
import StatusBadge from "../components/StatusBadge";

interface Invoice {
  id: string;
  task_id: string;
  amount: number;
  status: string;
  issued_at: string;
  task?: { service_type: string; location: string };
}

const ClientInvoices: React.FC = () => {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [payingInvoice, setPayingInvoice] = useState<Invoice | null>(null);
  const [viewingInvoiceId, setViewingInvoiceId] = useState<string | null>(null);

  const loadInvoices = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data } = await supabaseAdmin
      .from("invoices")
      .select("id, task_id, amount, status, issued_at, task:tasks!inner(service_type, location, client_id)")
      .eq("task.client_id", user.id)
      .order("issued_at", { ascending: false });

    if (data) {
      const mapped = data.map((inv: any) => ({
        ...inv,
        task: Array.isArray(inv.task) ? inv.task[0] : inv.task,
      }));
      setInvoices(mapped);
    }
    setLoading(false);
  };

  useEffect(() => { loadInvoices(); }, []);

  const outstanding = invoices.filter((i) => i.status === "unpaid").reduce((sum, i) => sum + i.amount, 0);
  const totalPaid = invoices.filter((i) => i.status === "paid").reduce((sum, i) => sum + i.amount, 0);
  const lifetimeSpend = invoices.reduce((sum, i) => sum + i.amount, 0);

  const formatCurrency = (n: number) => "\u20A6" + n.toLocaleString("en-NG", { minimumFractionDigits: 2 });

  if (loading) return <div className="p-8 text-center text-gray-400">Loading invoices...</div>;

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-[#2E3192]">Invoices & Billing</h1>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <p className="text-xs font-bold text-gray-400 uppercase mb-1">Outstanding Balance</p>
          <p className="text-3xl font-black text-orange-500">{formatCurrency(outstanding)}</p>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <p className="text-xs font-bold text-gray-400 uppercase mb-1">Total Paid</p>
          <p className="text-3xl font-black text-green-600">{formatCurrency(totalPaid)}</p>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <p className="text-xs font-bold text-gray-400 uppercase mb-1">Lifetime Spend</p>
          <p className="text-3xl font-black text-[#2E3192]">{formatCurrency(lifetimeSpend)}</p>
        </div>
      </div>

      {/* Invoice Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-50">
          <h3 className="font-bold text-[#2E3192]">Invoice History</h3>
        </div>
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-50 text-xs font-bold text-gray-400 uppercase">
              <th className="text-left p-4">Invoice #</th>
              <th className="text-left p-4">Service</th>
              <th className="text-left p-4">Issued</th>
              <th className="text-right p-4">Amount</th>
              <th className="text-center p-4">Status</th>
              <th className="text-right p-4">Action</th>
            </tr>
          </thead>
          <tbody>
            {invoices.map((inv) => (
              <tr key={inv.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                <td className="p-4">
                  <span className="text-xs font-mono font-bold text-[#2E3192]">
                    #INV-{inv.id.slice(0, 6).toUpperCase()}
                  </span>
                </td>
                <td className="p-4">
                  <p className="text-sm font-bold text-gray-900">{inv.task?.service_type || "\u2014"}</p>
                  <p className="text-xs text-gray-400">{inv.task?.location || ""}</p>
                </td>
                <td className="p-4 text-xs text-gray-500">
                  {new Date(inv.issued_at).toLocaleDateString()}
                </td>
                <td className="p-4 text-right text-sm font-bold text-gray-900">
                  {formatCurrency(inv.amount)}
                </td>
                <td className="p-4 text-center">
                  <StatusBadge status={inv.status} />
                </td>
                <td className="p-4 text-right">
                  {inv.status === "unpaid" || inv.status === "overdue" ? (
                    <button
                      onClick={() => setPayingInvoice(inv)}
                      className={`px-3 py-1.5 text-white rounded-lg text-xs font-bold hover:opacity-90 transition-all ${
                        inv.status === "overdue" ? "bg-red-500" : "bg-[#2E3192]"
                      }`}
                    >
                      {inv.status === "overdue" ? "Pay Now (Overdue)" : "Pay Now"}
                    </button>
                  ) : inv.status === "draft" ? (
                    <span className="text-xs text-gray-400">Pending finalization</span>
                  ) : (
                    <button
                      onClick={() => setViewingInvoiceId(inv.id)}
                      className="px-3 py-1.5 bg-gray-100 text-gray-600 rounded-lg text-xs font-bold hover:bg-gray-200 transition-all"
                    >
                      View Details
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {invoices.length === 0 && (
          <div className="p-12 text-center text-gray-400">
            <p className="text-3xl mb-2">&#128203;</p>
            <p className="font-bold">No invoices yet</p>
            <p className="text-xs">Invoices will appear here when your tasks are reviewed</p>
          </div>
        )}
      </div>

      {/* Payment Flow Modal */}
      {payingInvoice && (
        <PaymentFlowModal
          invoice={{ id: payingInvoice.id, task_id: payingInvoice.task_id, amount: payingInvoice.amount }}
          onClose={() => setPayingInvoice(null)}
          onComplete={loadInvoices}
        />
      )}

      {/* Payment Details Modal */}
      {viewingInvoiceId && (
        <PaymentDetailsModal
          invoiceId={viewingInvoiceId}
          onClose={() => setViewingInvoiceId(null)}
        />
      )}
    </div>
  );
};

export default ClientInvoices;
