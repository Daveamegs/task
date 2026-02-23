import React, { useEffect, useState, useMemo } from "react";
import { supabase, supabaseAdmin } from "../../lib/supabase";
import StatusBadge from "../components/StatusBadge";
import Pagination from "../components/Pagination";
import AdminStatsCard from "../components/AdminStatsCard";

// Helper component to load proof images via signed URL
const ProofImage: React.FC<{ url: string; className?: string; onClick?: () => void }> = ({ url, className, onClick }) => {
  const [imgSrc, setImgSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const isDummyRef = url.startsWith("proof-uploaded-");

  useEffect(() => {
    if (isDummyRef) { setLoading(false); return; }

    if (url.startsWith("http")) {
      setImgSrc(url);
      setLoading(false);
      return;
    }

    const loadUrl = async () => {
      const filePath = url;
      try {
        const { data: pubData } = supabase.storage
          .from("payment-proofs")
          .getPublicUrl(filePath);
        if (pubData?.publicUrl) {
          setImgSrc(pubData.publicUrl);
          setLoading(false);
          return;
        }
        const { data } = await supabase.storage
          .from("payment-proofs")
          .createSignedUrl(filePath, 3600);
        if (data?.signedUrl) setImgSrc(data.signedUrl);
        else setFailed(true);
      } catch { setFailed(true); }
      setLoading(false);
    };
    loadUrl();
  }, [url]);

  if (loading) {
    return <div className="bg-gray-50 rounded-xl p-6 text-center"><p className="text-xs text-gray-400">Loading proof...</p></div>;
  }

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
      className={className || "rounded-xl border max-h-60 object-contain w-full cursor-pointer"}
      onClick={onClick || (() => window.open(imgSrc, "_blank"))}
      onError={() => setFailed(true)}
    />
  );
};

interface PaymentRow {
  id: string;
  invoice_id: string;
  amount: number;
  method: string;
  status: string;
  proof_url: string | null;
  reference: string | null;
  created_at: string;
  client: { full_name: string; email: string } | null;
}

const PAGE_SIZE = 10;

