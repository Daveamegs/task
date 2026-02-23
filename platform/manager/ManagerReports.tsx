import React, { useEffect, useState, useMemo } from "react";
import { supabase, supabaseAdmin } from "../../lib/supabase";
import StatusBadge from "../components/StatusBadge";
import Pagination from "../components/Pagination";

/** Resolve a storage path to a downloadable public URL */
const resolveFileUrl = (path: string): string => {
  if (path.startsWith("http")) return path;
  const { data } = supabase.storage.from("payment-proofs").getPublicUrl(path);
  return data?.publicUrl || path;
};

const extractFilename = (path: string): string => {
  const parts = path.split("/");
  const raw = parts[parts.length - 1] || "file";
  return raw.replace(/^\d+_/, "");
};

interface ReportRow {
  id: string;
  task_id: string;
  service_type: string;
  location: string;
  task_status: string;
  content: string;
  file_urls: string[] | null;
  agent_name: string;
  created_at: string;
}

const PAGE_SIZE = 10;

const ManagerReports: React.FC = () => {
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [viewReport, setViewReport] = useState<ReportRow | null>(null);

  useEffect(() => {
    const loadReports = async () => {
      setLoading(true);
      const { data, error } = await supabaseAdmin
        .from("reports")
        .select(`
          id, task_id, content, file_urls, created_at,
          tasks: task_id ( service_type, location, status )
        `)
        .order("created_at", { ascending: false });

      if (error) { console.error(error); setLoading(false); return; }

      // Get agent names via task_assignments
      const taskIds = [...new Set((data || []).map((r: any) => r.task_id).filter(Boolean))];
      let agentMap: Record<string, string> = {};
      if (taskIds.length > 0) {
        const { data: assignments } = await supabaseAdmin
          .from("task_assignments")
          .select("task_id, agent:agent_id ( full_name )")
          .in("task_id", taskIds);
        (assignments || []).forEach((a: any) => {
          agentMap[a.task_id] = a.agent?.full_name || "Unknown";
        });
      }

      const rows: ReportRow[] = (data || []).map((r: any) => ({
        id: r.id,
        task_id: r.task_id,
        service_type: r.tasks?.service_type || "\u2014",
        location: r.tasks?.location || "Not Set",
        task_status: r.tasks?.status || "Unknown",
        content: r.content || "",
        file_urls: r.file_urls,
        agent_name: agentMap[r.task_id] || "Unknown",
        created_at: r.created_at,
      }));

      setReports(rows);
      setLoading(false);
    };

    loadReports();
  }, []);

  useEffect(() => { setPage(1); }, [search]);

  const filtered = useMemo(() => {
    if (!search) return reports;
    const term = search.toLowerCase();
    return reports.filter(
      (r) =>
        r.service_type.toLowerCase().includes(term) ||
        r.location.toLowerCase().includes(term) ||
        r.agent_name.toLowerCase().includes(term) ||
        r.content.toLowerCase().includes(term)
    );
  }, [reports, search]);

  const paged = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  const stats = useMemo(() => ({
    total: reports.length,
    withFiles: reports.filter((r) => r.file_urls && r.file_urls.length > 0).length,
    totalFiles: reports.reduce((s, r) => s + (r.file_urls?.length || 0), 0),
  }), [reports]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold" style={{ color: "#2E3192" }}>Reports</h1>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-gray-100">
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Total Reports</p>
          <p className="text-2xl font-black" style={{ color: "#2E3192" }}>{stats.total}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-gray-100">
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">With Attachments</p>
          <p className="text-2xl font-black text-green-600">{stats.withFiles}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-gray-100">
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Total Files</p>
          <p className="text-2xl font-black text-orange-600">{stats.totalFiles}</p>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-50">
          <input
            type="text"
            placeholder="Search reports..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full max-w-md px-4 py-2 bg-gray-50 border border-gray-100 rounded-lg text-sm focus:outline-none focus:border-[#2E3192]"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-xs uppercase font-bold border-b border-gray-50">
                <th className="px-6 py-4">Task</th>
                <th className="px-6 py-4">Agent</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Files</th>
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-sm">
              {loading && (
                <tr><td colSpan={6} className="px-6 py-8 text-center text-gray-400">Loading...</td></tr>
              )}
              {!loading && paged.length === 0 && (
                <tr><td colSpan={6} className="px-6 py-8 text-center text-gray-400">No reports found.</td></tr>
              )}
              {paged.map((report) => (
                <tr key={report.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="font-bold text-gray-900">{report.service_type}</div>
                    <div className="text-xs text-gray-400">{report.location}</div>
                  </td>
                  <td className="px-6 py-4 text-gray-600">{report.agent_name}</td>
                  <td className="px-6 py-4"><StatusBadge status={report.task_status} /></td>
                  <td className="px-6 py-4 font-bold">{report.file_urls?.length || 0}</td>
                  <td className="px-6 py-4 text-xs text-gray-400">
                    {new Date(report.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => setViewReport(report)}
                      className="px-4 py-2 bg-white border border-gray-200 text-gray-600 rounded-lg text-xs font-bold hover:bg-gray-50"
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Pagination currentPage={page} totalItems={filtered.length} pageSize={PAGE_SIZE} onPageChange={setPage} />
      </div>

      {/* Report Detail Modal */}
      {viewReport && (
        <div className="fixed inset-0 bg-black/40 z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[85vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-50 flex items-center justify-between sticky top-0 bg-white rounded-t-3xl z-10">
              <h2 className="text-lg font-bold" style={{ color: "#2E3192" }}>
                Report: {viewReport.service_type}
              </h2>
              <button onClick={() => setViewReport(null)} className="text-gray-400 hover:text-gray-600">
                &#10005;
              </button>
            </div>
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gray-50 rounded-xl p-4">
                  <p className="text-[10px] font-bold text-gray-400 uppercase">Agent</p>
                  <p className="text-sm font-bold text-gray-800">{viewReport.agent_name}</p>
                </div>
                <div className="bg-gray-50 rounded-xl p-4">
                  <p className="text-[10px] font-bold text-gray-400 uppercase">Location</p>
                  <p className="text-sm font-bold text-gray-800">{viewReport.location}</p>
                </div>
              </div>
              <div>
                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Report Content</h4>
                <div className="bg-gray-50 rounded-xl p-4 text-sm text-gray-700 whitespace-pre-wrap">
                  {viewReport.content || "No content provided."}
                </div>
              </div>
              {viewReport.file_urls && viewReport.file_urls.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">
                    Attachments ({viewReport.file_urls.length})
                  </h4>
                  {/* Image previews */}
                  <div className="grid grid-cols-2 gap-3 mb-3">
                    {viewReport.file_urls
                      .filter((f) => f.match(/\.(png|jpg|jpeg|gif|webp)/i))
                      .map((f, i) => (
                        <img
                          key={i}
                          src={resolveFileUrl(f)}
                          alt={`Attachment ${i + 1}`}
                          className="rounded-xl border max-h-48 w-full object-contain cursor-pointer hover:opacity-80"
                          onClick={() => window.open(resolveFileUrl(f), "_blank")}
                        />
                      ))}
                  </div>
                  {/* File list with download */}
                  <div className="space-y-2">
                    {viewReport.file_urls.map((f, i) => {
                      const url = resolveFileUrl(f);
                      const name = extractFilename(f);
                      return (
                        <div
                          key={i}
                          className="flex items-center justify-between p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-lg">
                              {name.match(/\.(png|jpg|jpeg|gif|webp)$/i) ? "\u{1F5BC}" : name.match(/\.pdf$/i) ? "\u{1F4C4}" : "\u{1F4CE}"}
                            </span>
                            <span className="text-sm font-bold text-gray-700 truncate">{name}</span>
                          </div>
                          <a
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            download={name}
                            className="px-3 py-1.5 bg-[#2E3192] text-white rounded-lg text-xs font-bold hover:opacity-90 flex-shrink-0"
                          >
                            Download
                          </a>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManagerReports;
