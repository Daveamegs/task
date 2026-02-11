import React from "react";

interface Props {
  task: {
    id: string;
    service_type: string;
    location: string;
    created_at: string;
    decline_reason?: string;
    suggested_actions?: string[];
  };
  onClose: () => void;
}

const DeclineReasonModal: React.FC<Props> = ({ task, onClose }) => {
  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[110] flex items-center justify-center p-4 animate-overlay">
      <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-scale-in">
        {/* Header */}
        <div className="p-6 border-b border-gray-100 flex justify-between items-center">
          <h2 className="text-lg font-bold text-[#2E3192]">Request Status</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-red-500 transition-colors text-lg">
            &#10005;
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {/* Status Banner */}
          <div className="bg-red-50 border border-red-100 rounded-2xl p-5 flex items-center gap-4">
            <div className="w-12 h-12 bg-red-100 rounded-xl flex items-center justify-center flex-shrink-0">
              <span className="text-xl text-red-500">&#9888;</span>
            </div>
            <div>
              <p className="text-sm font-bold text-red-700">Action Required: Request Declined</p>
              <p className="text-xs text-red-500 mt-0.5">Please review the details below</p>
            </div>
          </div>

          {/* Rejection Reason */}
          <div>
            <p className="text-xs font-bold text-gray-400 uppercase mb-2">Reason for Decline</p>
            <div className="bg-gray-50 border-l-4 border-red-400 rounded-r-xl p-4">
              <p className="text-sm text-gray-700 leading-relaxed italic">
                {task.decline_reason || "No reason provided. Please contact support for more information."}
              </p>
              <p className="text-[10px] text-gray-400 mt-2">
                — Administrator
              </p>
            </div>
          </div>

          {/* Suggested Actions */}
          {task.suggested_actions && task.suggested_actions.length > 0 && (
            <div>
              <p className="text-xs font-bold text-gray-400 uppercase mb-2">Suggested Actions</p>
              <div className="space-y-2">
                {task.suggested_actions.map((action, i) => (
                  <div key={i} className="flex items-start gap-3 p-3 bg-green-50 border border-green-100 rounded-xl">
                    <span className="text-green-500 mt-0.5 flex-shrink-0">&#10003;</span>
                    <p className="text-sm text-gray-700">{action}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Original Request */}
          <div>
            <p className="text-xs font-bold text-gray-400 uppercase mb-2">Original Request Details</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-gray-50 rounded-xl p-3">
                <p className="text-[10px] font-bold text-gray-400 uppercase mb-0.5">Service</p>
                <p className="text-sm font-bold text-gray-800">{task.service_type}</p>
              </div>
              <div className="bg-gray-50 rounded-xl p-3">
                <p className="text-[10px] font-bold text-gray-400 uppercase mb-0.5">Location</p>
                <p className="text-sm font-bold text-gray-800">{task.location}</p>
              </div>
              <div className="bg-gray-50 rounded-xl p-3">
                <p className="text-[10px] font-bold text-gray-400 uppercase mb-0.5">Request ID</p>
                <p className="text-sm font-mono font-bold text-[#2E3192]">#{task.id.slice(0, 8)}</p>
              </div>
              <div className="bg-gray-50 rounded-xl p-3">
                <p className="text-[10px] font-bold text-gray-400 uppercase mb-0.5">Submitted</p>
                <p className="text-sm font-bold text-gray-800">
                  {new Date(task.created_at).toLocaleDateString("en-US", {
                    month: "short", day: "numeric", year: "numeric",
                  })}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="p-6 bg-gray-50 border-t border-gray-100 flex justify-end">
          <button onClick={onClose} className="px-6 py-3 font-bold text-gray-500 hover:text-gray-700 transition-colors">
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default DeclineReasonModal;
