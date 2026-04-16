import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase, supabaseAdmin } from "../../lib/supabase";
import { ApprovalItem } from "../../types";
import BulkSelectionToolbar from "../components/BulkSelectionToolbar";
import StatusBadge from "../components/StatusBadge";

const getDetailsPath = (item: ApprovalItem): string => {
  if (item.type === "Quote") return "/app/manage-tasks?tab=Submitted";
  if (item.type === "Expense") return "/app/payments";
  if (item.type === "Onboarding") return "/app/manage-tasks?tab=Awaiting Report";
  return "/app/manage-tasks";
};

const ManagerApprovals: React.FC = () => {
  const [approvals, setApprovals] = useState<ApprovalItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const navigate = useNavigate();

  useEffect(() => {
    const fetchApprovals = async () => {
      setLoading(true);
      const { data } = await supabaseAdmin
        .from("approvals")
        .select("*")
        .eq("status", "pending")
        .order("created_at", { ascending: false });

      setApprovals(data || []);
      setLoading(false);
    };
    fetchApprovals();
  }, []);

  const typeIcons: Record<string, string> = {
    Quote: "💰",
    Expense: "🧾",
    Onboarding: "👤",
  };

  // Pre-filter by search + priority (shared across all tabs)
  const baseFiltered = approvals.filter((a) => {
    const matchesSearch =
      !search ||
      a.title.toLowerCase().includes(search.toLowerCase()) ||
      a.description.toLowerCase().includes(search.toLowerCase());
    const matchesPriority =
      priorityFilter === "all" || a.priority === priorityFilter;
    return matchesSearch && matchesPriority;
  });

  // Tab counts reflect current search + priority filters
  const typeCounts = {
    all: baseFiltered.length,
    Quote: baseFiltered.filter((a) => a.type === "Quote").length,
    Expense: baseFiltered.filter((a) => a.type === "Expense").length,
    Onboarding: baseFiltered.filter((a) => a.type === "Onboarding").length,
  };

  const filtered = baseFiltered.filter((a) => {
    return typeFilter === "all" || a.type === typeFilter;
  });

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const handleBulkApprove = async () => {
    const ids = Array.from(selected);
    await supabaseAdmin
      .from("approvals")
      .update({ status: "approved" })
      .in("id", ids);
    setApprovals((prev) => prev.filter((a) => !selected.has(a.id)));
    setSelected(new Set());
  };

  const handleApprove = async (id: string) => {
    await supabaseAdmin.from("approvals").update({ status: "approved" }).eq("id", id);
    setApprovals((prev) => prev.filter((a) => a.id !== id));
  };

  const timeAgo = (iso: string) => {
    const diff = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Pending Approvals</h1>
          <p className="text-sm text-gray-500 mt-1">
            Review and approve quotes, expenses, and onboarding requests
          </p>
        </div>
        {selected.size > 0 && (
          <button
            onClick={handleBulkApprove}
            className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-bold hover:bg-green-700 transition-colors"
          >
            Approve Selected ({selected.size})
          </button>
        )}
      </div>

      {/* Bulk Selection Toolbar */}
      <BulkSelectionToolbar
        selectedCount={selected.size}
        totalCount={filtered.length}
        onSelectAll={() => setSelected(new Set(filtered.map((a) => a.id)))}
        onDeselectAll={() => setSelected(new Set())}
        actions={[
          { label: "Approve Selected", onClick: handleBulkApprove, variant: "primary" },
        ]}
      />

      {/* Search + Priority Filter */}
      <div className="flex flex-wrap gap-3">
        <input
          type="text"
          placeholder="Search approvals..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-grow px-4 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-[#2E3192]/20 focus:border-[#2E3192] outline-none"
        />
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="px-4 py-2 border border-gray-200 rounded-lg text-sm bg-white"
        >
          <option value="all">All Priorities</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>
      </div>

      {/* Type Filter Tabs */}
      <div className="flex gap-2">
        {(["all", "Quote", "Expense", "Onboarding"] as const).map((type) => (
          <button
            key={type}
            onClick={() => setTypeFilter(type)}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors ${
              typeFilter === type
                ? "bg-[#2E3192] text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {type === "all" ? "All Requests" : type}{" "}
            <span className="ml-1 opacity-70">
              ({typeCounts[type as keyof typeof typeCounts]})
            </span>
          </button>
        ))}
      </div>

      {/* Approval Cards */}
      {loading ? (
        <div className="text-center py-12 text-gray-400">Loading approvals...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-4xl mb-3">✅</p>
          <p className="text-gray-500 font-medium">All caught up!</p>
          <p className="text-sm text-gray-400 mt-1">No pending approvals right now.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => (
            <div
              key={item.id}
              onClick={() => navigate(getDetailsPath(item))}
              className={`bg-white rounded-xl border border-gray-100 p-5 hover:shadow-md transition-all cursor-pointer ${
                selected.has(item.id) ? "ring-2 ring-[#2E3192]/30 bg-blue-50/20" : ""
              }`}
            >
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={selected.has(item.id)}
                  onChange={(e) => { e.stopPropagation(); toggleSelect(item.id); }}
                  className="mt-1 accent-[#2E3192] flex-shrink-0"
                />

                <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center text-lg flex-shrink-0">
                  {typeIcons[item.type] || "📋"}
                </div>

                <div className="flex-grow min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <h3 className="text-sm font-bold text-gray-800 truncate">{item.title}</h3>
                    <span className={`px-2 py-0.5 text-[10px] font-bold rounded uppercase flex-shrink-0 ${
                      item.priority === "High"
                        ? "bg-red-100 text-red-600"
                        : item.priority === "Medium"
                        ? "bg-yellow-100 text-yellow-700"
                        : "bg-gray-100 text-gray-500"
                    }`}>
                      {item.priority}
                    </span>
                    <span className="flex-shrink-0">
                      <StatusBadge status={item.type} />
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 truncate">{item.description}</p>
                  <div className="flex items-center gap-3 mt-2 text-[10px] text-gray-400">
                    {item.amount != null && (
                      <span className="font-bold text-gray-700">
                        &#8358;{item.amount.toLocaleString()}
                      </span>
                    )}
                    <span>{timeAgo(item.created_at)}</span>
                    <span className="text-gray-300">ID: {item.id.slice(0, 8).toUpperCase()}</span>
                  </div>
                </div>

                <div className="flex gap-2 flex-shrink-0 ml-2">
                  <button
                    onClick={(e) => { e.stopPropagation(); handleApprove(item.id); }}
                    className="px-3 py-1.5 bg-green-600 text-white rounded-lg text-xs font-bold hover:bg-green-700 transition-colors"
                  >
                    Approve
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); navigate(getDetailsPath(item)); }}
                    className="px-3 py-1.5 bg-[#2E3192] text-white rounded-lg text-xs font-bold hover:bg-[#252780] transition-colors"
                  >
                    {item.type === "Quote" ? "Create Quote" : item.type === "Expense" ? "Verify" : "Review"}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ManagerApprovals;
