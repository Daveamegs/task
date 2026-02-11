import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "../../lib/supabase";

const Login: React.FC<{ onLogin: (role: string, userId?: string) => void }> = ({ onLogin }) => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async () => {
    if (!email || !password) {
      setError("Please fill in all fields.");
      return;
    }

    setIsLoading(true);
    setError("");

    const { data, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError || !data.user) {
      setError(authError?.message || "Login failed");
      setIsLoading(false);
      return;
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", data.user.id)
      .single();

    if (profileError || !profile) {
      setError("Profile not found. Contact admin.");
      setIsLoading(false);
      return;
    }

    onLogin(profile.role, data.user.id);
    navigate("/app");
  };

  return (
    <div className="bg-gray-50 min-h-screen flex items-center justify-center p-4">
      <div className="bg-white p-10 rounded-2xl shadow-xl w-full max-w-md animate-fade-in border border-gray-100">
        <div className="text-center mb-8">
          <img
            src="/oneus-logo.png"
            className="h-12 w-auto mx-auto mb-4"
            alt="OneUs Logo"
          />
          <h2 className="text-3xl font-bold text-[#2E3192] mb-2">
            Welcome Back
          </h2>
          <p className="text-gray-500 text-sm">
            Sign in to your OneUs account
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleLogin();
          }}
          className="space-y-5"
        >
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
              Email Address
            </label>
            <input
              type="email"
              className="w-full border border-gray-200 p-3 rounded-xl focus:outline-none focus:border-[#2E3192] focus:ring-2 focus:ring-blue-100 transition-all"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
              Password
            </label>
            <input
              type="password"
              className="w-full border border-gray-200 p-3 rounded-xl focus:outline-none focus:border-[#2E3192] focus:ring-2 focus:ring-blue-100 transition-all"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <div className="flex items-center justify-between text-xs">
            <label className="flex items-center space-x-2 cursor-pointer">
              <input
                type="checkbox"
                className="rounded border-gray-300 text-[#2E3192] focus:ring-[#2E3192]"
              />
              <span className="text-gray-600">Remember me</span>
            </label>
            <Link
              to="/forgot-password"
              className="text-[#2E3192] font-bold hover:underline"
            >
              Forgot password?
            </Link>
          </div>

          {error && (
            <p className="text-red-500 text-sm text-center">{error}</p>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-[#2E3192] text-white p-4 rounded-xl font-bold shadow-lg shadow-blue-900/20 hover:opacity-90 transition-all disabled:opacity-50"
          >
            {isLoading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p className="text-center mt-6 text-sm text-gray-500">
          Don't have an account?{" "}
          <Link
            to="/register"
            className="text-[#2E3192] font-bold hover:underline"
          >
            Register
          </Link>
        </p>

        <div className="mt-8 pt-6 border-t border-gray-100 text-center">
          <Link
            to="/"
            className="text-xs text-gray-400 hover:text-gray-600"
          >
            &larr; Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Login;
