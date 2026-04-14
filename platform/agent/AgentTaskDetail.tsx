import React, { useEffect, useState } from "react";
import { supabase, supabaseAdmin } from "../../lib/supabase";
import { TaskStatus } from "../../types";
import Toast from "../components/Toast";

interface TaskDetail {
  id: string;
  service_type: string;
  location: string;
  instructions: string;
  status: TaskStatus;
  created_at: string;
  client_id: string;
  profiles: { full_name: string | null; email: string | null } | null;
}

interface TaskNote {
  id: string;
  content: string;
  created_at: string;
  profiles: { full_name: string } | null;
}

interface Props {
  taskId: string;
  onBack: () => void;
}

const statusColors: Record<string, string> = {
  Assigned: "bg-purple-500",
  "In Progress": "bg-blue-500",
  "Awaiting Report": "bg-orange-500",
  Completed: "bg-green-500",
  Closed: "bg-gray-500",
};

const AgentTaskDetail: React.FC<Props> = ({ taskId, onBack }) => {
  const [task, setTask] = useState<TaskDetail | null>(null);
  const [notes, setNotes] = useState<TaskNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [checklist, setChecklist] = useState<{ label: string; checked: boolean }[]>([]);
  const [uploadFiles, setUploadFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [newNote, setNewNote] = useState("");
  const [addingNote, setAddingNote] = useState(false);
  const [toast, setToast] = useState<{ message: string; variant: "info" | "success" | "warning" | "error" } | null>(null);

  const loadTask = async () => {
    setLoading(true);
    const { data, error } = await supabaseAdmin
      .from("tasks")
      .select("id, service_type, location, instructions, status, created_at, client_id, profiles:client_id(full_name, email)")
      .eq("id", taskId)
      .single();

    if (error) { console.error(error); setLoading(false); return; }
    setTask(data as unknown as TaskDetail);

    // Generate checklist from instructions
    const instructions = data?.instructions || "";
    const lines = instructions.split("\n").filter((l: string) => l.trim());
    if (lines.length > 1) {
      setChecklist(lines.map((l: string) => ({ label: l.trim(), checked: false })));
    } else {
      setChecklist([
        { label: "Review task requirements", checked: false },
        { label: "Complete field work", checked: false },
        { label: "Collect evidence/photos", checked: false },
        { label: "Submit report", checked: false },
      ]);
    }

    // Load notes (task_notes table may not exist)
    const { data: notesData } = await supabaseAdmin
      .from("task_notes")
      .select("id, content, created_at, profiles:user_id(full_name)")
      .eq("task_id", taskId)
      .order("created_at", { ascending: false });
    setNotes((notesData || []) as unknown as TaskNote[]);

    setLoading(false);
  };

  useEffect(() => { loadTask(); }, [taskId]);

  const updateStatus = async (newStatus: TaskStatus) => {
    setStatusUpdating(true);
    const { data: { user } } = await supabase.auth.getUser();

    await supabaseAdmin.from("tasks").update({ status: newStatus }).eq("id", taskId);

    // Record status history
    await supabaseAdmin.from("task_status_history").insert({
      task_id: taskId,
      status: newStatus,
      changed_by: user?.id,
      note: `Agent updated status to ${newStatus}`,
    });

    // Notify Manager and Admin about the status change
    await supabaseAdmin.from("notifications").insert([
      {
        title: `Task ${newStatus}`,
        description: `Task #${taskId.slice(0, 8)} status updated to "${newStatus}" by agent.`,
        type: "task_update",
        target_role: "Manager",
        is_read: false,
      },
      {
        title: `Task ${newStatus}`,
        description: `Task #${taskId.slice(0, 8)} status updated to "${newStatus}" by agent.`,
        type: "task_update",
        target_role: "Admin",
        is_read: false,
      },
    ]);

    // Notify client about the status change
    if (task?.client_id) {
      await supabaseAdmin.from("client_notifications").insert({
        user_id: task.client_id,
        task_id: taskId,
        title: `Task ${newStatus}`,
        message: newStatus === TaskStatus.IN_PROGRESS
          ? "Your task is now being worked on by an agent."
          : `Your task status has been updated to "${newStatus}".`,
        type: "task_update",
        is_read: false,
      });
    }

    setTask((prev) => prev ? { ...prev, status: newStatus } : null);
    setStatusUpdating(false);
  };

  const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB per file for reports

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      const oversized = files.filter(f => f.size > MAX_FILE_SIZE);
      if (oversized.length > 0) {
        setToast({ message: `File(s) exceed 10MB limit: ${oversized.map(f => f.name).join(", ")}`, variant: "error" });
        return;
      }
      setUploadFiles(files);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files) {
      const files = Array.from(e.dataTransfer.files);
      const oversized = files.filter(f => f.size > MAX_FILE_SIZE);
      if (oversized.length > 0) {
        setToast({ message: `File(s) exceed 10MB limit: ${oversized.map(f => f.name).join(", ")}`, variant: "error" });
        return;
      }
      setUploadFiles(files);
    }
  };

  const allChecked = checklist.length > 0 && checklist.every((c) => c.checked);

  const handleSubmitReport = async () => {
    if (!allChecked) {
      setToast({ message: "Please complete all checklist items before submitting.", variant: "warning" });
      return;
    }
    if (uploadFiles.length === 0) {
      setToast({ message: "Please upload at least one file as evidence.", variant: "warning" });
      return;
    }

    setUploading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setUploading(false); return; }

    const fileUrls: string[] = [];
    for (const file of uploadFiles) {
      const path = `reports/${taskId}/${Date.now()}_${file.name}`;
      const { error } = await supabaseAdmin.storage.from("payment-proofs").upload(path, file);
      if (!error) {
        fileUrls.push(path);
      }
    }

    // Insert report
    await supabaseAdmin.from("reports").insert({
      task_id: taskId,
      agent_id: user.id,
      content: `Report submitted with ${uploadFiles.length} file(s)`,
      file_urls: fileUrls,
    });

    // If still In Progress, move to Awaiting Report for admin review
    if (task?.status === TaskStatus.IN_PROGRESS) {
      await supabaseAdmin.from("tasks").update({ status: TaskStatus.AWAITING_REPORT }).eq("id", taskId);
      setTask((prev) => prev ? { ...prev, status: TaskStatus.AWAITING_REPORT } : null);
    }
    // Otherwise keep at Awaiting Report — admin will review and move to Completed

    // Notify Admin and Manager about the submitted report
    await supabaseAdmin.from("notifications").insert([
      {
        title: "Report Submitted",
        description: `Agent submitted a report for task #${taskId.slice(0, 8)}. Please review.`,
        type: "task_update",
        target_role: "Admin",
        is_read: false,
      },
      {
        title: "Report Submitted",
        description: `Agent submitted a report for task #${taskId.slice(0, 8)}. Please review.`,
        type: "task_update",
        target_role: "Manager",
        is_read: false,
      },
    ]);

    // Create approval item for Manager/Admin review
    await supabaseAdmin.from("approvals").insert({
      title: "Report Review",
      type: "Onboarding",
      priority: "Normal",
      description: `Agent submitted report for task #${taskId.slice(0, 8)} with ${uploadFiles.length} file(s) — awaiting review`,
      task_id: taskId,
      created_by: user.id,
    });

    // Notify client that report is pending review
    if (task?.client_id) {
      await supabaseAdmin.from("client_notifications").insert({
        user_id: task.client_id,
        task_id: taskId,
        title: "Report Submitted",
        message: "The agent has submitted a report for your task. It is now pending admin review.",
        type: "task_update",
        is_read: false,
      });
    }

    setUploading(false);
    setSubmitted(true);
  };

  const addNote = async () => {
    if (!newNote.trim()) return;
    setAddingNote(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setAddingNote(false); return; }

    const { error } = await supabaseAdmin.from("task_notes").insert({
      task_id: taskId,
      user_id: user.id,
      content: newNote,
    });

    if (error) {
      setToast({ message: "Could not add note: " + error.message, variant: "error" });
      setAddingNote(false);
      return;
    }

    // Notify Manager and Admin about the new note
    await supabaseAdmin.from("notifications").insert([
      {
        title: "Agent Note Added",
        description: `Agent added a note on task #${taskId.slice(0, 8)}: "${newNote.slice(0, 80)}${newNote.length > 80 ? "..." : ""}"`,
        type: "task_update",
        target_role: "Manager",
        is_read: false,
      },
      {
        title: "Agent Note Added",
        description: `Agent added a note on task #${taskId.slice(0, 8)}: "${newNote.slice(0, 80)}${newNote.length > 80 ? "..." : ""}"`,
        type: "task_update",
        target_role: "Admin",
        is_read: false,
      },
    ]);

    // Notify client about the update
    if (task?.client_id) {
      await supabaseAdmin.from("client_notifications").insert({
        user_id: task.client_id,
        task_id: taskId,
        title: "Task Update",
        message: `Agent added an update on your task: "${newNote.slice(0, 100)}${newNote.length > 100 ? "..." : ""}"`,
        type: "task_update",
        is_read: false,
      });
    }

    setNewNote("");
    setAddingNote(false);
    // Reload notes
    const { data: notesData } = await supabaseAdmin
      .from("task_notes")
      .select("id, content, created_at, profiles:user_id(full_name)")
      .eq("task_id", taskId)
      .order("created_at", { ascending: false });
    setNotes((notesData || []) as unknown as TaskNote[]);
  };

  if (loading) {
    return <div className="text-center py-12 text-gray-400">Loading task details...</div>;
  }

  if (!task) {
    return <div className="text-center py-12 text-gray-400">Task not found.</div>;
  }

  const badgeColor = statusColors[task.status] || "bg-gray-500";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={onBack}
          className="w-10 h-10 rounded-full bg-white border border-gray-200 flex items-center justify-center text-gray-500 hover:bg-[#2E3192] hover:text-white hover:border-[#2E3192] transition-colors"
        >
          &#8592;
        </button>
        <div className="h-8 w-px bg-gray-200" />
        <div className="flex-1">
          <h1 className="text-xl font-bold" style={{ color: "#2E3192" }}>
            Task Details: {task.id.slice(0, 8).toUpperCase()}
          </h1>
          <p className="text-xs text-gray-500">{task.service_type}</p>
        </div>
        <span className={`px-4 py-1.5 rounded-full text-xs font-bold text-white ${badgeColor}`}>
          {task.status}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2/3) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Instructions & Checklist */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <h3 className="font-bold text-gray-900 mb-4 border-l-4 border-[#2E3192] pl-3">Instructions</h3>
            <p className="text-sm text-gray-600 leading-relaxed mb-6">{task.instructions}</p>

            <h4 className="font-bold text-gray-700 text-sm mb-3">Checklist</h4>
            <div className="space-y-2">
              {checklist.map((item, i) => (
                <label
                  key={i}
                  className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 cursor-pointer transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={item.checked}
                    onChange={() => {
                      setChecklist((prev) =>
                        prev.map((c, j) => (j === i ? { ...c, checked: !c.checked } : c))
                      );
                    }}
                    className="w-5 h-5 rounded border-gray-300 text-[#2E3192] focus:ring-[#2E3192]"
                  />
                  <span className={`text-sm ${item.checked ? "line-through text-gray-400" : "text-gray-700"}`}>
                    {item.label}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Status Update */}
          {task.status !== TaskStatus.COMPLETED && task.status !== TaskStatus.CLOSED && (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <h3 className="font-bold text-gray-900 mb-4 border-l-4 border-orange-500 pl-3">Update Status</h3>
              <div className="flex flex-wrap gap-3">
                {task.status === TaskStatus.ASSIGNED && (
                  <button
                    onClick={() => updateStatus(TaskStatus.IN_PROGRESS)}
                    disabled={statusUpdating}
                    className="px-5 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-bold hover:bg-blue-700 disabled:opacity-50 transition-colors"
                  >
                    {statusUpdating ? "Updating..." : "Start Task"}
                  </button>
                )}
                {task.status === TaskStatus.IN_PROGRESS && (
                  <button
                    onClick={() => updateStatus(TaskStatus.AWAITING_REPORT)}
                    disabled={statusUpdating}
                    className="px-5 py-2.5 bg-orange-500 text-white rounded-xl text-sm font-bold hover:bg-orange-600 disabled:opacity-50 transition-colors"
                  >
                    {statusUpdating ? "Updating..." : "Mark Awaiting Report"}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Report Upload */}
          {(task.status === TaskStatus.AWAITING_REPORT || task.status === TaskStatus.IN_PROGRESS) && !submitted && (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <h3 className="font-bold text-gray-900 mb-4 border-l-4 border-[#22c55e] pl-3">Submit Report</h3>

              <div
                onDrop={handleDrop}
                onDragOver={(e) => e.preventDefault()}
                className="border-2 border-dashed border-gray-200 rounded-2xl p-8 text-center hover:border-[#2E3192]/40 transition-colors cursor-pointer"
                onClick={() => document.getElementById("file-upload")?.click()}
              >
                <div className="w-14 h-14 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-3">
                  <span className="text-2xl">&#9729;</span>
                </div>
                <p className="font-bold text-gray-700 text-sm">Click to upload files</p>
                <p className="text-xs text-gray-400 mt-1">Images (JPG, PNG) or PDF up to 10MB</p>
                <input
                  id="file-upload"
                  type="file"
                  multiple
                  accept="image/*,.pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>

              {uploadFiles.length > 0 && (
                <div className="mt-4 space-y-2">
                  {uploadFiles.map((f, i) => (
                    <div key={i} className="flex items-center justify-between bg-gray-50 px-4 py-2 rounded-xl">
                      <span className="text-sm text-gray-700 truncate">{f.name}</span>
                      <span className="text-xs text-gray-400">{(f.size / 1024).toFixed(0)} KB</span>
                    </div>
                  ))}
                </div>
              )}

              {!allChecked && (
                <p className="mt-3 text-xs text-orange-600 font-bold flex items-center gap-1">
                  &#9888; Complete all checklist items before submitting
                </p>
              )}

              <button
                onClick={handleSubmitReport}
                disabled={uploading || uploadFiles.length === 0 || !allChecked}
                className="mt-4 w-full py-3 bg-[#22c55e] text-white rounded-xl font-bold text-sm hover:bg-green-600 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
              >
                {uploading ? (
                  "Submitting..."
                ) : (
                  <>&#10003; Submit as Complete</>
                )}
              </button>
            </div>
          )}

          {/* Success State */}
          {submitted && (
            <div className="bg-green-50 border border-green-200 rounded-2xl p-8 text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl text-green-600">&#10003;</span>
              </div>
              <h3 className="font-bold text-green-800 text-lg">Report Submitted!</h3>
              <p className="text-sm text-green-600 mt-2">Your report has been submitted and is pending admin review.</p>
            </div>
          )}

          {/* Notes */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <h3 className="font-bold text-gray-900 mb-4 border-l-4 border-purple-500 pl-3">Notes</h3>

            <div className="flex gap-3 mb-4">
              <input
                type="text"
                placeholder="Add a note..."
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addNote()}
                className="flex-1 bg-gray-50 border border-gray-100 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[#2E3192]"
              />
              <button
                onClick={addNote}
                disabled={addingNote || !newNote.trim()}
                className="px-5 py-2.5 bg-[#2E3192] text-white rounded-xl text-sm font-bold hover:opacity-90 disabled:opacity-50"
              >
                {addingNote ? "..." : "Add"}
              </button>
            </div>

            <div className="space-y-3">
              {notes.length === 0 && (
                <p className="text-sm text-gray-400">No notes yet.</p>
              )}
              {notes.map((note) => (
                <div key={note.id} className="bg-gray-50 rounded-xl p-4">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-[#2E3192]">
                      {note.profiles?.full_name || "Unknown"}
                    </span>
                    <span className="text-[10px] text-gray-400">
                      {new Date(note.created_at).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-sm text-gray-700">{note.content}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column (1/3) */}
        <div className="space-y-6">
          {/* Client Details */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-4">Client Details</p>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center font-bold text-orange-600 text-lg">
                {(task.profiles?.full_name || "C")[0]}
              </div>
              <div>
                <p className="font-bold text-gray-900">{task.profiles?.full_name || "Client"}</p>
                <span className="px-2 py-0.5 bg-blue-50 text-[#2E3192] text-[9px] font-bold rounded uppercase">Client</span>
              </div>
            </div>
            <div className="space-y-3 text-sm">
              {task.profiles?.email && (
                <div className="flex items-center gap-2 text-gray-600">
                  <span>&#9993;</span>
                  <span>{task.profiles.email}</span>
                </div>
              )}


              <div className="flex items-center gap-2 text-gray-600">
                <span>&#128205;</span>
                <span>{task.location}</span>
              </div>
            </div>
            <button
              onClick={() => setToast({ message: "Messaging feature coming soon", variant: "info" })}
              className="mt-4 w-full py-2 bg-gray-50 border border-gray-200 text-gray-600 rounded-xl text-xs font-bold hover:bg-[#2E3192] hover:text-white hover:border-[#2E3192] transition-colors flex items-center justify-center gap-2"
            >
              &#128172; Message Client
            </button>
          </div>

          {/* Task Info */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-4">Task Info</p>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Task ID</span>
                <span className="font-bold text-gray-900">{task.id.slice(0, 8).toUpperCase()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Service</span>
                <span className="font-bold text-gray-900">{task.service_type}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Created</span>
                <span className="font-bold text-gray-900">
                  {new Date(task.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Status</span>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold text-white ${badgeColor}`}>
                  {task.status}
                </span>
              </div>
            </div>
          </div>

          {/* History Timeline */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-4">History</p>
            <div className="relative pl-6 space-y-4">
              <div className="absolute left-2 top-2 bottom-2 w-px bg-gray-200" />

              {[
                { label: "Task Created", date: task.created_at, active: true },
                ...(task.status !== TaskStatus.ASSIGNED
                  ? [{ label: "In Progress", date: "", active: true }]
                  : []),
                ...(task.status === TaskStatus.AWAITING_REPORT || task.status === TaskStatus.COMPLETED
                  ? [{ label: "Awaiting Report", date: "", active: true }]
                  : []),
                ...(task.status === TaskStatus.COMPLETED
                  ? [{ label: "Completed", date: "", active: true }]
                  : []),
              ].map((item, i) => (
                <div key={i} className="relative flex items-start gap-3">
                  <div className={`absolute -left-4 w-3 h-3 rounded-full border-2 ${item.active ? "bg-[#2E3192] border-[#2E3192]" : "bg-white border-gray-300"}`} />
                  <div>
                    <p className="text-sm font-bold text-gray-800">{item.label}</p>
                    {item.date && (
                      <p className="text-[10px] text-gray-400">
                        {new Date(item.date).toLocaleString()}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      {toast && (
        <Toast message={toast.message} variant={toast.variant} onDismiss={() => setToast(null)} />
      )}
    </div>
  );
};

export default AgentTaskDetail;
