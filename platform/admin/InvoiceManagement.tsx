import React, { useEffect, useState, useMemo } from "react";
import { supabaseAdmin } from "../../lib/supabase";
import StatusBadge from "../components/StatusBadge";
import Pagination from "../components/Pagination";
import AdminStatsCard from "../components/AdminStatsCard";
import Toast from "../components/Toast";

interface InvoiceRow {
  id: string;
  task_id: string;
  amount: number;
  status: string;
  issued_at: string;
  due_date: string;
  client: { full_name: string; email: string } | null;
}

interface LineItem {
  description: string;
  qty: number;
  price: number;
}

const PAGE_SIZE = 10;

const InvoiceManagement: React.FC = () => {
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);

  // Create invoice modal
  const [showCreate, setShowCreate] = useState(false);
  const [createTaskId, setCreateTaskId] = useState("");
  const [lineItems, setLineItems] = useState<LineItem[]>([
    { description: "", qty: 1, price: 0 },
  ]);
  const [taxRate, setTaxRate] = useState(0);
  const [adminNote, setAdminNote] = useState("");
  const [creating, setCreating] = useState(false);

  // View modal
  const [viewInvoice, setViewInvoice] = useState<InvoiceRow | null>(null);
  const [toast, setToast] = useState<{ message: string; variant: "info" | "success" | "warning" | "error" } | null>(null);

  const loadInvoices = async () => {
    setLoading(true);
    const { data, error } = await supabaseAdmin
      .from("invoices")
      .select("id, task_id, amount, status, issued_at")
      .order("issued_at", { ascending: false });

    if (error) {
      console.error(error);
      setInvoices([]);
      setLoading(false);
      return;
    }

    // Look up client info via tasks table (invoices don't have client_id directly)
    const taskIds = [...new Set((data || []).map((i: any) => i.task_id).filter(Boolean))];
    let clientMap: Record<string, { full_name: string; email: string }> = {};
    if (taskIds.length > 0) {
      const { data: tasks } = await supabaseAdmin
        .from("tasks")
        .select("id, client_id")
        .in("id", taskIds);
      if (tasks) {
        const clientIds = [...new Set(tasks.map((t: any) => t.client_id).filter(Boolean))];
        if (clientIds.length > 0) {
          const { data: profiles } = await supabaseAdmin
            .from("profiles")
            .select("id, full_name, email")
            .in("id", clientIds);
          const profileMap: Record<string, { full_name: string; email: string }> = {};
          profiles?.forEach((p: any) => { profileMap[p.id] = { full_name: p.full_name, email: p.email }; });
          tasks.forEach((t: any) => { if (profileMap[t.client_id]) clientMap[t.id] = profileMap[t.client_id]; });
        }
      }
    }

    setInvoices((data || []).map((inv: any) => ({
      ...inv,
      client: clientMap[inv.task_id] || null,
      due_date: null,
    })));
    setLoading(false);
  };

  useEffect(() => {
    loadInvoices();
  }, []);

  const filtered = useMemo(() => {
    return invoices.filter((inv) => {
      const matchSearch =
        !search ||
        inv.id.toLowerCase().includes(search.toLowerCase()) ||
        inv.client?.full_name?.toLowerCase().includes(search.toLowerCase()) ||
        inv.client?.email?.toLowerCase().includes(search.toLowerCase());
      const matchStatus = !statusFilter || inv.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [invoices, search, statusFilter]);

  const paged = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter]);

  const stats = useMemo(() => {
    const total = invoices.reduce((s, i) => s + (i.amount || 0), 0);
    const paid = invoices
      .filter((i) => i.status === "paid")
      .reduce((s, i) => s + i.amount, 0);
    const unpaid = invoices.filter((i) => i.status === "unpaid" || i.status === "pending_payment").length;
    const overdue = invoices.filter((i) => i.status === "overdue").length;
    const draft = invoices.filter((i) => i.status === "draft").length;
    return { total, paid, unpaid, overdue, draft };
  }, [invoices]);

  // Line items helpers
  const addLineItem = () =>
    setLineItems([...lineItems, { description: "", qty: 1, price: 0 }]);

  const removeLineItem = (idx: number) =>
    setLineItems(lineItems.filter((_, i) => i !== idx));

  const updateLineItem = (
    idx: number,
    field: keyof LineItem,
    value: string | number
  ) => {
    setLineItems(
      lineItems.map((item, i) =>
        i === idx ? { ...item, [field]: value } : item
      )
    );
  };

  const subtotal = lineItems.reduce(
    (s, item) => s + item.qty * item.price,
    0
  );
  const taxAmount = subtotal * (taxRate / 100);
  const invoiceTotal = subtotal + taxAmount;

  const resetCreateForm = () => {
    setCreateTaskId("");
    setLineItems([{ description: "", qty: 1, price: 0 }]);
    setTaxRate(0);
    setAdminNote("");
  };

  const handleCreateInvoice = async (asDraft = false) => {
    if (!createTaskId.trim() || invoiceTotal <= 0) return;
    setCreating(true);

    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 14);

    const { error } = await supabaseAdmin.from("invoices").insert({
      task_id: createTaskId,
      amount: invoiceTotal,
      status: asDraft ? "draft" : "unpaid",
      due_date: dueDate.toISOString(),
      admin_note: adminNote.trim() || null,
    });

    if (error) {
      setToast({ message: "Failed to create invoice: " + error.message, variant: "error" });
    } else {
      // Notify client about the new invoice
      if (!asDraft) {
        const { data: task } = await supabase
          .from("tasks")
          .select("client_id")
          .eq("id", createTaskId)
          .single();

        if (task) {
          await supabaseAdmin.from("client_notifications").insert({
            user_id: task.client_id,
            task_id: createTaskId,
            title: "Invoice Generated",
            message: `An invoice of \u20A6${invoiceTotal.toLocaleString()} has been generated for your task. Please review and make payment.`,
            type: "invoice",
            is_read: false,
          });
        }

        // Update task status to Invoiced
        await supabase
          .from("tasks")
          .update({ status: "Invoiced" })
          .eq("id", createTaskId);
      }

      // Notify Manager about the new invoice
      await supabaseAdmin.from("notifications").insert({
        title: asDraft ? "Invoice Draft Created" : "Invoice Created",
        description: `Invoice of \u20A6${invoiceTotal.toLocaleString()} ${asDraft ? "drafted" : "issued"} for task #${createTaskId.slice(0, 8)}.`,
        type: "invoice",
        target_role: "Manager",
        is_read: false,
      });

      setShowCreate(false);
      resetCreateForm();
      loadInvoices();
    }
    setCreating(false);
  };

  const resendInvoice = async (inv: InvoiceRow) => {
    setToast({
      message: `Invoice ${inv.id.slice(0, 8).toUpperCase()} resent to ${inv.client?.email || "client"}`,
      variant: "success",
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold" style={{ color: "#2E3192" }}>
          Invoice Management
        </h1>
        <button
          onClick={() => setShowCreate(true)}
          className="px-5 py-2.5 bg-[#2E3192] text-white rounded-xl text-sm font-bold hover:opacity-90"
        >
          + Create Invoice
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <AdminStatsCard
          label="Total Billed"
          value={`\u20A6${stats.total.toLocaleString()}`}
        />
        <AdminStatsCard
          label="Total Paid"
          value={`\u20A6${stats.paid.toLocaleString()}`}
          valueColor="#22c55e"
        />
        <AdminStatsCard
          label="Unpaid"
          value={stats.unpaid}
          valueColor="#f97316"
        />
        <AdminStatsCard
          label="Overdue"
          value={stats.overdue}
          valueColor="#ef4444"
        />
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-50">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input
              type="text"
              placeholder="Search invoice ID, client..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full px-4 py-2 bg-gray-50 border border-gray-100 rounded-lg text-sm focus:outline-none focus:border-[#2E3192]"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 bg-gray-50 border border-gray-100 rounded-lg text-sm focus:outline-none focus:border-[#2E3192]"
            >
              <option value="">All Statuses</option>
              <option value="draft">Draft</option>
              <option value="unpaid">Unpaid</option>
              <option value="pending_payment">Pending Payment</option>
              <option value="overdue">Overdue</option>
              <option value="paid">Paid</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-xs uppercase font-bold border-b border-gray-50">
                <th className="px-6 py-4">Invoice ID</th>
                <th className="px-6 py-4">Client</th>
                <th className="px-6 py-4">Amount</th>
                <th className="px-6 py-4">Date Issued</th>
                <th className="px-6 py-4">Due Date</th>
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
                    No invoices found.
                  </td>
                </tr>
              )}
              {paged.map((inv) => (
                <tr
                  key={inv.id}
                  className="hover:bg-gray-50 transition-colors"
                >
                  <td className="px-6 py-4 font-mono text-xs font-bold">
                    {inv.id.slice(0, 8).toUpperCase()}
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-bold text-gray-900">
                      {inv.client?.full_name || "\u2014"}
                    </div>
                    <div className="text-xs text-gray-400">
                      {inv.client?.email || ""}
                    </div>
                  </td>
                  <td className="px-6 py-4 font-bold">
                    &#8358;{inv.amount?.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 text-gray-600 text-xs">
                    {new Date(inv.issued_at).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 text-gray-600 text-xs">
                    {inv.due_date
                      ? new Date(inv.due_date).toLocaleDateString()
                      : "\u2014"}
                  </td>
                  <td className="px-6 py-4">
                    <StatusBadge status={inv.status} />
                  </td>
                  <td className="px-6 py-4 text-right space-x-2">
                    <button
                      onClick={() => setViewInvoice(inv)}
                      className="px-4 py-2 bg-white border border-gray-200 text-gray-600 rounded-lg text-xs font-bold hover:bg-gray-50"
                    >
                      View
                    </button>
                    {inv.status === "unpaid" && (
                      <button
                        onClick={() => resendInvoice(inv)}
                        className="px-4 py-2 bg-blue-50 text-[#2E3192] rounded-lg text-xs font-bold hover:bg-blue-100"
                      >
                        Resend
                      </button>
                    )}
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

      {/* Create Invoice Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/40 z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-50 flex items-center justify-between sticky top-0 bg-white rounded-t-3xl z-10">
              <h2
                className="text-lg font-bold"
                style={{ color: "#2E3192" }}
              >
                Create Invoice
              </h2>
              <button
                onClick={() => setShowCreate(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                &#10005;
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-2">
                  Task ID
                </label>
                <input
                  type="text"
                  value={createTaskId}
                  onChange={(e) => setCreateTaskId(e.target.value)}
                  placeholder="Enter task ID"
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm focus:outline-none focus:border-[#2E3192]"
                />
              </div>

              {/* Line Items */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="text-xs font-bold text-gray-500 uppercase">
                    Line Items
                  </label>
                  <button
                    onClick={addLineItem}
                    className="text-xs font-bold text-[#2E3192] hover:underline"
                  >
                    + Add Item
                  </button>
                </div>
                <div className="space-y-2">
                  {lineItems.map((item, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-12 gap-2 items-center"
                    >
                      <input
                        type="text"
                        value={item.description}
                        onChange={(e) =>
                          updateLineItem(idx, "description", e.target.value)
                        }
                        placeholder="Description"
                        className="col-span-5 px-3 py-2 bg-gray-50 border border-gray-100 rounded-lg text-sm focus:outline-none focus:border-[#2E3192]"
                      />
                      <input
                        type="number"
                        value={item.qty}
                        onChange={(e) =>
                          updateLineItem(
                            idx,
                            "qty",
                            parseInt(e.target.value) || 0
                          )
                        }
                        min="1"
                        className="col-span-2 px-3 py-2 bg-gray-50 border border-gray-100 rounded-lg text-sm focus:outline-none focus:border-[#2E3192]"
                      />
                      <input
                        type="number"
                        value={item.price}
                        onChange={(e) =>
                          updateLineItem(
                            idx,
                            "price",
                            parseFloat(e.target.value) || 0
                          )
                        }
                        min="0"
                        placeholder="Price"
                        className="col-span-3 px-3 py-2 bg-gray-50 border border-gray-100 rounded-lg text-sm focus:outline-none focus:border-[#2E3192]"
                      />
                      <div className="col-span-1 text-right font-bold text-xs text-gray-600">
                        &#8358;{(item.qty * item.price).toLocaleString()}
                      </div>
                      {lineItems.length > 1 && (
                        <button
                          onClick={() => removeLineItem(idx)}
                          className="col-span-1 text-red-400 hover:text-red-600 text-xs"
                        >
                          &#10005;
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Tax */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-2">
                    Tax Rate (%)
                  </label>
                  <input
                    type="number"
                    value={taxRate}
                    onChange={(e) =>
                      setTaxRate(parseFloat(e.target.value) || 0)
                    }
                    min="0"
                    max="100"
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm focus:outline-none focus:border-[#2E3192]"
                  />
                </div>
              </div>

              {/* Admin Note */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-2">
                  Admin Note (visible to client)
                </label>
                <textarea
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  placeholder="e.g. Includes full day attendance and photo report..."
                  rows={2}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm focus:outline-none focus:border-[#2E3192]"
                />
              </div>

              {/* Summary */}
              <div className="bg-gray-50 rounded-xl p-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Subtotal</span>
                  <span className="font-bold">
                    &#8358;{subtotal.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Tax ({taxRate}%)</span>
                  <span className="font-bold">
                    &#8358;{taxAmount.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-sm border-t border-gray-200 pt-2">
                  <span className="font-bold text-gray-900">Total</span>
                  <span
                    className="text-xl font-black"
                    style={{ color: "#2E3192" }}
                  >
                    &#8358;
                    {invoiceTotal.toLocaleString("en-NG", {
                      minimumFractionDigits: 2,
                    })}
                  </span>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => { setShowCreate(false); resetCreateForm(); }}
                  className="px-4 py-3 border border-gray-200 text-gray-600 rounded-xl font-bold text-sm"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleCreateInvoice(true)}
                  disabled={creating || invoiceTotal <= 0}
                  className="flex-1 px-4 py-3 bg-gray-100 text-gray-700 rounded-xl font-bold text-sm hover:bg-gray-200 disabled:opacity-40"
                >
                  Save Draft
                </button>
                <button
                  onClick={() => handleCreateInvoice(false)}
                  disabled={creating || invoiceTotal <= 0}
                  className="flex-1 px-4 py-3 bg-[#2E3192] text-white rounded-xl font-bold text-sm hover:opacity-90 disabled:opacity-40"
                >
                  {creating ? "Creating..." : "Send Invoice"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* View Invoice Modal */}
      {viewInvoice && (
        <div className="fixed inset-0 bg-black/40 z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg">
            <div className="p-6 border-b border-gray-50 flex items-center justify-between">
              <h2
                className="text-lg font-bold"
                style={{ color: "#2E3192" }}
              >
                Invoice Details
              </h2>
              <button
                onClick={() => setViewInvoice(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                &#10005;
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gray-50 rounded-xl p-4">
                  <p className="text-[10px] font-bold text-gray-400 uppercase">
                    Invoice ID
                  </p>
                  <p className="text-sm font-mono font-bold">
                    #{viewInvoice.id.slice(0, 8).toUpperCase()}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-xl p-4">
                  <p className="text-[10px] font-bold text-gray-400 uppercase">
                    Status
                  </p>
                  <StatusBadge status={viewInvoice.status} />
                </div>
                <div className="bg-gray-50 rounded-xl p-4">
                  <p className="text-[10px] font-bold text-gray-400 uppercase">
                    Client
                  </p>
                  <p className="text-sm font-bold">
                    {viewInvoice.client?.full_name || "\u2014"}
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
                    &#8358;{viewInvoice.amount?.toLocaleString()}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-xl p-4">
                  <p className="text-[10px] font-bold text-gray-400 uppercase">
                    Issued
                  </p>
                  <p className="text-sm font-bold">
                    {new Date(viewInvoice.issued_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-xl p-4">
                  <p className="text-[10px] font-bold text-gray-400 uppercase">
                    Due Date
                  </p>
                  <p className="text-sm font-bold">
                    {viewInvoice.due_date
                      ? new Date(viewInvoice.due_date).toLocaleDateString()
                      : "\u2014"}
                  </p>
                </div>
              </div>
            </div>
            <div className="p-4 border-t border-gray-100 flex justify-end">
              <button
                onClick={() => setViewInvoice(null)}
                className="px-6 py-2.5 text-gray-500 font-bold text-sm"
              >
                Close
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

export default InvoiceManagement;
