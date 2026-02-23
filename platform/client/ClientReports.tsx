import React, { useState, useEffect } from "react";
import { supabase, supabaseAdmin } from "../../lib/supabase";

/** Resolve a storage path to a downloadable public URL */
const resolveFileUrl = (path: string): string => {
  if (path.startsWith("http")) return path;
  const { data } = supabase.storage.from("payment-proofs").getPublicUrl(path);
  return data?.publicUrl || path;
};

/** Extract a human-readable filename from a storage path */
const extractFilename = (path: string): string => {
  const parts = path.split("/");
  const raw = parts[parts.length - 1] || "file";
  // Strip leading timestamp prefix like "1771824639515_"
  return raw.replace(/^\d+_/, "");
};

interface ReportRow {
  id: string;
  task_id: string;
  content: string;
  file_urls: string[] | null;
  created_at: string;
  task?: { service_type: string; location: string; status: string };
}

const ClientReports: React.FC = () => {
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabaseAdmin
        .from("reports")
        .select("id, task_id, content, file_urls, created_at, task:tasks!inner(service_type, location, status, client_id)")
        .eq("task.client_id", user.id)
        .order("created_at", { ascending: false });

      if (data) {
        const mapped = data.map((r: any) => ({
          ...r,
          task: Array.isArray(r.task) ? r.task[0] : r.task,
        }));
        setReports(mapped);
      }
      setLoading(false);
    };
    load();
  }, []);

  if (loading) return <div className="p-8 text-center text-gray-400">Loading reports...</div>;

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-[#2E3192]">Download Reports</h1>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <p className="text-xs font-bold text-gray-400 uppercase mb-1">Total Reports</p>
          <p className="text-3xl font-black text-[#2E3192]">{reports.length}</p>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <p className="text-xs font-bold text-gray-400 uppercase mb-1">With Attachments</p>
          <p className="text-3xl font-black text-green-600">
            {reports.filter((r) => r.file_urls && r.file_urls.length > 0).length}
          </p>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <p className="text-xs font-bold text-gray-400 uppercase mb-1">Total Files</p>
          <p className="text-3xl font-black text-orange-500">
            {reports.reduce((sum, r) => sum + (r.file_urls?.length || 0), 0)}
          </p>
        </div>
      </div>

      {/* Reports Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-50">
          <h3 className="font-bold text-[#2E3192]">Report History</h3>
        </div>

        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-50 text-xs font-bold text-gray-400 uppercase">
              <th className="text-left p-4">Task & Service</th>
              <th className="text-left p-4">Completed</th>
              <th className="text-left p-4">Files</th>
              <th className="text-center p-4">Status</th>
              <th className="text-right p-4">Action</th>
            </tr>
          </thead>
          <tbody>
            {reports.map((report) => (
              <tr key={report.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                <td className="p-4">
                  <p className="text-sm font-bold text-gray-900">{report.task?.service_type || "—"}</p>
                  <p className="text-xs text-gray-400">
                    #{report.task_id.slice(0, 8)} — {report.task?.location || ""}
                  </p>
                </td>
                <td className="p-4 text-xs text-gray-500">
                  {new Date(report.created_at).toLocaleDateString("en-US", {
                    month: "short", day: "numeric", year: "numeric",
                  })}
                </td>
                <td className="p-4">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm">&#128206;</span>
                    <div>
                      <span className="text-xs font-bold text-gray-600">
                        {report.file_urls?.length || 0} File{(report.file_urls?.length || 0) !== 1 ? "s" : ""}
                      </span>
                      {report.file_urls && report.file_urls.length > 0 && (
                        <p className="text-[10px] text-gray-400">
                          ~{(report.file_urls.length * 250).toLocaleString()} KB
                        </p>
                      )}
                    </div>
                  </div>
                </td>
                <td className="p-4 text-center">
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-green-50 text-green-600">
                    {report.task?.status || "Completed"}
                  </span>
                </td>
                <td className="p-4 text-right">
                  <div className="flex items-center justify-end gap-2">
                    {report.file_urls && report.file_urls.length > 0 && (
                      <>
                        <button
                          onClick={() => setPreviewUrl(resolveFileUrl(report.file_urls![0]))}
                          className="px-3 py-1.5 bg-gray-100 text-gray-600 rounded-lg text-xs font-bold hover:bg-gray-200 transition-all"
                          title="Preview"
                        >
                          &#128065; Preview
                        </button>
                        <a
                          href={resolveFileUrl(report.file_urls[0])}
                          target="_blank"
                          rel="noopener noreferrer"
                          download={extractFilename(report.file_urls[0])}
                          className="px-3 py-1.5 bg-[#2E3192] text-white rounded-lg text-xs font-bold hover:opacity-90 transition-all"
                        >
                          Download
                        </a>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {reports.length === 0 && (
          <div className="p-12 text-center text-gray-400">
            <p className="text-3xl mb-2">&#128196;</p>
            <p className="font-bold">No reports available yet</p>
            <p className="text-xs">Reports will appear here when your tasks are completed</p>
          </div>
        )}
      </div>

      {/* Preview / Download Modal */}
      {previewUrl && (() => {
        const currentReport = reports.find((r) =>
          r.file_urls?.some((f) => resolveFileUrl(f) === previewUrl)
        );
        return (
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-8"
            onClick={() => setPreviewUrl(null)}
          >
            <div
              className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-4 border-b border-gray-100 flex justify-between items-center">
                <h3 className="font-bold text-[#2E3192]">File Preview</h3>
                <div className="flex items-center gap-3">
                  <a
                    href={previewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 bg-[#2E3192] text-white rounded-lg text-xs font-bold hover:opacity-90"
                  >
                    Open in New Tab
                  </a>
                  <button
                    onClick={() => setPreviewUrl(null)}
                    className="text-gray-400 hover:text-red-500 text-lg"
                  >
                    &#10005;
                  </button>
                </div>
              </div>
              <div className="flex-1 overflow-auto p-4 space-y-4 bg-gray-50">
                {/* Preview */}
                <div className="flex items-center justify-center">
                  {previewUrl.match(/\.(png|jpg|jpeg|gif|webp)/i) ? (
                    <img src={previewUrl} alt="Preview" className="max-w-full max-h-[50vh] object-contain rounded-lg" />
                  ) : previewUrl.match(/\.pdf/i) ? (
                    <iframe src={previewUrl} className="w-full h-[50vh] rounded-lg border" title="PDF Preview" />
                  ) : (
                    <div className="text-center py-8 text-gray-400">
                      <p className="text-3xl mb-2">&#128196;</p>
                      <p className="font-bold">Preview not available for this file type</p>
                      <p className="text-xs mt-1">Use "Open in New Tab" to view</p>
                    </div>
                  )}
                </div>

                {/* All files list */}
                {currentReport?.file_urls && currentReport.file_urls.length > 0 && (
                  <div className="bg-white rounded-xl p-4 border border-gray-100">
                    <p className="text-xs font-bold text-gray-400 uppercase mb-3">
                      All Attachments ({currentReport.file_urls.length})
                    </p>
                    <div className="space-y-2">
                      {currentReport.file_urls.map((f, i) => {
                        const url = resolveFileUrl(f);
                        const name = extractFilename(f);
                        return (
                          <div key={i} className="flex items-center justify-between p-2 rounded-lg hover:bg-gray-50">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-lg flex-shrink-0">
                                {name.match(/\.(png|jpg|jpeg|gif|webp)$/i) ? "\u{1F5BC}" : name.match(/\.pdf$/i) ? "\u{1F4C4}" : "\u{1F4CE}"}
                              </span>
                              <span className="text-sm text-gray-700 truncate">{name}</span>
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0">
                              <button
                                onClick={() => setPreviewUrl(url)}
                                className="px-2 py-1 text-xs text-gray-500 hover:text-[#2E3192] font-bold"
                              >
                                Preview
                              </button>
                              <a
                                href={url}
                                target="_blank"
                                rel="noopener noreferrer"
                                download={name}
                                className="px-2 py-1 text-xs text-white bg-[#2E3192] rounded-lg font-bold hover:opacity-90"
                              >
                                Download
                              </a>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};

export default ClientReports;
