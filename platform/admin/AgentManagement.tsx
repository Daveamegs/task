import React, { useEffect, useState, useMemo } from "react";
import { supabase, supabaseAdmin } from "../../lib/supabase";
import AdminStatsCard from "../components/AdminStatsCard";
import StatusBadge from "../components/StatusBadge";
import Pagination from "../components/Pagination";

interface AgentRow {
  id: string;
  full_name: string;
  email: string;
  location: string;
  status: string;
  active_tasks: number;
  completed_tasks: number;
  rating: number;
}

interface AgentDoc {
  id: string;
  document_type: string;
  document_name: string;
  file_url: string;
  status: "pending" | "verified" | "rejected";
  rejection_reason: string | null;
  uploaded_at: string;
}

const DOC_TYPE_LABELS: Record<string, string> = {
  national_id: "National ID Card",
  passport: "International Passport",
  driving_license: "Driver's License",
  certificate: "Professional Certificate",
  utility_bill: "Utility Bill",
  other: "Other Document",
};

const PAGE_SIZE = 10;

const AgentManagement: React.FC = () => {
  const [agents, setAgents] = useState<AgentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  // Detail modal
  const [viewAgent, setViewAgent] = useState<AgentRow | null>(null);
  const [agentTasks, setAgentTasks] = useState<any[]>([]);
  const [modalTab, setModalTab] = useState<"tasks" | "documents">("tasks");
  const [agentDocs, setAgentDocs] = useState<AgentDoc[]>([]);
  const [docsLoading, setDocsLoading] = useState(false);
  const [rejectingDocId, setRejectingDocId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [docActionLoading, setDocActionLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadAgents = async () => {
    setLoading(true);
    const { data, error } = await supabaseAdmin
      .from("profiles")
      .select("id, full_name, email, role")
      .eq("role", "Agent");

    if (error) console.error(error);

    const agentList: AgentRow[] = (data || []).map((a: any) => ({
      id: a.id,
      full_name: a.full_name || "\u2014",
      email: a.email || "",
      location: a.location || "Not Set",
      status: a.status || "available",
      active_tasks: 0,
      completed_tasks: 0,
      rating: 0,
    }));

    if (agentList.length > 0) {
      const { data: assignments } = await supabaseAdmin
        .from("task_assignments")
        .select("agent_id, tasks:task_id ( status )")
        .in("agent_id", agentList.map((a) => a.id));

      if (assignments) {
        const activeCounts: Record<string, number> = {};
        const completedCounts: Record<string, number> = {};
        assignments.forEach((a: any) => {
          const status = a.tasks?.status;
          if (["Assigned", "In Progress"].includes(status)) {
            activeCounts[a.agent_id] = (activeCounts[a.agent_id] || 0) + 1;
          }
          if (status === "Completed") {
            completedCounts[a.agent_id] = (completedCounts[a.agent_id] || 0) + 1;
          }
        });
        agentList.forEach((a) => {
          a.active_tasks = activeCounts[a.id] || 0;
          a.completed_tasks = completedCounts[a.id] || 0;
        });
      }
    }

    setAgents(agentList);
    setLoading(false);
  };

  useEffect(() => {
    loadAgents();
  }, []);

  useEffect(() => {
    setPage(1);
  }, [search]);

  const filtered = useMemo(() => {
    if (!search) return agents;
    const term = search.toLowerCase();
    return agents.filter(
      (a) =>
        a.full_name.toLowerCase().includes(term) ||
        a.email.toLowerCase().includes(term) ||
        a.location.toLowerCase().includes(term)
    );
  }, [agents, search]);

  const paged = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  const stats = useMemo(() => {
    const total = agents.length;
    const available = agents.filter((a) => a.status === "available").length;
    return { total, available };
  }, [agents]);

  const topPerformer = useMemo(() => {
    if (agents.length === 0) return null;
    return agents.reduce((best, a) =>
      a.completed_tasks > best.completed_tasks ? a : best
    );
  }, [agents]);

  const openAgentDetail = async (agent: AgentRow) => {
    setViewAgent(agent);
    setModalTab("tasks");
    setRejectingDocId(null);
    setRejectReason("");
    // Pre-load docs so the pending badge count shows immediately
    loadAgentDocs(agent.id);

    const { data: assignments } = await supabaseAdmin
      .from("task_assignments")
      .select("task_id")
      .eq("agent_id", agent.id);

    if (assignments && assignments.length > 0) {
      const taskIds = assignments.map((a: any) => a.task_id);
      const { data } = await supabaseAdmin
        .from("tasks")
        .select("id, service_type, status, location, created_at")
        .in("id", taskIds)
        .order("created_at", { ascending: false })
        .limit(10);
      setAgentTasks(data || []);
    } else {
      setAgentTasks([]);
    }
  };

  const loadAgentDocs = async (agentId: string) => {
    setDocsLoading(true);
    const { data, error } = await supabaseAdmin
      .from("agent_documents")
      .select("*")
      .eq("agent_id", agentId)
      .order("uploaded_at", { ascending: false });
    if (!error && data) setAgentDocs(data as AgentDoc[]);
    setDocsLoading(false);
  };

  const handleSwitchTab = (tab: "tasks" | "documents") => {
    setModalTab(tab);
  };

  const handleVerifyDoc = async (docId: string, agentId: string) => {
    setDocActionLoading(true);
    const { error } = await supabaseAdmin
      .from("agent_documents")
      .update({ status: "verified", verified_at: new Date().toISOString(), rejection_reason: null })
      .eq("id", docId);

    if (!error) {
      // Notify agent
      await supabaseAdmin.from("client_notifications").insert({
        user_id: agentId,
        title: "Document Verified ✅",
        message: "Your document has been verified by our admin team. You now have priority task assignments.",
        type: "document",
        is_read: false,
      });
      setToast("Document verified successfully.");
      await loadAgentDocs(agentId);
    } else {
      setToast("Error: " + error.message);
    }
    setDocActionLoading(false);
  };

  const handleRejectDoc = async (docId: string, agentId: string) => {
    if (!rejectReason.trim()) return;
    setDocActionLoading(true);
    const { error } = await supabaseAdmin
      .from("agent_documents")
      .update({ status: "rejected", rejection_reason: rejectReason.trim() })
      .eq("id", docId);

    if (!error) {
      await supabaseAdmin.from("client_notifications").insert({
        user_id: agentId,
        title: "Document Rejected ❌",
        message: `Your document was rejected. Reason: ${rejectReason.trim()}. Please re-upload a valid document.`,
        type: "document",
        is_read: false,
      });
      setToast("Document rejected.");
      setRejectingDocId(null);
      setRejectReason("");
      await loadAgentDocs(agentId);
    } else {
      setToast("Error: " + error.message);
    }
    setDocActionLoading(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold" style={{ color: "#2E3192" }}>
          Agent Management
        </h1>
        <a
          href="/app/users"
          className="px-5 py-2.5 bg-[#2E3192] text-white rounded-xl text-sm font-bold hover:opacity-90"
        >
          + Onboard Agent
        </a>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <AdminStatsCard
          label="Total Agents"
          value={stats.total}
          icon="&#128100;"
        />
        <AdminStatsCard
          label="Available"
          value={stats.available}
          icon="&#9989;"
          valueColor="#22c55e"
        />
        <AdminStatsCard
          label="On Assignment"
          value={stats.total - stats.available}
          icon="&#128221;"
          valueColor="#f97316"
        />
        {topPerformer && topPerformer.completed_tasks > 0 && (
          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
            <h4 className="text-gray-400 text-[10px] font-black uppercase tracking-widest mb-2">
              Top Performer
            </h4>
            <p
              className="text-lg font-black mb-1"
              style={{ color: "#2E3192" }}
            >
              {topPerformer.full_name}
            </p>
            <p className="text-[10px] font-bold text-green-600">
              {topPerformer.completed_tasks} completed tasks
            </p>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-50">
          <input
            type="text"
            placeholder="Search agents by name, email, or location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full max-w-md px-4 py-2 bg-gray-50 border border-gray-100 rounded-lg text-sm focus:outline-none focus:border-[#2E3192]"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-xs uppercase font-bold border-b border-gray-50">
                <th className="px-6 py-4">Agent</th>
                <th className="px-6 py-4">Location</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Active Tasks</th>
                <th className="px-6 py-4">Completed</th>
                <th className="px-6 py-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-sm">
              {loading && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-8 text-center text-gray-400"
                  >
                    Loading...
                  </td>
                </tr>
              )}
              {!loading && paged.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-8 text-center text-gray-400"
                  >
                    No agents found.
                  </td>
                </tr>
              )}
              {paged.map((agent) => (
                <tr
                  key={agent.id}
                  className="hover:bg-gray-50 transition-colors"
                >
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center text-sm font-bold"
                        style={{ color: "#2E3192" }}
                      >
                        {agent.full_name[0]}
                      </div>
                      <div>
                        <div className="font-bold text-gray-900">
                          {agent.full_name}
                        </div>
                        <div className="text-xs text-gray-400">
                          {agent.email}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-gray-600">
                    {agent.location}
                  </td>
                  <td className="px-6 py-4">
                    <StatusBadge status={agent.status} />
                  </td>
                  <td className="px-6 py-4 font-bold">
                    {agent.active_tasks}
                  </td>
                  <td className="px-6 py-4 font-bold text-green-600">
                    {agent.completed_tasks}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => openAgentDetail(agent)}
                      className="px-4 py-2 bg-white border border-gray-200 text-gray-600 rounded-lg text-xs font-bold hover:bg-gray-50"
                    >
                      Manage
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

      {/* Agent Detail Modal */}
      {viewAgent && (
        <div className="fixed inset-0 bg-black/40 z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[85vh] overflow-y-auto">
            {/* Header */}
            <div className="p-6 border-b border-gray-50 flex items-center justify-between sticky top-0 bg-white rounded-t-3xl z-10">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center text-lg font-bold" style={{ color: "#2E3192" }}>
                  {viewAgent.full_name[0]}
                </div>
                <div>
                  <h2 className="text-lg font-bold" style={{ color: "#2E3192" }}>{viewAgent.full_name}</h2>
                  <p className="text-xs text-gray-400">{viewAgent.email}</p>
                </div>
              </div>
              <button onClick={() => setViewAgent(null)} className="text-gray-400 hover:text-gray-600">&#10005;</button>
            </div>

            <div className="p-6 space-y-6">
              {/* Stats */}
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-gray-50 rounded-xl p-4 text-center">
                  <p className="text-[10px] font-bold text-gray-400 uppercase">Location</p>
                  <p className="text-sm font-bold text-gray-800">{viewAgent.location}</p>
                </div>
                <div className="bg-gray-50 rounded-xl p-4 text-center">
                  <p className="text-[10px] font-bold text-gray-400 uppercase">Active Tasks</p>
                  <p className="text-lg font-black text-orange-600">{viewAgent.active_tasks}</p>
                </div>
                <div className="bg-gray-50 rounded-xl p-4 text-center">
                  <p className="text-[10px] font-bold text-gray-400 uppercase">Completed</p>
                  <p className="text-lg font-black text-green-600">{viewAgent.completed_tasks}</p>
                </div>
              </div>

              {/* Tabs */}
              <div className="flex border-b border-gray-100">
                <button
                  onClick={() => handleSwitchTab("tasks")}
                  className={`px-4 py-2 text-sm font-bold border-b-2 transition-colors ${modalTab === "tasks" ? "border-[#2E3192] text-[#2E3192]" : "border-transparent text-gray-400 hover:text-gray-600"}`}
                >
                  Recent Tasks
                </button>
                <button
                  onClick={() => handleSwitchTab("documents")}
                  className={`px-4 py-2 text-sm font-bold border-b-2 transition-colors flex items-center gap-2 ${modalTab === "documents" ? "border-[#2E3192] text-[#2E3192]" : "border-transparent text-gray-400 hover:text-gray-600"}`}
                >
                  Documents
                  {agentDocs.filter(d => d.status === "pending").length > 0 && (
                    <span className="bg-yellow-400 text-white text-[10px] font-black px-1.5 py-0.5 rounded-full">
                      {agentDocs.filter(d => d.status === "pending").length}
                    </span>
                  )}
                </button>
              </div>

              {/* Tab: Tasks */}
              {modalTab === "tasks" && (
                <div>
                  {agentTasks.length === 0 ? (
                    <p className="text-sm text-gray-400 text-center py-4">No tasks assigned.</p>
                  ) : (
                    <div className="space-y-2">
                      {agentTasks.map((t) => (
                        <div key={t.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                          <div>
                            <p className="text-sm font-bold text-gray-900">{t.service_type}</p>
                            <p className="text-xs text-gray-400">{t.location}</p>
                          </div>
                          <StatusBadge status={t.status} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Tab: Documents */}
              {modalTab === "documents" && (
                <div className="space-y-3">
                  {docsLoading ? (
                    <p className="text-sm text-gray-400 text-center py-6">Loading documents...</p>
                  ) : agentDocs.length === 0 ? (
                    <div className="text-center py-8 space-y-2">
                      <p className="text-3xl">📂</p>
                      <p className="text-sm font-bold text-gray-700">No documents uploaded</p>
                      <p className="text-xs text-gray-400">This agent has not uploaded any documents yet.</p>
                    </div>
                  ) : (
                    agentDocs.map((doc) => (
                      <div key={doc.id} className={`border rounded-xl p-4 space-y-3 ${
                        doc.status === "verified" ? "border-green-200 bg-green-50" :
                        doc.status === "rejected" ? "border-red-200 bg-red-50" :
                        "border-yellow-200 bg-yellow-50"
                      }`}>
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-bold text-gray-900 truncate">{doc.document_name}</p>
                            <p className="text-xs text-gray-500">{DOC_TYPE_LABELS[doc.document_type] || doc.document_type}</p>
                            <p className="text-xs text-gray-400 mt-0.5">
                              Uploaded {new Date(doc.uploaded_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                            </p>
                            {doc.status === "rejected" && doc.rejection_reason && (
                              <p className="text-xs text-red-600 mt-1 font-medium">Reason: {doc.rejection_reason}</p>
                            )}
                          </div>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${
                              doc.status === "verified" ? "bg-green-100 text-green-700 border-green-200" :
                              doc.status === "rejected" ? "bg-red-100 text-red-700 border-red-200" :
                              "bg-yellow-100 text-yellow-700 border-yellow-200"
                            }`}>
                              {doc.status === "verified" ? "✅ Verified" : doc.status === "rejected" ? "❌ Rejected" : "⏳ Pending"}
                            </span>
                            <a href={doc.file_url} target="_blank" rel="noopener noreferrer"
                              className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors" title="View document">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                              </svg>
                            </a>
                          </div>
                        </div>

                        {/* Action buttons for pending docs */}
                        {doc.status === "pending" && (
                          <div className="space-y-2">
                            {rejectingDocId === doc.id ? (
                              <div className="space-y-2">
                                <input
                                  type="text"
                                  placeholder="Enter rejection reason..."
                                  value={rejectReason}
                                  onChange={(e) => setRejectReason(e.target.value)}
                                  className="w-full border border-red-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-red-400"
                                />
                                <div className="flex gap-2">
                                  <button
                                    onClick={() => handleRejectDoc(doc.id, viewAgent.id)}
                                    disabled={docActionLoading || !rejectReason.trim()}
                                    className="flex-1 py-2 bg-red-600 text-white rounded-lg text-xs font-bold hover:opacity-90 disabled:opacity-50"
                                  >
                                    {docActionLoading ? "Rejecting..." : "Confirm Reject"}
                                  </button>
                                  <button
                                    onClick={() => { setRejectingDocId(null); setRejectReason(""); }}
                                    className="px-4 py-2 border border-gray-200 rounded-lg text-xs font-bold text-gray-600 hover:bg-gray-50"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div className="flex gap-2">
                                <button
                                  onClick={() => handleVerifyDoc(doc.id, viewAgent.id)}
                                  disabled={docActionLoading}
                                  className="flex-1 py-2 bg-green-600 text-white rounded-lg text-xs font-bold hover:opacity-90 disabled:opacity-50"
                                >
                                  ✅ Verify
                                </button>
                                <button
                                  onClick={() => setRejectingDocId(doc.id)}
                                  className="flex-1 py-2 bg-red-500 text-white rounded-lg text-xs font-bold hover:opacity-90"
                                >
                                  ❌ Reject
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 bg-gray-900 text-white px-5 py-3 rounded-xl text-sm font-bold shadow-xl z-[200] animate-fade-in">
          {toast}
          <button onClick={() => setToast(null)} className="ml-4 text-white/60 hover:text-white">✕</button>
        </div>
      )}
    </div>
  );
};

export default AgentManagement;
