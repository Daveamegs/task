import React from "react";

interface AdminStatsCardProps {
  label: string;
  value: string | number;
  icon?: string;
  trend?: string;
  trendUp?: boolean;
  valueColor?: string;
}

const AdminStatsCard: React.FC<AdminStatsCardProps> = ({
  label,
  value,
  icon,
  trend,
  trendUp,
  valueColor,
}) => {
  return (
    <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
      <div className="flex justify-between items-start mb-3">
        {icon && (
          <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center text-lg">
            {icon}
          </div>
        )}
      </div>
      <h4 className="text-gray-400 text-[10px] font-black uppercase tracking-widest mb-2">
        {label}
      </h4>
      <p
        className="text-3xl font-black mb-1"
        style={{ color: valueColor || "#2E3192" }}
      >
        {value}
      </p>
      {trend && (
        <p
          className={`text-[10px] font-bold uppercase ${
            trendUp === true
              ? "text-green-600"
              : trendUp === false
              ? "text-red-600"
              : "text-gray-500"
          }`}
        >
          {trendUp === true && "\u25B2 "}
          {trendUp === false && "\u25BC "}
          {trend}
        </p>
      )}
    </div>
  );
};

export default AdminStatsCard;
