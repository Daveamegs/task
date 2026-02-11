import React, { useEffect, useState } from "react";

interface ToastProps {
  message: string;
  onDismiss: () => void;
  duration?: number;
  variant?: "info" | "success" | "warning" | "error";
}

const variantStyles: Record<string, string> = {
  info: "bg-[#2E3192] text-white",
  success: "bg-green-600 text-white",
  warning: "bg-orange-500 text-white",
  error: "bg-red-600 text-white",
};

const Toast: React.FC<ToastProps> = ({ message, onDismiss, duration = 3000, variant = "info" }) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Trigger slide-up on mount
    requestAnimationFrame(() => setVisible(true));
    const timer = setTimeout(() => {
      setVisible(false);
      setTimeout(onDismiss, 300); // Wait for exit animation
    }, duration);
    return () => clearTimeout(timer);
  }, [duration, onDismiss]);

  return (
    <div
      className={`fixed bottom-6 right-6 z-[999] px-6 py-3 rounded-xl shadow-lg text-sm font-bold transition-all duration-300 ${variantStyles[variant]} ${
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
      }`}
    >
      {message}
    </div>
  );
};

export default Toast;
