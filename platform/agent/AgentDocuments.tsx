import React, { useState, useEffect, useRef } from "react";
import { supabase, supabaseAdmin } from "../../lib/supabase";
import Toast from "../components/Toast";

const DOC_BUCKET = "payment-proofs";

type DocStatus = "pending" | "verified" | "rejected";

interface AgentDocument {
  id: string;
  document_type: string;
  document_name: string;
  file_url: string;
  status: DocStatus;
  rejection_reason: string | null;
  uploaded_at: string;
  verified_at: string | null;
}

const DOC_TYPES = [
  { value: "national_id", label: "National ID Card" },
  { value: "passport", label: "International Passport" },
  { value: "driving_license", label: "Driver's License" },
  { value: "certificate", label: "Professional Certificate" },
  { value: "utility_bill", label: "Utility Bill (Proof of Address)" },
  { value: "other", label: "Other Document" },
];

const statusConfig: Record<DocStatus, { label: string; color: string; bg: string; icon: string }> = {
  pending: { label: "Pending Review", color: "text-yellow-700", bg: "bg-yellow-50 border-yellow-200", icon: "⏳" },
  verified: { label: "Verified", color: "text-green-700", bg: "bg-green-50 border-green-200", icon: "✅" },
  rejected: { label: "Rejected", color: "text-red-700", bg: "bg-red-50 border-red-200", icon: "❌" },
};

