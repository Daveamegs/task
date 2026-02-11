import React from "react";

interface BulkAction {
  label: string;
  onClick: () => void;
  variant?: "primary" | "danger" | "default";
}

interface BulkSelectionToolbarProps {
  selectedCount: number;
  totalCount: number;
  onSelectAll: () => void;
  onDeselectAll: () => void;
  actions: BulkAction[];
}

const BulkSelectionToolbar: React.FC<BulkSelectionToolbarProps> = ({
  selectedCount,
  totalCount,
  onSelectAll,
  onDeselectAll,
  actions,
}) => {
  if (selectedCount === 0) return null;

  const variantStyles: Record<string, string> = {
    primary: "bg-[#2E3192] text-white hover:bg-[#252780]",
    danger: "bg-red-500 text-white hover:bg-red-600",
    default: "bg-gray-200 text-gray-700 hover:bg-gray-300",
  };

  return (
    <div className="flex items-center gap-3 px-4 py-2 bg-orange-50 border border-orange-200 rounded-lg animate-[fadeIn_0.2s_ease-in]">
      <input
        type="checkbox"
        checked={selectedCount === totalCount}
        onChange={selectedCount === totalCount ? onDeselectAll : onSelectAll}
        className="accent-[#2E3192]"
      />
      <span className="text-sm font-medium text-gray-700">
        {selectedCount} of {totalCount} selected
      </span>
      <div className="flex gap-2 ml-auto">
        {actions.map((action) => (
          <button
            key={action.label}
            onClick={action.onClick}
            className={`px-3 py-1.5 rounded text-xs font-bold transition-colors ${
              variantStyles[action.variant || "default"]
            }`}
          >
            {action.label}
          </button>
        ))}
        <button
          onClick={onDeselectAll}
          className="px-3 py-1.5 rounded text-xs font-bold text-gray-500 hover:text-gray-700"
        >
          Cancel
        </button>
      </div>
    </div>
  );
};

export default BulkSelectionToolbar;
