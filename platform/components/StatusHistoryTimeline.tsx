import React from "react";
import { StatusHistoryEntry } from "../../types";

interface StatusHistoryTimelineProps {
  steps: StatusHistoryEntry[];
  compact?: boolean;
}

const StatusHistoryTimeline: React.FC<StatusHistoryTimelineProps> = ({
  steps,
  compact = false,
}) => {
  if (!steps || steps.length === 0) return null;

  const sorted = [...steps].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );

  const lastIndex = sorted.length - 1;

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: compact ? undefined : "numeric",
    });
  };

  return (
    <div className={compact ? "space-y-0" : "space-y-0"}>
      {sorted.map((step, idx) => {
        const isDone = idx < lastIndex;
        const isCurrent = idx === lastIndex;
        const isLast = idx === lastIndex;

        return (
          <div key={step.id || idx} className="flex items-start">
            {/* Dot + Connector Line */}
            <div className="flex flex-col items-center mr-3">
              <div
                className={`rounded-full flex-shrink-0 ${
                  isDone
                    ? "w-3 h-3 bg-green-500 ring-2 ring-green-200"
                    : isCurrent
                    ? "w-3 h-3 bg-[#2E3192] ring-2 ring-blue-200 animate-pulse"
                    : "w-3 h-3 bg-gray-300 ring-2 ring-gray-100"
                }`}
              />
              {!isLast && (
                <div
                  className={`w-0.5 ${compact ? "h-4" : "h-6"} ${
                    isDone ? "bg-green-300" : "bg-gray-200"
                  }`}
                />
              )}
            </div>

            {/* Content */}
            <div className={`${compact ? "pb-1" : "pb-2"} -mt-0.5 min-w-0`}>
              <div className="flex items-center gap-2">
                <span
                  className={`text-xs font-semibold ${
                    isDone
                      ? "text-green-700"
                      : isCurrent
                      ? "text-[#2E3192]"
                      : "text-gray-400"
                  }`}
                >
                  {step.status}
                </span>
                {isDone && (
                  <span className="text-[9px] px-1.5 py-0.5 bg-green-100 text-green-600 rounded font-bold">
                    Done
                  </span>
                )}
                {isCurrent && (
                  <span className="text-[9px] px-1.5 py-0.5 bg-blue-100 text-[#2E3192] rounded font-bold animate-pulse">
                    Active
                  </span>
                )}
              </div>
              <p className="text-[10px] text-gray-400">{formatDate(step.created_at)}</p>
              {!compact && step.note && (
                <p className="text-[10px] text-gray-500 mt-0.5 truncate">{step.note}</p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default StatusHistoryTimeline;
