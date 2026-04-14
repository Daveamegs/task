import React, { useState, useEffect } from "react";
import { supabase, supabaseAdmin } from "../../lib/supabase";
import StatusBadge from "../components/StatusBadge";
import Pagination from "../components/Pagination";
import Toast from "../components/Toast";

interface Ticket {
  id: string;
  user_id: string;
  email: string | null;
  subject: string;
  message: string;
  category: string;
  status: string;
  created_at: string;
  updated_at: string;
  profile?: { full_name: string; email: string } | null;
}

const PAGE_SIZE = 10;

const categoryLabels: Record<string, string> = {
  general: "General",
  billing: "Billing",
  technical: "Technical",
  account: "Account",
  service: "Service",
};

const SupportTickets: React.FC = () => {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "open" | "in_progress" | "closed">("all");
  const [page, setPage] = useState(1);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [replyingId, setReplyingId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [sendingReply, setSendingReply] = useState(false);
  const [toast, setToast] = useState<{ message: string; variant: "success" | "error" } | null>(null);

  const loadTickets = async () => {
    setLoading(true);
    const { data, error } = await supabaseAdmin
      .from("support_tickets")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Support tickets load error:", error.message);
      setTickets([]);
      setLoading(false);
      return;
    }

    // Look up user profiles for each ticket
    const userIds = [...new Set((data || []).map((t: any) => t.user_id).filter(Boolean))];
    let profileMap: Record<string, { full_name: string; email: string }> = {};
    if (userIds.length > 0) {
      const { data: profiles } = await supabaseAdmin
        .from("profiles")
        .select("id, full_name, email")
        .in("id", userIds);
      if (profiles) {
        profiles.forEach((p: any) => { profileMap[p.id] = { full_name: p.full_name, email: p.email }; });
      }
    }

    setTickets((data || []).map((t: any) => ({ ...t, profile: profileMap[t.user_id] || null })));
    setLoading(false);
  };

  useEffect(() => { loadTickets(); }, []);

  const updateStatus = async (id: string, newStatus: string) => {
    setUpdatingId(id);
    await supabaseAdmin.from("support_tickets").update({ status: newStatus, updated_at: new Date().toISOString() }).eq("id", id);
    setTickets((prev) => prev.map((t) => t.id === id ? { ...t, status: newStatus } : t));
    setUpdatingId(null);
  };

  const handleReply = async (ticket: Ticket) => {
    if (!replyText.trim()) return;
    setSendingReply(true);

    const { data: { user } } = await supabase.auth.getUser();

    // Save reply as a client_notification to the ticket submitter
    await supabaseAdmin.from("client_notifications").insert({
      user_id: ticket.user_id,
      title: `Reply to: ${ticket.subject}`,
      message: replyText,
      type: "task_update",
      is_read: false,
    });

    // Auto-mark ticket as in_progress if it was open
    if (ticket.status === "open") {
      await supabaseAdmin.from("support_tickets").update({ status: "in_progress", updated_at: new Date().toISOString() }).eq("id", ticket.id);
      setTickets((prev) => prev.map((t) => t.id === ticket.id ? { ...t, status: "in_progress" } : t));
    }

    setSendingReply(false);
    setReplyText("");
    setReplyingId(null);
    setToast({ message: "Reply sent to " + (ticket.profile?.full_name || ticket.email || "user"), variant: "success" });
    setTimeout(() => setToast(null), 3000);
  };

  const filtered = tickets.filter((t) => filter === "all" || t.status === filter);
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const counts = {
    all: tickets.length,
    open: tickets.filter((t) => t.status === "open").length,
    in_progress: tickets.filter((t) => t.status === "in_progress").length,
    closed: tickets.filter((t) => t.status === "closed").length,
  };

  const timeAgo = (iso: string) => {
    const diff = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  if (loading) return <div className="p-8 text-center text-gray-400">Loading support tickets...</div>;

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-[#2E3192]">Support Tickets</h1>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {(["all", "open", "in_progress", "closed"] as const).map((key) => (
          <button
            key={key}
            onClick={() => { setFilter(key); setPage(1); }}
            className={`p-4 rounded-xl border text-left transition-all ${
              filter === key ? "border-[#2E3192] bg-blue-50/50 shadow-sm" : "border-gray-100 bg-white hover:border-gray-200"
            }`}
          >
            <p className="text-xs font-bold text-gray-400 uppercase">
              {key === "all" ? "All" : key === "in_progress" ? "In Progress" : key.charAt(0).toUpperCase() + key.slice(1)}
            </p>
            <p className={`text-2xl font-black ${filter === key ? "text-[#2E3192]" : "text-gray-900"}`}>
              {counts[key]}
            </p>
          </button>
        ))}
      </div>

      {/* Ticket list */}
      {paged.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center text-gray-400">
          {tickets.length === 0 ? "No support tickets yet." : "No tickets match this filter."}
        </div>
      ) : (
        <div className="space-y-3">
          {paged.map((ticket) => (
            <div
              key={ticket.id}
              className={`bg-white rounded-2xl border shadow-sm overflow-hidden transition-all ${
                ticket.status === "open" ? "border-l-4 border-l-orange-400 border-t border-r border-b border-t-gray-100 border-r-gray-100 border-b-gray-100" : "border-gray-100"
              }`}
            >
              {/* Header row */}
              <div
                className="p-5 flex items-start gap-4 cursor-pointer hover:bg-gray-50/50 transition-colors"
                onClick={() => setExpandedId(expandedId === ticket.id ? null : ticket.id)}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-bold text-gray-400 uppercase">
                      {categoryLabels[ticket.category] || ticket.category}
                    </span>
                    <StatusBadge status={ticket.status} />
                  </div>
                  <h3 className="font-bold text-gray-900 text-sm">{ticket.subject}</h3>
                  <p className="text-xs text-gray-400 mt-1">
                    {ticket.profile?.full_name || ticket.email || "Unknown user"} &middot; {timeAgo(ticket.created_at)}
                  </p>
                </div>
                <svg className={`w-5 h-5 text-gray-400 flex-shrink-0 transition-transform ${expandedId === ticket.id ? "rotate-180" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>

              {/* Expanded content */}
              {expandedId === ticket.id && (
                <div className="px-5 pb-5 border-t border-gray-50">
                  <div className="bg-gray-50 rounded-xl p-4 mt-3 mb-4">
                    <p className="text-sm text-gray-700 whitespace-pre-wrap">{ticket.message}</p>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-gray-400 mb-4">
                    <span>From: {ticket.profile?.email || ticket.email || "—"}</span>
                    <span>&middot;</span>
                    <span>Submitted: {new Date(ticket.created_at).toLocaleString()}</span>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2">
                    {ticket.status === "open" && (
                      <button
                        onClick={() => updateStatus(ticket.id, "in_progress")}
                        disabled={updatingId === ticket.id}
                        className="px-4 py-2 bg-[#2E3192] text-white rounded-lg text-xs font-bold hover:opacity-90 disabled:opacity-50"
                      >
                        {updatingId === ticket.id ? "Updating..." : "Mark In Progress"}
                      </button>
                    )}
                    {(ticket.status === "open" || ticket.status === "in_progress") && (
                      <button
                        onClick={() => updateStatus(ticket.id, "closed")}
                        disabled={updatingId === ticket.id}
                        className="px-4 py-2 bg-green-600 text-white rounded-lg text-xs font-bold hover:opacity-90 disabled:opacity-50"
                      >
                        {updatingId === ticket.id ? "Updating..." : "Close Ticket"}
                      </button>
                    )}
                    {ticket.status === "closed" && (
                      <button
                        onClick={() => updateStatus(ticket.id, "open")}
                        disabled={updatingId === ticket.id}
                        className="px-4 py-2 bg-orange-500 text-white rounded-lg text-xs font-bold hover:opacity-90 disabled:opacity-50"
                      >
                        {updatingId === ticket.id ? "Updating..." : "Reopen"}
                      </button>
                    )}
                    {replyingId !== ticket.id ? (
                      <button
                        onClick={() => { setReplyingId(ticket.id); setReplyText(""); }}
                        className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-xs font-bold hover:bg-gray-200 transition-colors"
                      >
                        Reply
                      </button>
                    ) : null}
                  </div>

                  {/* Inline reply form */}
                  {replyingId === ticket.id && (
                    <div className="mt-4 space-y-3">
                      <textarea
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        rows={3}
                        placeholder="Type your reply..."
                        className="w-full border border-gray-200 p-3 rounded-xl text-sm focus:outline-none focus:border-[#2E3192] focus:ring-2 focus:ring-blue-100 resize-none"
                        autoFocus
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleReply(ticket)}
                          disabled={sendingReply || !replyText.trim()}
                          className="px-4 py-2 bg-[#2E3192] text-white rounded-lg text-xs font-bold hover:opacity-90 disabled:opacity-50"
                        >
                          {sendingReply ? "Sending..." : "Send Reply"}
                        </button>
                        <button
                          onClick={() => { setReplyingId(null); setReplyText(""); }}
                          className="px-4 py-2 bg-gray-100 text-gray-600 rounded-lg text-xs font-bold hover:bg-gray-200"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
      )}

      {toast && <Toast message={toast.message} variant={toast.variant} onDismiss={() => setToast(null)} />}
    </div>
  );
};

export default SupportTickets;