const AgentDocuments: React.FC = () => {
  const [documents, setDocuments] = useState<AgentDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; variant: "info" | "success" | "warning" | "error" } | null>(null);

  // Upload form
  const [docType, setDocType] = useState("national_id");
  const [docName, setDocName] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      setUserId(user.id);
      await loadDocuments(user.id);
    };
    init();
  }, []);

  const loadDocuments = async (uid: string) => {
    setLoading(true);
    const { data, error } = await supabaseAdmin
      .from("agent_documents")
      .select("*")
      .eq("agent_id", uid)
      .order("uploaded_at", { ascending: false });

    if (!error && data) setDocuments(data as AgentDocument[]);
    setLoading(false);
  };

  const handleFileSelect = (file: File) => {
    const allowed = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
    if (!allowed.includes(file.type)) {
      setToast({ message: "Only JPG, PNG, WEBP, or PDF files are allowed.", variant: "error" });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setToast({ message: "File must be under 5MB.", variant: "error" });
      return;
    }
    setSelectedFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileSelect(file);
  };

  const handleUpload = async () => {
    if (!selectedFile || !userId) return;
    if (!docName.trim()) {
      setToast({ message: "Please enter a document name.", variant: "error" });
      return;
    }

    setUploading(true);

    try {
      const ext = selectedFile.name.split(".").pop();
      const filePath = `agent-docs/${userId}/${Date.now()}_${docType}.${ext}`;

      // Upload file
      const { error: uploadErr } = await supabaseAdmin.storage
        .from(DOC_BUCKET)
        .upload(filePath, selectedFile, { upsert: false });

      if (uploadErr) {
        // Try anon client
        const { error: uploadErr2 } = await supabase.storage
          .from(DOC_BUCKET)
          .upload(filePath, selectedFile, { upsert: false });
        if (uploadErr2) {
          setToast({ message: "Upload failed: " + uploadErr2.message, variant: "error" });
          setUploading(false);
          return;
        }
      }

      // Get signed URL to store
      const { data: signedData } = await supabaseAdmin.storage
        .from(DOC_BUCKET)
        .createSignedUrl(filePath, 60 * 60 * 24 * 365); // 1 year

      const fileUrl = signedData?.signedUrl || filePath;

      // Insert record
      const { error: insertErr } = await supabaseAdmin.from("agent_documents").insert({
        agent_id: userId,
        document_type: docType,
        document_name: docName.trim(),
        file_url: fileUrl,
        file_path: filePath,
        status: "pending",
      });

      if (insertErr) {
        setToast({ message: "Failed to save document record: " + insertErr.message, variant: "error" });
        setUploading(false);
        return;
      }

      setToast({ message: "Document uploaded successfully! It will be reviewed shortly.", variant: "success" });
      setSelectedFile(null);
      setDocName("");
      setDocType("national_id");
      if (fileInputRef.current) fileInputRef.current.value = "";
      await loadDocuments(userId);
    } catch (err: any) {
      setToast({ message: "Unexpected error: " + err.message, variant: "error" });
    }

    setUploading(false);
  };

  const handleDelete = async (doc: AgentDocument) => {
    if (!confirm(`Delete "${doc.document_name}"? This cannot be undone.`)) return;

    const { error } = await supabaseAdmin.from("agent_documents").delete().eq("id", doc.id);
    if (error) {
      setToast({ message: "Failed to delete: " + error.message, variant: "error" });
      return;
    }
    setToast({ message: "Document deleted.", variant: "info" });
    if (userId) await loadDocuments(userId);
  };

  const verifiedCount = documents.filter(d => d.status === "verified").length;
  const pendingCount = documents.filter(d => d.status === "pending").length;

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#2E3192]">My Documents</h1>
          <p className="text-sm text-gray-500 mt-1">Upload your ID, certifications, and credentials for verification.</p>
        </div>
        {documents.length > 0 && (
          <div className="flex gap-3">
            <span className="px-3 py-1 bg-green-50 text-green-700 border border-green-200 rounded-full text-xs font-bold">
              {verifiedCount} Verified
            </span>
            <span className="px-3 py-1 bg-yellow-50 text-yellow-700 border border-yellow-200 rounded-full text-xs font-bold">
              {pendingCount} Pending
            </span>
          </div>
        )}
      </div>

      {/* ── Upload Form ── */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4">
        <h2 className="font-bold text-gray-900">Upload New Document</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Document Type</label>
            <select
              value={docType}
              onChange={e => setDocType(e.target.value)}
              className="w-full border border-gray-200 p-3 rounded-xl focus:outline-none focus:border-green-500 bg-white"
            >
              {DOC_TYPES.map(t => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Document Name / Description</label>
            <input
              type="text"
              value={docName}
              onChange={e => setDocName(e.target.value)}
              placeholder="e.g. Lagos State ID Card"
              className="w-full border border-gray-200 p-3 rounded-xl focus:outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
            />
          </div>
        </div>

        {/* Drop zone */}
        <div
          onDragOver={e => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
            dragOver ? "border-green-500 bg-green-50" : selectedFile ? "border-green-400 bg-green-50/50" : "border-gray-200 hover:border-green-400 hover:bg-gray-50"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp,.pdf"
            onChange={e => { if (e.target.files?.[0]) handleFileSelect(e.target.files[0]); }}
            className="hidden"
          />
          {selectedFile ? (
            <div className="space-y-1">
              <p className="text-2xl">📎</p>
              <p className="font-bold text-gray-800">{selectedFile.name}</p>
              <p className="text-xs text-gray-500">{(selectedFile.size / 1024 / 1024).toFixed(2)} MB</p>
              <p className="text-xs text-green-600">Click to change file</p>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-3xl">📄</p>
              <p className="font-bold text-gray-700">Drag & drop or click to select</p>
              <p className="text-xs text-gray-400">JPG, PNG, WEBP, PDF · Max 5MB</p>
            </div>
          )}
        </div>

        <button
          onClick={handleUpload}
          disabled={uploading || !selectedFile}
          className="w-full py-3 bg-green-600 text-white rounded-xl font-bold hover:opacity-90 transition-all disabled:opacity-50"
        >
          {uploading ? "Uploading..." : "Upload Document"}
        </button>
      </div>

      {/* ── Document List ── */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <h2 className="font-bold text-gray-900 mb-4">Uploaded Documents</h2>

        {loading ? (
          <p className="text-gray-400 text-sm text-center py-8">Loading documents...</p>
        ) : documents.length === 0 ? (
          <div className="text-center py-12 space-y-2">
            <p className="text-4xl">📂</p>
            <p className="font-bold text-gray-700">No documents uploaded yet</p>
            <p className="text-sm text-gray-400">Upload your ID or certifications above to get verified.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {documents.map(doc => {
              const cfg = statusConfig[doc.status];
              const docLabel = DOC_TYPES.find(t => t.value === doc.document_type)?.label || doc.document_type;
              return (
                <div key={doc.id} className={`border rounded-xl p-4 ${cfg.bg}`}>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="text-2xl mt-0.5">
                        {doc.document_type === "passport" ? "🛂" :
                         doc.document_type === "national_id" ? "🪪" :
                         doc.document_type === "driving_license" ? "🚗" :
                         doc.document_type === "certificate" ? "🎓" :
                         doc.document_type === "utility_bill" ? "🏠" : "📄"}
                      </span>
                      <div className="min-w-0">
                        <p className="font-bold text-gray-900 truncate">{doc.document_name}</p>
                        <p className="text-xs text-gray-500">{docLabel}</p>
                        <p className="text-xs text-gray-400 mt-0.5">
                          Uploaded {new Date(doc.uploaded_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                        </p>
                        {doc.status === "rejected" && doc.rejection_reason && (
                          <p className="text-xs text-red-600 mt-1 font-medium">
                            Reason: {doc.rejection_reason}
                          </p>
                        )}
                        {doc.status === "verified" && doc.verified_at && (
                          <p className="text-xs text-green-600 mt-1">
                            Verified on {new Date(doc.verified_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border ${cfg.bg} ${cfg.color}`}>
                        {cfg.icon} {cfg.label}
                      </span>
                      <a
                        href={doc.file_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                        title="View document"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                        </svg>
                      </a>
                      {doc.status !== "verified" && (
                        <button
                          onClick={() => handleDelete(doc)}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                          title="Delete document"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Verification info banner */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex gap-3">
        <span className="text-xl flex-shrink-0">ℹ️</span>
        <div className="text-sm text-blue-800">
          <p className="font-bold mb-1">Document Verification Process</p>
          <ul className="space-y-1 text-blue-700 text-xs">
            <li>• Documents are reviewed by our admin team within 1–2 business days</li>
            <li>• You will be notified once your document is verified or if more info is needed</li>
            <li>• Verified agents get priority task assignments</li>
            <li>• You can upload multiple document types (ID + certificate recommended)</li>
          </ul>
        </div>
      </div>

      {toast && <Toast message={toast.message} variant={toast.variant} onDismiss={() => setToast(null)} />}
    </div>
  );
};

export default AgentDocuments;
