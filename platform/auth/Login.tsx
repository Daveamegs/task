import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import PageMeta from "../components/PageMeta";
import { supabase, supabaseAdmin } from "../../lib/supabase";
import { UserRole } from "../../types";

const VALID_ROLES = new Set<string>(Object.values(UserRole));

interface LoginProps {
  onLogin: (role: UserRole, userId?: string) => void;
  portalType?: "admin" | "manager";
}

const portalConfig = {
  admin: {
    title: "Admin Portal",
    subtitle: "Internal administration access",
    badge: "Admin Access",
    allowedRoles: new Set([UserRole.ADMIN, UserRole.SUPER_ADMIN]),
    denyMessage: "This portal is restricted to administrators.",
  },
  manager: {
    title: "Manager Portal",
    subtitle: "Internal management access",
    badge: "Manager Access",
    allowedRoles: new Set([UserRole.MANAGER]),
    denyMessage: "This portal is restricted to managers.",
  },
};

const Login: React.FC<LoginProps> = ({ onLogin, portalType }) => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [rememberMe, setRememberMe] = useState(false);

  const handleLogin = async () => {
    if (isLoading) return;

    if (!email.trim() || !password) {
      setError("Please fill in all fields.");
      return;
    }

    setIsLoading(true);
    setError("");

    // ── Step 1: Sign in with Supabase Auth ───────────────────────────────
    const { data, error: authError } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (authError || !data.user) {
      const msg = authError?.message || "Login failed";
      if (
        msg.toLowerCase().includes("invalid login") ||
        msg.toLowerCase().includes("invalid credentials") ||
        msg.toLowerCase().includes("invalid email or password")
      ) {
        setError("Incorrect email or password. Please try again.");
      } else if (msg.toLowerCase().includes("email not confirmed")) {
        setError("Please confirm your email address before logging in. Check your inbox.");
      } else {
        setError(msg);
      }
      setIsLoading(false);
      return;
    }

    // ── Step 2: Fetch profile (anon client, falls back to admin) ─────────
    let profile: { role: string } | null = null;

    const { data: anonProfile, error: anonProfileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", data.user.id)
      .single();

    if (anonProfile) {
      profile = anonProfile;
    } else {
      // Anon client failed (RLS blocking or profile doesn't exist yet) — try admin
      const { data: adminProfile } = await supabaseAdmin
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .single();
      profile = adminProfile;
    }

    if (!profile) {
      // Profile doesn't exist — this is an orphaned auth account
      // Sign them out to avoid a broken half-logged-in state
      await supabase.auth.signOut().catch(() => {});
      setError("Account setup is incomplete. Please register again or contact support.");
      setIsLoading(false);
      return;
    }

    // ── Step 3: Validate role ────────────────────────────────────────────
    // Normalize legacy and case variations
    let normalizedRole = profile.role;
    if (normalizedRole === "Customer") normalizedRole = "Client";
    // Capitalize first letter of each word for safety (e.g. "agent" → "Agent")
    normalizedRole = normalizedRole
      .split(" ")
      .map((w: string) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(" ");
    // Fix "Super admin" → "Super Admin"
    if (normalizedRole === "Super admin") normalizedRole = "Super Admin";

    if (!VALID_ROLES.has(normalizedRole)) {
      await supabase.auth.signOut().catch(() => {});
      setError("Your account role is not recognized. Please contact support.");
      setIsLoading(false);
      return;
    }

    // ── Step 4: Portal-specific access check ────────────────────────────
    const portal = portalType ? portalConfig[portalType] : null;
    if (portal && !portal.allowedRoles.has(normalizedRole as UserRole)) {
      await supabase.auth.signOut().catch(() => {});
      setError(portal.denyMessage);
      setIsLoading(false);
      return;
    }

    // ── Step 4b: Public login — restrict to Client and Agent only ────────
    const publicOnlyRoles = new Set<UserRole>([UserRole.CLIENT, UserRole.AGENT]);
    if (!portalType && !publicOnlyRoles.has(normalizedRole as UserRole)) {
      await supabase.auth.signOut().catch(() => {});
      setError("This login is for clients and agents only. Contact support if you need assistance.");
      setIsLoading(false);
      return;
    }

    // ── Step 5: Persist session preference ──────────────────────────────
    if (rememberMe) {
      localStorage.setItem("oneus_remember_me", "true");
    } else {
      localStorage.removeItem("oneus_remember_me");
    }

    onLogin(normalizedRole as UserRole, data.user.id);
    navigate("/app");
  };

  const portal = portalType ? portalConfig[portalType] : null;

  return (
    <div className="bg-gray-50 min-h-screen flex items-center justify-center p-4">
      <PageMeta title={portal ? portal.title : "Login"} noindex />
      <div className="bg-white p-5 sm:p-8 md:p-10 rounded-2xl shadow-xl w-full max-w-md animate-fade-in border border-gray-100">
        <div className="text-center mb-8">
          <img src="/oneus-logo.png" className="h-12 w-auto mx-auto mb-4" alt="OneUs Logo" />
          <h2 className="text-3xl font-bold text-[#2E3192] mb-2">
            {portal ? portal.title : "Welcome Back"}
          </h2>
          <p className="text-gray-500 text-sm">
            {portal ? portal.subtitle : "Sign in to your OneUs account"}
          </p>
          {portal && (
            <div className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 bg-blue-50 rounded-full">
              <span className="w-2 h-2 bg-[#2E3192] rounded-full"></span>
              <span className="text-xs font-medium text-[#2E3192]">{portal.badge}</span>
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => { e.preventDefault(); handleLogin(); }}
          className="space-y-5"
        >
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Email Address</label>
            <input
              type="email"
              className="w-full border border-gray-200 p-3 rounded-xl focus:outline-none focus:border-[#2E3192] focus:ring-2 focus:ring-blue-100 transition-all"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Password</label>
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
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded border-gray-300 text-[#2E3192] focus:ring-[#2E3192]"
              />
              <span className="text-gray-600">Remember me</span>
            </label>
            <Link to="/forgot-password" className="text-[#2E3192] font-bold hover:underline">
              Forgot password?
            </Link>
          </div>

          {error && <p className="text-red-500 text-sm text-center">{error}</p>}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-[#2E3192] text-white p-4 rounded-xl font-bold shadow-lg shadow-blue-900/20 hover:opacity-90 transition-all disabled:opacity-50"
          >
            {isLoading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        {/* Client/Agent registration links — hidden on portal pages */}
        {!portalType && (
          <div className="mt-6 space-y-3">
            <p className="text-center text-xs text-gray-400 uppercase font-bold tracking-wider">New to OneUs?</p>
            <div className="grid grid-cols-2 gap-3">
              <Link
                to="/register"
                className="flex flex-col items-center gap-1.5 p-3 rounded-xl border border-gray-200 hover:border-[#2E3192] hover:bg-blue-50/30 transition-all text-center"
              >
                <svg className="w-5 h-5 text-[#2E3192]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                <span className="text-xs font-bold text-gray-800">Register as Client</span>
                <span className="text-[10px] text-gray-400">Request services</span>
              </Link>
              <Link
                to="/register?role=agent"
                className="flex flex-col items-center gap-1.5 p-3 rounded-xl border border-gray-200 hover:border-green-500 hover:bg-green-50/30 transition-all text-center"
              >
                <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
                <span className="text-xs font-bold text-gray-800">Become an Agent</span>
                <span className="text-[10px] text-gray-400">Join our network</span>
              </Link>
            </div>
          </div>
        )}

        <div className="mt-6 pt-4 border-t border-gray-100 text-center">
          {portalType ? (
            <Link to="/login" className="text-xs text-gray-400 hover:text-gray-600">&larr; Back to Login</Link>
          ) : (
            <Link to="/" className="text-xs text-gray-400 hover:text-gray-600">&larr; Back to Home</Link>
          )}
        </div>
      </div>
    </div>
  );
};

export default Login;
