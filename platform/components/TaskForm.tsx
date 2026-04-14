import React, { useState, useEffect } from "react";
import { supabase, supabaseAdmin } from "../../lib/supabase";
import Toast from "./Toast";

const TaskForm: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [serviceTypes, setServiceTypes] = useState<string[]>([]);
  const [targetStates, setTargetStates] = useState<string[]>([]);
  const [serviceType, setServiceType] = useState("");
  const [customService, setCustomService] = useState("");
  const [state, setState] = useState("");
  const [instructions, setInstructions] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [toast, setToast] = useState<{ message: string; variant: "info" | "success" | "warning" | "error" } | null>(null);

  // Load service types and target states from DB
  useEffect(() => {
    const load = async () => {
      const [stRes, tsRes] = await Promise.all([
        supabaseAdmin.from("service_types").select("name").eq("is_active", true).order("name"),
        supabaseAdmin.from("target_states").select("name").eq("is_active", true).order("name"),
      ]);
      const types = (stRes.data || []).map((s: any) => s.name);
      const states = (tsRes.data || []).map((s: any) => s.name);
      setServiceTypes(types);
      setTargetStates(states);
      if (types.length > 0) setServiceType(types[0]);
      if (states.length > 0) setState(states[0]);
      setLoadingOptions(false);
    };
    load();
  }, []);

  const handleSubmit = async () => {
    if (isLoading) return; // Prevent double-click re-entry

    if (!serviceType) {
      setToast({ message: "Please select a service type", variant: "warning" });
      return;
    }

    if (!state || !state.trim()) {
      setToast({ message: "Please select a target state/location", variant: "warning" });
      return;
    }

    const finalServiceType =
      serviceType === "Others" ? customService : serviceType;

    if (serviceType === "Others" && !customService.trim()) {
      setToast({ message: "Please describe the service", variant: "warning" });
      return;
    }

    setIsLoading(true);

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        setToast({ message: "You are not logged in", variant: "error" });
        setIsLoading(false);
        return;
      }

      const { data: taskData, error } = await supabaseAdmin.from("tasks").insert({
        client_id: user.id,
        service_type: finalServiceType,
        location: state,
        instructions: instructions,
        status: "Submitted",
      }).select("id").single();

      if (error) {
        console.error(error);
        setToast({ message: "Failed to submit task: " + error.message, variant: "error" });
        setIsLoading(false);
        return;
      }

      // Create approval item for Manager review
      const { error: approvalError } = await supabaseAdmin.from("approvals").insert({
        title: "New Task Request",
        type: "Quote",
        priority: "Normal",
        description: `${finalServiceType} in ${state}${instructions ? " — " + instructions.slice(0, 120) : ""}`,
        task_id: taskData?.id,
        created_by: user.id,
      });
      if (approvalError) console.error("Failed to create approval:", approvalError);

      // Notify admin and manager about new task submission
      const { error: notifError } = await supabaseAdmin.from("notifications").insert([
        {
          title: "New Task Submitted",
          description: `New ${finalServiceType} request in ${state}.`,
          type: "task_update",
          target_role: "Admin",
          is_read: false,
        },
        {
          title: "New Task Submitted",
          description: `New ${finalServiceType} request in ${state}.`,
          type: "task_update",
          target_role: "Manager",
          is_read: false,
        },
      ]);
      if (notifError) console.error("Failed to send notifications:", notifError);

      // Send confirmation notification to the client
      const { error: clientNotifError } = await supabaseAdmin.from("client_notifications").insert({
        user_id: user.id,
        task_id: taskData?.id,
        title: "Task Submitted Successfully",
        message: `Your ${finalServiceType} request in ${state} has been submitted. An admin will review it and generate an invoice shortly.`,
        type: "task_update",
        is_read: false,
      });
      if (clientNotifError) console.error("Failed to send client notification:", clientNotifError);

      setToast({ message: "Task submitted successfully!", variant: "success" });
      setTimeout(() => onClose(), 1500);
    } catch (err) {
      console.error("Task submission error:", err);
      setToast({ message: "An unexpected error occurred. Please try again.", variant: "error" });
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-8 border-b border-gray-100 flex justify-between items-center">
          <h2 className="text-2xl font-bold brand-blue">Request New Task</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-red-500 transition-colors"
          >
            ✕
          </button>
        </div>

        <div className="p-8 overflow-y-auto space-y-6">
          {loadingOptions ? (
            <div className="text-center text-gray-400 py-8">Loading options...</div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-2">
                    Service Type
                  </label>
                  <select
                    value={serviceType}
                    onChange={(e) => setServiceType(e.target.value)}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-blue"
                  >
                    {serviceTypes.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                    <option value="Others">Others</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-2">
                    Target State
                  </label>
                  <select
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-blue"
                  >
                    {targetStates.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>

              {serviceType === "Others" && (
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-2">
                    Describe the service
                  </label>
                  <input
                    type="text"
                    value={customService}
                    onChange={(e) => setCustomService(e.target.value)}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl"
                    placeholder="Describe what you need done..."
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-2">
                  Detailed Instructions
                </label>
                <textarea
                  rows={5}
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-blue"
                  placeholder="Describe exactly what needs to be done..."
                ></textarea>
              </div>

              <div className="p-6 bg-blue-50 rounded-2xl border border-blue-100">
                <h4 className="text-sm font-bold brand-blue mb-2">
                  Secure Submission
                </h4>
                <p className="text-xs text-blue-600/70 leading-relaxed">
                  By submitting, you agree to our representation terms. An Admin will
                  review your request and generate an invoice within 1-2 business
                  hours.
                </p>
              </div>
            </>
          )}
        </div>

        <div className="p-8 bg-gray-50 border-t border-gray-100 flex justify-end space-x-4">
          <button
            onClick={onClose}
            className="px-6 py-3 font-bold text-gray-500"
          >
            Cancel
          </button>
          <button
            disabled={isLoading || loadingOptions}
            onClick={handleSubmit}
            className="px-10 py-3 bg-brand-blue text-white rounded-xl font-bold hover:shadow-lg transition-all disabled:opacity-50"
          >
            {isLoading ? "Submitting..." : "Submit Request"}
          </button>
        </div>
      </div>
      {toast && (
        <Toast
          message={toast.message}
          variant={toast.variant}
          onDismiss={() => setToast(null)}
        />
      )}
    </div>
  );
};

export default TaskForm;
