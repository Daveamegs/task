import React, { useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../../lib/supabase";
import PageMeta from "../components/PageMeta";

const ForgotPassword: React.FC = () => {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    if (!email) {
      setError("Please enter your email address.");
      return;
    }

    setIsLoading(true);
    setError("");

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(
      email,
      { redirectTo: `${window.location.origin}/reset-password` }
    );

    setIsLoading(false);

    if (resetError) {
      setError(resetError.message);
      return;
    }

    setIsSent(true);
  };

  if (isSent) {
    return (
      <div className="bg-gray-50 min-h-screen flex items-center justify-center p-4">
        <div className="bg-white p-5 sm:p-8 md:p-10 rounded-2xl shadow-xl w-full max-w-md animate-fade-in border border-gray-100 text-center">
          <div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-6 text-3xl">
            &#x2709;
          </div>
          <h2 className="text-3xl font-bold text-[#2E3192] mb-2">
            Check Your Email
          </h2>
          <p className="text-gray-500 text-sm mb-6">
            We've sent password reset instructions to{" "}
            <span className="font-bold text-gray-700">{email}</span>. Please
            check your inbox and follow the link to reset your password.
          </p>
          <Link
            to="/login"
            className="text-sm font-bold text-[#2E3192] hover:underline"
          >
            &larr; Back to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 min-h-screen flex items-center justify-center p-4">
      <PageMeta title="Forgot Password" noindex />
      <div className="bg-white p-5 sm:p-8 md:p-10 rounded-2xl shadow-xl w-full max-w-md animate-fade-in border border-gray-100">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-[#2E3192] mb-2">
            Forgot Password?
          </h2>
          <p className="text-gray-500 text-sm">
            Enter your email to receive recovery instructions
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit();
          }}
          className="space-y-6"
        >
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
              Email Address
            </label>
            <input
              type="email"
              className="w-full border border-gray-200 p-4 rounded-xl focus:outline-none focus:border-[#2E3192] focus:ring-2 focus:ring-blue-100 transition-all font-medium"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          {error && (
            <p className="text-red-500 text-sm text-center">{error}</p>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-[#2E3192] text-white p-4 rounded-xl font-bold shadow-lg shadow-blue-900/20 hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {isLoading ? "Sending..." : "Send Reset Link"}
          </button>
        </form>

        <div className="mt-8 text-center">
          <Link
            to="/login"
            className="text-sm font-bold text-gray-400 hover:text-[#2E3192] transition-colors"
          >
            &larr; Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
