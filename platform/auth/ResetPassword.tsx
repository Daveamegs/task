import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../../lib/supabase";
import PageMeta from "../components/PageMeta";

const ResetPassword: React.FC = () => {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();

  const handleReset = async () => {
    if (isLoading) return;
    setError("");

    if (!password || !confirmPassword) {
      setError("Please fill in all fields.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setIsLoading(true);

    const { error: updateError } = await supabase.auth.updateUser({
      password,
    });

    setIsLoading(false);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setSuccess(true);
    setTimeout(() => navigate("/login"), 3000);
  };

  if (success) {
    return (
      <div className="bg-gray-50 min-h-screen flex items-center justify-center p-4">
        <div className="bg-white p-5 sm:p-8 md:p-10 rounded-2xl shadow-xl w-full max-w-md animate-fade-in border border-gray-100 text-center">
          <div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-6 text-3xl">
            &#x2714;
          </div>
          <h2 className="text-3xl font-bold text-[#2E3192] mb-2">
            Password Updated
          </h2>
          <p className="text-gray-500 text-sm mb-6">
            Your password has been reset successfully. Redirecting to login...
          </p>
          <Link
            to="/login"
            className="text-sm font-bold text-[#2E3192] hover:underline"
          >
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 min-h-screen flex items-center justify-center p-4">
      <PageMeta title="Reset Password" noindex />
      <div className="bg-white p-5 sm:p-8 md:p-10 rounded-2xl shadow-xl w-full max-w-md animate-fade-in border border-gray-100">
        <div className="text-center mb-8">
          <img
            src="/oneus-logo.png"
            className="h-12 w-auto mx-auto mb-4"
            alt="OneUs Logo"
          />
          <h2 className="text-3xl font-bold text-[#2E3192] mb-2">
            Reset Password
          </h2>
          <p className="text-gray-500 text-sm">
            Enter your new password below
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleReset();
          }}
          className="space-y-5"
        >
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
              New Password
            </label>
            <input
              type="password"
              className="w-full border border-gray-200 p-3 rounded-xl focus:outline-none focus:border-[#2E3192] focus:ring-2 focus:ring-blue-100 transition-all"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
              Confirm New Password
            </label>
            <input
              type="password"
              className="w-full border border-gray-200 p-3 rounded-xl focus:outline-none focus:border-[#2E3192] focus:ring-2 focus:ring-blue-100 transition-all"
              placeholder="••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>

          {error && (
            <p className="text-red-500 text-sm text-center">{error}</p>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-[#2E3192] text-white p-4 rounded-xl font-bold shadow-lg shadow-blue-900/20 hover:opacity-90 transition-all disabled:opacity-50"
          >
            {isLoading ? "Updating..." : "Update Password"}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-gray-100 text-center">
          <Link
            to="/login"
            className="text-xs text-gray-400 hover:text-gray-600"
          >
            &larr; Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;
