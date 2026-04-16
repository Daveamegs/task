import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { supabase, supabaseAdmin } from "../../lib/supabase";
import { isRateLimited, recordSubmission, isHoneypotFilled, recordFormLoad, isSubmittedTooFast } from "../../lib/antispam";
import Toast from "../components/Toast";
import PageMeta from "../components/PageMeta";
import { UserRole } from "../../types";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

type RegistrationRole = "Client" | "Agent";

const roleConfig: Record<RegistrationRole, {
  title: string;
  subtitle: string;
  badge: string;
  badgeColor: string;
  accentColor: string;
  buttonLabel: string;
}> = {
  Client: {
    title: "Create Client Account",
    subtitle: "Sign up as a client to request services from OneUs Global",
    badge: "Client Registration",
    badgeColor: "bg-blue-50 text-[#2E3192]",
    accentColor: "#2E3192",
    buttonLabel: "Create Client Account",
  },
  Agent: {
    title: "Apply as Agent",
    subtitle: "Join our network of vetted agents and start accepting tasks",
    badge: "Agent Application",
    badgeColor: "bg-green-50 text-green-700",
    accentColor: "#16a34a",
    buttonLabel: "Submit Agent Application",
  },
};

interface RegisterProps {
  onLogin?: (role: UserRole, userId: string) => void;
}

