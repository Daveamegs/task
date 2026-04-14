import React, { useEffect } from "react";
import { Link } from "react-router-dom";

const Gone: React.FC = () => {
  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    return () => { document.head.removeChild(meta); };
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="text-center max-w-md">
        <h1 className="text-6xl font-bold text-gray-300 mb-4">410</h1>
        <h2 className="text-xl font-semibold text-gray-800 mb-2">Page Removed</h2>
        <p className="text-gray-500 mb-8">
          This page has been permanently removed and is no longer available.
        </p>
        <Link
          to="/"
          className="inline-block bg-[#2E3192] text-white px-6 py-3 rounded-xl font-bold shadow-lg hover:opacity-90 transition-opacity"
        >
          Go to Homepage
        </Link>
      </div>
    </div>
  );
};

export default Gone;