const PaymentManagement: React.FC = () => {
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);

  // Detail modal
  const [viewPayment, setViewPayment] = useState<PaymentRow | null>(null);
  const [processing, setProcessing] = useState(false);

  // Flag modal
  const [flagPayment, setFlagPayment] = useState<PaymentRow | null>(null);
  const [flagReason, setFlagReason] = useState("");
  const [flagNotes, setFlagNotes] = useState("");

  // Zoom image
  const [zoomImage, setZoomImage] = useState<string | null>(null);

  const loadPayments = async () => {
    setLoading(true);
    const { data, error } = await supabaseAdmin
      .from("payments")
      .select(
        `id, invoice_id, proof_url, confirmed_by, confirmed_at, status, created_at,
        invoice:invoice_id ( amount, task:task_id ( client:client_id ( full_name, email ) ) )`
      )
      .order("created_at", { ascending: false });

    if (error) console.error(error);

    // Map nested joins to flat PaymentRow structure
    const rows: PaymentRow[] = (data || []).map((p: any) => ({
      id: p.id,
      invoice_id: p.invoice_id,
      amount: p.invoice?.amount || 0,
      method: "bank_transfer",
      status: p.status,
      proof_url: p.proof_url,
      reference: null,
      created_at: p.created_at,
      client: p.invoice?.task?.client || null,
    }));

    setPayments(rows);
    setLoading(false);
  };

  useEffect(() => {
    loadPayments();
  }, []);

  const filtered = useMemo(() => {
    return payments.filter((p) => {
      const matchSearch =
        !search ||
        p.id.toLowerCase().includes(search.toLowerCase()) ||
        p.client?.full_name?.toLowerCase().includes(search.toLowerCase());
      const matchStatus = !statusFilter || p.status === statusFilter;
      const pDate = new Date(p.created_at);
      const matchDateFrom = !dateFrom || pDate >= new Date(dateFrom);
      const matchDateTo = !dateTo || pDate <= new Date(dateTo + "T23:59:59");
      return matchSearch && matchStatus && matchDateFrom && matchDateTo;
    });
  }, [payments, search, statusFilter, dateFrom, dateTo]);

  const paged = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, dateFrom, dateTo]);

  const stats = useMemo(() => {
    const totalRevenue = payments
      .filter((p) => p.status === "verified")
      .reduce((s, p) => s + (p.amount || 0), 0);
    const pendingAmount = payments
      .filter((p) => p.status === "pending")
      .reduce((s, p) => s + (p.amount || 0), 0);
    const todayCount = payments.filter((p) => {
      const today = new Date().toDateString();
      return new Date(p.created_at).toDateString() === today;
    }).length;
    return { totalRevenue, pendingAmount, todayCount };
  }, [payments]);

  const approvePayment = async (payment: PaymentRow) => {
    setProcessing(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();

    // 1. Update payment status to verified
    await supabaseAdmin
      .from("payments")
      .update({
        status: "verified",
        confirmed_by: user?.id,
        confirmed_at: new Date().toISOString(),
      })
      .eq("id", payment.id);

    // 2. Look up invoice to get task_id
    const { data: invoice } = await supabaseAdmin
      .from("invoices")
      .select("id, task_id")
      .eq("id", payment.invoice_id)
      .single();

    if (invoice) {
      // 3. Update invoice status to paid
      await supabaseAdmin
        .from("invoices")
        .update({ status: "paid" })
        .eq("id", invoice.id);

      // 4. Update task status to Paid
      await supabaseAdmin
        .from("tasks")
        .update({ status: "Paid" })
        .eq("id", invoice.task_id);

      // 5. Record status history
      await supabaseAdmin.from("task_status_history").insert({
        task_id: invoice.task_id,
        status: "Paid",
        changed_by: user?.id,
        note: "Payment verified",
      });

      // 6. Send client notification
      const { data: task } = await supabaseAdmin
        .from("tasks")
        .select("client_id")
        .eq("id", invoice.task_id)
        .single();

      if (task) {
        await supabaseAdmin.from("client_notifications").insert({
          user_id: task.client_id,
          task_id: invoice.task_id,
          title: "Payment Verified",
          message: "Your payment has been verified. An agent will be assigned to your task shortly.",
          type: "payment",
          is_read: false,
        });
      }

      // Notify Manager about verified payment
      await supabaseAdmin.from("notifications").insert({
        title: "Payment Verified",
        description: `Payment for task #${invoice.task_id.slice(0, 8)} has been verified. Task is ready for agent assignment.`,
        type: "payment",
        target_role: "Manager",
        is_read: false,
      });
    }

    setViewPayment(null);
    setProcessing(false);
    loadPayments();
  };

  const rejectPayment = async (payment: PaymentRow) => {
    setProcessing(true);
    await supabaseAdmin
      .from("payments")
      .update({ status: "rejected" })
      .eq("id", payment.id);

    // Notify client about rejected payment
    const { data: invoice } = await supabaseAdmin
      .from("invoices")
      .select("task_id")
      .eq("id", payment.invoice_id)
      .single();

    if (invoice) {
      const { data: task } = await supabaseAdmin
        .from("tasks")
        .select("client_id")
        .eq("id", invoice.task_id)
        .single();

      if (task) {
        await supabaseAdmin.from("client_notifications").insert({
          user_id: task.client_id,
          task_id: invoice.task_id,
          title: "Payment Rejected",
          message: "Your payment has been rejected. Please re-upload a valid proof of payment.",
          type: "payment",
          is_read: false,
        });
      }
    }

    setViewPayment(null);
    setProcessing(false);
    loadPayments();
  };

  const handleFlagPayment = async () => {
    if (!flagPayment || !flagReason) return;
    setProcessing(true);
    await supabaseAdmin
      .from("payments")
      .update({ status: "rejected" })
      .eq("id", flagPayment.id);

    // Notify client about flagged payment
    const { data: invoice } = await supabaseAdmin
      .from("invoices")
      .select("task_id")
      .eq("id", flagPayment.invoice_id)
      .single();

    if (invoice) {
      const { data: task } = await supabaseAdmin
        .from("tasks")
        .select("client_id")
        .eq("id", invoice.task_id)
        .single();

      if (task) {
        await supabaseAdmin.from("client_notifications").insert({
          user_id: task.client_id,
          task_id: invoice.task_id,
          title: "Payment Flagged",
          message: `Your payment has been flagged: ${flagReason}. ${flagNotes ? "Note: " + flagNotes : "Please re-upload a valid proof of payment."}`,
          type: "payment",
          is_read: false,
        });
      }
    }

    setFlagPayment(null);
    setFlagReason("");
    setFlagNotes("");
    setProcessing(false);
    setViewPayment(null);
    loadPayments();
  };

  const rowBorderColor: Record<string, string> = {
    verified: "border-l-green-500",
    pending: "border-l-orange-400",
    rejected: "border-l-red-500",
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold" style={{ color: "#2E3192" }}>
          Payment Management
        </h1>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <AdminStatsCard
          label="Total Revenue"
          value={`\u20A6${stats.totalRevenue.toLocaleString()}`}
          icon="&#8358;"
        />
        <AdminStatsCard
          label="Pending Verification"
          value={`\u20A6${stats.pendingAmount.toLocaleString()}`}
          icon="&#9888;"
          valueColor="#f97316"
        />
        <AdminStatsCard
          label="Today's Transactions"
          value={stats.todayCount}
          icon="&#128200;"
        />
      </div>

      {/* Filters & Table */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-50">
          <div className="flex flex-wrap items-center gap-4">
            <input
              type="text"
              placeholder="Search transaction or client..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex-1 min-w-[200px] px-4 py-2 bg-gray-50 border border-gray-100 rounded-lg text-sm focus:outline-none focus:border-[#2E3192]"
            />
            <div className="flex gap-2">
              {["", "verified", "pending", "rejected"].map((s) => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors ${
                    statusFilter === s
                      ? "bg-[#2E3192] text-white"
                      : "bg-gray-50 text-gray-600 hover:bg-gray-100"
                  }`}
                >
                  {s === ""
                    ? "All"
                    : s === "verified"
                    ? "Verified"
                    : s === "pending"
                    ? "Pending"
                    : "Rejected"}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4 mt-3">
            <div className="flex items-center gap-2">
              <label className="text-xs font-bold text-gray-400 uppercase">From</label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="px-3 py-2 bg-gray-50 border border-gray-100 rounded-lg text-sm focus:outline-none focus:border-[#2E3192] text-gray-600"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs font-bold text-gray-400 uppercase">To</label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="px-3 py-2 bg-gray-50 border border-gray-100 rounded-lg text-sm focus:outline-none focus:border-[#2E3192] text-gray-600"
              />
            </div>
            {(dateFrom || dateTo) && (
              <button
                onClick={() => { setDateFrom(""); setDateTo(""); }}
                className="px-3 py-2 bg-gray-50 text-gray-500 rounded-lg text-xs font-bold hover:bg-gray-100 transition-colors"
              >
                Clear Dates
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-xs uppercase font-bold border-b border-gray-50">
                <th className="px-6 py-4">Transaction ID</th>
                <th className="px-6 py-4">Client</th>
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4">Amount</th>
                <th className="px-6 py-4">Method</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-sm">
              {loading && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-6 py-8 text-center text-gray-400"
                  >
                    Loading...
                  </td>
                </tr>
              )}
              {!loading && paged.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-6 py-8 text-center text-gray-400"
                  >
                    No payments found.
                  </td>
                </tr>
              )}
              {paged.map((p) => (
                <tr
                  key={p.id}
                  className={`hover:bg-gray-50 transition-colors border-l-4 ${rowBorderColor[p.status] || "border-l-gray-200"}`}
                >
                  <td className="px-6 py-4 font-mono text-xs font-bold">
                    {p.id.slice(0, 8).toUpperCase()}
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-bold text-gray-900">
                      {p.client?.full_name || "\u2014"}
                    </div>
                    <div className="text-xs text-gray-400">
                      {p.client?.email || ""}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-gray-600 text-xs">
                    {new Date(p.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 font-bold">
                    &#8358;{p.amount?.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 text-sm">
                    {p.method?.replace("_", " ") || "\u2014"}
                  </td>
                  <td className="px-6 py-4">
                    <StatusBadge status={p.status} />
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => setViewPayment(p)}
                      className={`px-4 py-2 rounded-lg text-xs font-bold ${
                        p.status === "pending"
                          ? "bg-[#2E3192] text-white hover:opacity-90"
                          : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"
                      }`}
                    >
                      {p.status === "pending" ? "Verify" : "View"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Pagination
          currentPage={page}
          totalItems={filtered.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
        />
      </div>

      {/* Payment Detail Modal */}
      {viewPayment && (
        <div className="fixed inset-0 bg-black/40 z-[100] flex items-center justify-center p-4 animate-overlay">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto animate-scale-in">
            <div className="p-6 border-b border-gray-50 flex items-center justify-between sticky top-0 bg-white rounded-t-3xl z-10">
              <h2
                className="text-lg font-bold"
                style={{ color: "#2E3192" }}
              >
                Payment Details
              </h2>
              <button
                onClick={() => setViewPayment(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                &#10005;
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gray-50 rounded-xl p-4">
                  <p className="text-[10px] font-bold text-gray-400 uppercase">
                    Transaction ID
                  </p>
                  <p className="text-sm font-mono font-bold">
                    #{viewPayment.id.slice(0, 8).toUpperCase()}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-xl p-4">
                  <p className="text-[10px] font-bold text-gray-400 uppercase">
                    Status
                  </p>
                  <StatusBadge status={viewPayment.status} />
                </div>
                <div className="bg-gray-50 rounded-xl p-4">
                  <p className="text-[10px] font-bold text-gray-400 uppercase">
                    Client
                  </p>
                  <p className="text-sm font-bold">
                    {viewPayment.client?.full_name || "\u2014"}
                  </p>
                  <p className="text-xs text-gray-400">
                    {viewPayment.client?.email || ""}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-xl p-4">
                  <p className="text-[10px] font-bold text-gray-400 uppercase">
                    Amount
                  </p>
                  <p
                    className="text-lg font-black"
                    style={{ color: "#2E3192" }}
                  >
                    &#8358;{viewPayment.amount?.toLocaleString()}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-xl p-4">
                  <p className="text-[10px] font-bold text-gray-400 uppercase">
                    Method
                  </p>
                  <p className="text-sm font-bold">
                    {viewPayment.method?.replace("_", " ") || "\u2014"}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-xl p-4">
                  <p className="text-[10px] font-bold text-gray-400 uppercase">
                    Reference
                  </p>
                  <p className="text-sm font-bold">
                    {viewPayment.reference || "\u2014"}
                  </p>
                </div>
              </div>

              {/* Proof of Payment */}
              {viewPayment.proof_url && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs font-bold text-gray-400 uppercase">
                      Proof of Payment
                    </p>
                    <button
                      onClick={() => setZoomImage(viewPayment.proof_url)}
                      className="text-[10px] font-bold text-[#2E3192] hover:underline"
                    >
                      View Full Size
                    </button>
                  </div>
                  <ProofImage
                    url={viewPayment.proof_url}
                    className="rounded-xl border max-h-60 object-contain w-full cursor-pointer hover:opacity-90 transition-opacity"
                    onClick={() => setZoomImage(viewPayment.proof_url)}
                  />
                </div>
              )}

              {/* Action Buttons */}
              {viewPayment.status === "pending" && (
                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => approvePayment(viewPayment)}
                    disabled={processing}
                    className="flex-1 px-4 py-3 bg-green-600 text-white rounded-xl font-bold text-sm hover:bg-green-700 disabled:opacity-50"
                  >
                    {processing ? "Processing..." : "Approve"}
                  </button>
                  <button
                    onClick={() => {
                      setFlagPayment(viewPayment);
                    }}
                    disabled={processing}
                    className="flex-1 px-4 py-3 bg-orange-50 text-orange-600 rounded-xl font-bold text-sm hover:bg-orange-100 disabled:opacity-50"
                  >
                    Flag
                  </button>
                  <button
                    onClick={() => rejectPayment(viewPayment)}
                    disabled={processing}
                    className="px-4 py-3 bg-red-50 text-red-600 rounded-xl font-bold text-sm hover:bg-red-100 disabled:opacity-50"
                  >
                    Reject
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {/* Flag Payment Modal */}
      {flagPayment && (
        <div className="fixed inset-0 bg-black/40 z-[110] flex items-center justify-center p-4 animate-overlay">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md animate-scale-in">
            <div className="p-6 border-b border-gray-50 flex items-center justify-between">
              <h2 className="text-lg font-bold text-orange-600">Flag Payment</h2>
              <button
                onClick={() => { setFlagPayment(null); setFlagReason(""); setFlagNotes(""); }}
                className="text-gray-400 hover:text-gray-600"
              >
                &#10005;
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="text-xs font-bold text-gray-400 uppercase mb-2 block">Reason</label>
                <select
                  value={flagReason}
                  onChange={(e) => setFlagReason(e.target.value)}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm focus:outline-none focus:border-orange-500"
                >
                  <option value="">Select reason...</option>
                  <option value="Blurry Image">Blurry Image</option>
                  <option value="Incorrect Amount">Incorrect Amount</option>
                  <option value="Reference Not Found">Reference Not Found</option>
                  <option value="Suspected Fraud">Suspected Fraud</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-400 uppercase mb-2 block">Additional Notes</label>
                <textarea
                  value={flagNotes}
                  onChange={(e) => setFlagNotes(e.target.value)}
                  placeholder="Provide additional details..."
                  rows={3}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm focus:outline-none focus:border-orange-500"
                />
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => { setFlagPayment(null); setFlagReason(""); setFlagNotes(""); }}
                  className="flex-1 px-4 py-3 border border-gray-200 text-gray-600 rounded-xl font-bold text-sm"
                >
                  Cancel
                </button>
                <button
                  onClick={handleFlagPayment}
                  disabled={!flagReason || processing}
                  className="flex-1 px-4 py-3 bg-orange-500 text-white rounded-xl font-bold text-sm hover:bg-orange-600 disabled:opacity-40"
                >
                  {processing ? "Flagging..." : "Submit Flag"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Zoom Image Overlay */}
      {zoomImage && (
        <div
          className="fixed inset-0 bg-black/70 z-[200] flex items-center justify-center p-8 cursor-pointer"
          onClick={() => setZoomImage(null)}
        >
          <ProofImage
            url={zoomImage}
            className="max-w-full max-h-full rounded-xl shadow-2xl"
          />
        </div>
      )}
    </div>
  );
};

export default PaymentManagement;
