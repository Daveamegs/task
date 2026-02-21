import React, { useEffect, useState } from "react";

interface ToastProps {
  message: string;
  onDismiss: () => void;
  duration?: number;
  variant?: "info" | "success" | "warning" | "error";
}

const variantStyles: Record<string, { bg: string; icon: string }> = {
  info: { bg: "bg-[#2E3192] text-white", icon: "\u2139\uFE0F" },
  success: { bg: "bg-green-600 text-white", icon: "\u2705" },
  warning: { bg: "bg-orange-500 text-white", icon: "\u26A0\uFE0F" },
  error: { bg: "bg-red-600 text-white", icon: "\u274C" },
};

const Toast: React.FC<ToastProps> = ({ message, onDismiss, duration = 3500, variant = "info" }) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    requestAnimationFrame(() => setVisible(true));
    const timer = setTimeout(() => {
      setVisible(false);
      setTimeout(onDismiss, 300);
    }, duration);
    return () => clearTimeout(timer);
  }, [duration, onDismiss]);

  const style = variantStyles[variant] || variantStyles.info;

  return (
    <div
      className={`fixed bottom-6 right-6 z-[9999] flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-2xl text-sm font-bold transition-all duration-300 ${style.bg} ${
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
      }`}
      style={{ maxWidth: 420 }}
    >
      <span className="text-lg flex-shrink-0">{style.icon}</span>
      <span className="leading-snug">{message}</span>
      <button
        onClick={() => { setVisible(false); setTimeout(onDismiss, 300); }}
        className="ml-2 text-white/60 hover:text-white transition-colors flex-shrink-0 text-xs"
      >
        &#10005;
      </button>
    </div>
  );
};

export default Toast;
