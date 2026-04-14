import React, { useEffect, useState, useMemo } from "react";
import { supabaseAdmin } from "../../lib/supabase";
import Pagination from "../components/Pagination";

interface AuditLog {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string;
  created_at: string;
  profiles: { full_name: string; email: string } | null;
}

const actionColors: Record<string, { bg: string; text: string }> = {
  Login: { bg: "bg-blue-100", text: "text-blue-700" },
  Logout: { bg: "bg-blue-50", text: "text-blue-500" },
  Create: { bg: "bg-green-100", text: "text-green-700" },
  Update: { bg: "bg-yellow-100", text: "text-yellow-700" },
  Delete: { bg: "bg-red-100", text: "text-red-700" },
  Assign: { bg: "bg-purple-100", text: "text-purple-700" },
  Approve: { bg: "bg-emerald-100", text: "text-emerald-700" },
  Reject: { bg: "bg-orange-100", text: "text-orange-700" },
};

const PAGE_SIZE = 15;

const AuditLogs: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const loadLogs = async () => {
      setLoading(true);
      const { data, error } = await supabaseAdmin
        .from("audit_logs")
        .select(
          `id, action, entity_type, entity_id, created_at,
          profiles: user_id ( full_name, email )`
        )
        .order("created_at", { ascending: false })
        .limit(500);

      if (error) console.error(error);
      setLogs((data as any[] || []).map((d: any) => ({
        ...d,
        profiles: Array.isArray(d.profiles) ? d.profiles[0] || null : d.profiles,
      })));
      setLoading(false);
    };

    loadLogs();
  }, []);

  useEffect(() => {
    setPage(1);
  }, [search, actionFilter, dateFrom, dateTo]);

  const actionTypes = useMemo(() => {
    const set = new Set(logs.map((l) => l.action));
    return Array.from(set).sort();
  }, [logs]);

  const filtered = useMemo(() => {
    return logs.filter((log) => {
      const matchSearch =
        !search ||
        log.profiles?.full_name?.toLowerCase().includes(search.toLowerCase()) ||
        log.profiles?.email?.toLowerCase().includes(search.toLowerCase()) ||
        log.entity_type?.toLowerCase().includes(search.toLowerCase()) ||
        log.entity_id?.toLowerCase().includes(search.toLowerCase());

      const matchAction = !actionFilter || log.action === actionFilter;

      let matchDate = true;
      if (dateFrom) {
        matchDate = new Date(log.created_at) >= new Date(dateFrom);
      }
      if (dateTo && matchDate) {
        const to = new Date(dateTo);
        to.setDate(to.getDate() + 1);
        matchDate = new Date(log.created_at) < to;
      }

      return matchSearch && matchAction && matchDate;
    });
  }, [logs, search, actionFilter, dateFrom, dateTo]);

  const paged = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  const getActionStyle = (action: string) => {
    return actionColors[action] || { bg: "bg-gray-100", text: "text-gray-600" };
  };

  const timeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days < 7) return `${days}d ago`;
    return new Date(dateStr).toLocaleDateString();
  };

  const exportCSV = () => {
    const headers = ["User", "Email", "Action", "Entity Type", "Entity ID", "Date"];
    const rows = filtered.map((l) =>
      `"${l.profiles?.full_name || "System"}","${l.profiles?.email || ""}","${l.action}","${l.entity_type}","${l.entity_id}","${new Date(l.created_at).toLocaleString()}"`
    );
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "audit-logs.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold" style={{ color: "#2E3192" }}>
          Audit Logs
        </h1>
        <button
          onClick={exportCSV}
          className="px-5 py-2.5 bg-[#2E3192] text-white rounded-xl text-sm font-bold hover:opacity-90"
        >
          Export CSV
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-gray-100">
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">
            Total Entries
          </p>
          <p className="text-2xl font-black" style={{ color: "#2E3192" }}>
            {logs.length}
          </p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-gray-100">
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">
            Today
          </p>
          <p className="text-2xl font-black text-green-600">
            {logs.filter((l) => new Date(l.created_at).toDateString() === new Date().toDateString()).length}
          </p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-gray-100">
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">
            Unique Users
          </p>
          <p className="text-2xl font-black" style={{ color: "#2E3192" }}>
            {new Set(logs.map((l) => l.profiles?.email).filter(Boolean)).size}
          </p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-gray-100">
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">
            Filtered Results
          </p>
          <p className="text-2xl font-black text-orange-600">{filtered.length}</p>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        {/* Filters */}
        <div className="p-6 border-b border-gray-50">
          <div className="flex flex-wrap items-center gap-4">
            <input
              type="text"
              placeholder="Search by user, email, or entity..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex-1 min-w-[200px] px-4 py-2 bg-gray-50 border border-gray-100 rounded-lg text-sm focus:outline-none focus:border-[#2E3192]"
            />
            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="px-4 py-2 bg-gray-50 border border-gray-100 rounded-lg text-sm focus:outline-none focus:border-[#2E3192]"
            >
              <option value="">All Actions</option>
              {actionTypes.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="px-3 py-2 bg-gray-50 border border-gray-100 rounded-lg text-sm focus:outline-none focus:border-[#2E3192]"
              />
              <span className="text-xs text-gray-400">to</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="px-3 py-2 bg-gray-50 border border-gray-100 rounded-lg text-sm focus:outline-none focus:border-[#2E3192]"
              />
            </div>
            {(search || actionFilter || dateFrom || dateTo) && (
              <button
                onClick={() => {
                  setSearch("");
                  setActionFilter("");
                  setDateFrom("");
                  setDateTo("");
                }}
                className="px-3 py-2 text-xs font-bold text-gray-500 hover:text-gray-700"
              >
                Clear Filters
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-xs uppercase font-bold border-b border-gray-50">
                <th className="px-6 py-4">User</th>
                <th className="px-6 py-4">Action</th>
                <th className="px-6 py-4">Entity Type</th>
                <th className="px-6 py-4">Entity ID</th>
                <th className="px-6 py-4">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-sm">
              {loading && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-8 text-center text-gray-400"
                  >
                    Loading...
                  </td>
                </tr>
              )}
              {!loading && paged.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-8 text-center text-gray-400"
                  >
                    No logs found.
                  </td>
                </tr>
              )}
              {paged.map((log) => {
                const style = getActionStyle(log.action);
                return (
                  <tr
                    key={log.id}
                    className="hover:bg-gray-50 transition-colors"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-xs font-bold"
                          style={{ color: "#2E3192" }}
                        >
                          {log.profiles?.full_name?.[0] || "S"}
                        </div>
                        <div>
                          <div className="font-bold text-gray-900">
                            {log.profiles?.full_name || "System"}
                          </div>
                          <div className="text-xs text-gray-400">
                            {log.profiles?.email || ""}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-3 py-1 rounded text-[10px] font-bold uppercase ${style.bg} ${style.text}`}
                      >
                        {log.action}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-gray-600">
                      {log.entity_type}
                    </td>
                    <td className="px-6 py-4 font-mono text-xs text-gray-500">
                      {log.entity_id?.slice(0, 8) || "\u2014"}
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-xs text-gray-600">
                        {timeAgo(log.created_at)}
                      </div>
                      <div className="text-[10px] text-gray-400">
                        {new Date(log.created_at).toLocaleString()}
                      </div>
                    </td>
                  </tr>
                );
              })}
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
    </div>
  );
};

export default AuditLogs;
