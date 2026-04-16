import React from "react";

const statusStyles: Record<string, string> = {
  Draft: "bg-gray-100 text-gray-600",
  Submitted: "bg-orange-100 text-orange-700",
  "Pending Invoice": "bg-yellow-100 text-yellow-700",
  Invoiced: "bg-blue-100 text-blue-700",
  "Payment Pending": "bg-amber-100 text-amber-700",
  Paid: "bg-emerald-100 text-emerald-700",
  Assigned: "bg-indigo-100 text-indigo-700",
  "In Progress": "bg-purple-100 text-purple-700",
  "Awaiting Report": "bg-cyan-100 text-cyan-700",
  Completed: "bg-green-100 text-green-700",
  Closed: "bg-gray-100 text-gray-500",
  // Generic statuses
  active: "bg-green-100 text-green-700",
  inactive: "bg-gray-100 text-gray-500",
  draft: "bg-gray-100 text-gray-500",
  paid: "bg-green-100 text-green-700",
  unpaid: "bg-orange-100 text-orange-700",
  overdue: "bg-red-100 text-red-700",
  pending: "bg-orange-100 text-orange-700",
  pending_payment: "bg-amber-100 text-amber-700",
  verified: "bg-green-100 text-green-700",
  rejected: "bg-red-100 text-red-700",
  available: "bg-green-100 text-green-700",
  offline: "bg-gray-100 text-gray-500",
  suspended: "bg-red-100 text-red-700",
  // Audit log action types
  Login: "bg-blue-100 text-blue-700",
  Create: "bg-green-100 text-green-700",
  Update: "bg-yellow-100 text-yellow-700",
  Delete: "bg-red-100 text-red-700",
};

interface StatusBadgeProps {
  status: string;
  className?: string;
}

const pulseStatuses = new Set([
  "Invoiced",
  "Payment Pending",
  "unpaid",
  "pending",
  "pending_payment",
]);

const StatusBadge: React.FC<StatusBadgeProps> = ({ status, className = "" }) => {
  const style = statusStyles[status] || "bg-gray-100 text-gray-600";
  const shouldPulse = pulseStatuses.has(status);
  return (
    <span
      className={`px-3 py-1 rounded text-[10px] font-bold uppercase tracking-wide ${style} ${
        shouldPulse ? "animate-pulse" : ""
      } ${className}`}
    >
      {status === "pending_payment" ? "Pending Payment" : status}
    </span>
  );
};

export default StatusBadge;