const Register: React.FC<RegisterProps> = ({ onLogin }) => {
  const [searchParams] = useSearchParams();
  const roleParam = searchParams.get("role");
  const registrationRole: RegistrationRole = roleParam === "agent" ? "Agent" : "Client";
  const config = roleConfig[registrationRole];

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [toast, setToast] = useState<{ message: string; variant: "info" | "success" | "warning" | "error" } | null>(null);

  const navigate = useNavigate();

  // Record form load time on mount for timing-based bot detection
  useEffect(() => {
    recordFormLoad();
  }, []);

  // Clear error when role tab switches
  useEffect(() => {
    setError("");
  }, [searchParams]);

  const handleRegister = async () => {
    if (isLoading) return;
    setError("");

    // Bot detection: honeypot — only bots fill this hidden field
    if (isHoneypotFilled(honeypot)) {
      setToast({ message: "Account created successfully! Redirecting to login...", variant: "success" });
      setTimeout(() => navigate("/login"), 2000);
      return;
    }

    // Bot detection: form submitted too quickly (under 3 seconds)
    if (isSubmittedTooFast()) {
      setToast({ message: "Account created successfully! Redirecting to login...", variant: "success" });
      setTimeout(() => navigate("/login"), 2000);
      return;
    }

    // Rate limiting
    if (isRateLimited()) {
      setError("Too many attempts. Please try again in a few minutes.");
      return;
    }

    // Validation
    if (!firstName.trim() || !lastName.trim() || !email.trim() || !password || !confirmPassword) {
      setError("Please fill in all required fields.");
      return;
    }
    if (!EMAIL_REGEX.test(email.trim())) {
      setError("Please enter a valid email address.");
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
    if (!agreedToTerms) {
      setError("You must agree to the Terms of Service and Privacy Policy.");
      return;
    }

    setIsLoading(true);
    recordSubmission();

    const normalizedEmail = email.trim().toLowerCase();
    const fullName = `${firstName.trim()} ${lastName.trim()}`;
    const metadata: Record<string, string> = {
      full_name: fullName,
      role: registrationRole,
    };
    if (registrationRole === "Agent") {
      if (phone.trim()) metadata.phone = phone.trim();
      if (location.trim()) metadata.location = location.trim();
    }

    try {
      let userId: string;
      let userEmail: string;
      let requiresEmailConfirmation = false;

      // ── Step 1: Create auth user ──────────────────────────────────────────
      // Try admin API first — pre-confirms email so login works immediately.
      const { data: adminData, error: adminError } = await supabaseAdmin.auth.admin.createUser({
        email: normalizedEmail,
        password,
        email_confirm: true,
        user_metadata: metadata,
      });

      if (adminData?.user) {
        // Admin API succeeded
        userId = adminData.user.id;
        userEmail = adminData.user.email!;
      } else {
        const adminMsg = (adminError?.message || "").toLowerCase();

        // Already registered — show helpful message
        if (adminMsg.includes("already") || adminMsg.includes("registered") || adminMsg.includes("unique") || adminMsg.includes("exists")) {
          setError("An account with this email already exists. Please login instead.");
          setIsLoading(false);
          return;
        }

        // Admin API unavailable (service key missing) — fall back to standard signUp
        const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: { data: metadata },
        });

        if (signUpError || !signUpData?.user) {
          const signUpMsg = (signUpError?.message || "Registration failed").toLowerCase();
          if (signUpMsg.includes("already") || signUpMsg.includes("registered") || signUpMsg.includes("unique") || signUpMsg.includes("exists")) {
            setError("An account with this email already exists. Please login instead.");
          } else {
            setError("Registration failed: " + (signUpError?.message || "Unknown error"));
          }
          setIsLoading(false);
          return;
        }

        userId = signUpData.user.id;
        userEmail = signUpData.user.email!;
        // No session means Supabase requires email confirmation before login
        requiresEmailConfirmation = !signUpData.session;
      }

      // ── Step 2: Create profile ────────────────────────────────────────────
      // Try admin client first (bypasses RLS). If it fails, try anon client
      // (requires INSERT RLS policy: auth.uid() = id).
      const profilePayload = {
        id: userId,
        email: userEmail,
        full_name: fullName,
        role: registrationRole,
      };

      const { error: adminProfileError } = await supabaseAdmin.from("profiles").insert(profilePayload);

      if (adminProfileError) {
        // Fallback: anon client (needs INSERT RLS policy on profiles table)
        const { error: anonProfileError } = await supabase.from("profiles").insert(profilePayload);

        if (anonProfileError) {
          // Both failed — roll back the auth user to avoid orphaned accounts
          console.error("Profile insert failed:", anonProfileError.message);
          await supabaseAdmin.auth.admin.deleteUser(userId).catch(() => {});
          setError("Account setup failed. Please try again.");
          setIsLoading(false);
          return;
        }
      }

      // ── Success ───────────────────────────────────────────────────────────
      setIsLoading(false);

      if (requiresEmailConfirmation) {
        setToast({
          message: "Account created! Check your email to confirm it, then you can log in.",
          variant: "info",
        });
        setTimeout(() => navigate("/login"), 4000);
        return;
      }

      // Auto sign-in for both Agent and Client, then redirect to dashboard
      const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });

      if (signInData?.user && !signInError) {
        const role = registrationRole === "Agent" ? UserRole.AGENT : UserRole.CLIENT;
        onLogin?.(role, signInData.user.id);
        navigate("/app");
      } else {
        // Auto sign-in failed — fall back to redirecting to login
        setToast({ message: "Account created! Redirecting to login...", variant: "success" });
        setTimeout(() => navigate("/login"), 2000);
      }
    } catch (err: any) {
      console.error("Registration exception:", err);
      setError("Unexpected error. Please try again.");
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-gray-50 min-h-screen flex items-center justify-center p-4">
      <PageMeta title={config.title} noindex />
      <div className="bg-white p-5 sm:p-8 md:p-10 rounded-2xl shadow-xl w-full max-w-md animate-fade-in border border-gray-100">
        <div className="text-center mb-8">
          <img
            src="/oneus-logo.png"
            className="h-12 w-auto mx-auto mb-4"
            alt="OneUs Logo"
          />
          <h2 className="text-3xl font-bold mb-2" style={{ color: config.accentColor }}>
            {config.title}
          </h2>
          <p className="text-gray-500 text-sm">{config.subtitle}</p>
          <div className={`mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-full ${config.badgeColor}`}>
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: config.accentColor }}></span>
            <span className="text-xs font-medium">{config.badge}</span>
          </div>
        </div>

        {/* Role switcher */}
        <div className="flex rounded-xl border border-gray-200 mb-6 overflow-hidden">
          <Link
            to="/register"
            className={`flex-1 text-center py-2.5 text-xs font-bold transition-colors ${
              registrationRole === "Client" ? "bg-[#2E3192] text-white" : "text-gray-500 hover:bg-gray-50"
            }`}
          >
            Register as Client
          </Link>
          <Link
            to="/register?role=agent"
            className={`flex-1 text-center py-2.5 text-xs font-bold transition-colors ${
              registrationRole === "Agent" ? "bg-green-600 text-white" : "text-gray-500 hover:bg-gray-50"
            }`}
          >
            Apply as Agent
          </Link>
        </div>

        <form
          onSubmit={(e) => { e.preventDefault(); handleRegister(); }}
          className="space-y-4"
        >
          {/* Honeypot — hidden from real users, bots will fill it */}
          <div aria-hidden="true" style={{ position: "absolute", left: "-9999px", top: "-9999px", opacity: 0, height: 0, overflow: "hidden" }}>
            <label htmlFor="company_url">Company URL</label>
            <input
              type="text"
              id="company_url"
              name="company_url"
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
            />
          </div>

          {/* First / Last Name */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase mb-1">First Name</label>
              <input
                type="text"
                className="w-full border border-gray-200 p-3 rounded-xl focus:outline-none focus:border-[#2E3192]"
                placeholder="John"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Last Name</label>
              <input
                type="text"
                className="w-full border border-gray-200 p-3 rounded-xl focus:outline-none focus:border-[#2E3192]"
                placeholder="Doe"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
              />
            </div>
          </div>

          {/* Email */}
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Email Address</label>
            <input
              type="email"
              className="w-full border border-gray-200 p-3 rounded-xl focus:outline-none focus:border-[#2E3192]"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          {/* Agent-only: Phone + Location */}
          {registrationRole === "Agent" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Phone Number</label>
                <input
                  type="tel"
                  className="w-full border border-gray-200 p-3 rounded-xl focus:outline-none focus:border-green-600"
                  placeholder="+234 800 000 0000"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Location / State</label>
                <input
                  type="text"
                  className="w-full border border-gray-200 p-3 rounded-xl focus:outline-none focus:border-green-600"
                  placeholder="Lagos, Nigeria"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                />
              </div>
            </div>
          )}

          {/* Password */}
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Password</label>
            <input
              type="password"
              className="w-full border border-gray-200 p-3 rounded-xl focus:outline-none focus:border-[#2E3192]"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {/* Confirm Password */}
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Confirm Password</label>
            <input
              type="password"
              className="w-full border border-gray-200 p-3 rounded-xl focus:outline-none focus:border-[#2E3192]"
              placeholder="••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>

          {/* Terms */}
          <div className="mt-4">
            <label className="flex items-start space-x-2 cursor-pointer">
              <input
                type="checkbox"
                className="mt-1 rounded border-gray-300 text-[#2E3192] focus:ring-[#2E3192]"
                checked={agreedToTerms}
                onChange={(e) => setAgreedToTerms(e.target.checked)}
              />
              <span className="text-xs text-gray-500">
                I agree to the{" "}
                <a href="/terms" target="_blank" rel="noopener noreferrer" className="text-[#2E3192] font-bold hover:underline" onClick={(e) => e.stopPropagation()}>
                  Terms of Service
                </a>{" "}
                and{" "}
                <a href="/privacy" target="_blank" rel="noopener noreferrer" className="text-[#2E3192] font-bold hover:underline" onClick={(e) => e.stopPropagation()}>
                  Privacy Policy
                </a>.
              </span>
            </label>
          </div>

          {error && <p className="text-red-500 text-sm text-center">{error}</p>}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full text-white p-4 rounded-xl font-bold shadow-lg hover:opacity-90 transition-opacity mt-6 disabled:opacity-50"
            style={{ backgroundColor: config.accentColor }}
          >
            {isLoading ? "Creating account..." : config.buttonLabel}
          </button>
        </form>

        <p className="text-center mt-6 text-sm text-gray-500">
          Already have an account?{" "}
          <Link to="/login" className="text-[#2E3192] font-bold hover:underline">Login</Link>
        </p>

        <div className="mt-4 text-center">
          {registrationRole === "Client" ? (
            <p className="text-xs text-gray-400">
              Want to join as an agent?{" "}
              <Link to="/register?role=agent" className="text-green-600 font-bold hover:underline">Apply here</Link>
            </p>
          ) : (
            <p className="text-xs text-gray-400">
              Looking to request services?{" "}
              <Link to="/register" className="text-[#2E3192] font-bold hover:underline">Register as client</Link>
            </p>
          )}
        </div>

        <div className="mt-6 pt-4 border-t border-gray-100 text-center">
          <Link to="/" className="text-xs text-gray-400 hover:text-gray-600">&larr; Back to Home</Link>
        </div>
      </div>

      {toast && (
        <Toast message={toast.message} variant={toast.variant} onDismiss={() => setToast(null)} />
      )}
    </div>
  );
};

export default Register;
