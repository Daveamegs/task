import React, { useState, useEffect, useCallback, useRef } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { supabase } from "./lib/supabase";

import MarketingLayout from "./marketing/MarketingLayout";
import Home from "./marketing/pages/Home";
import Services from "./marketing/pages/Services";
import HowItWorks from "./marketing/pages/HowItWorks";
import About from "./marketing/pages/About";
import Contact from "./marketing/pages/Contact";
import Pricing from "./marketing/pages/Pricing";
import Terms from "./marketing/pages/Terms";
import Privacy from "./marketing/pages/Privacy";

import PlatformLayout from "./platform/PlatformLayout";
import Login from "./platform/auth/Login";
import Register from "./platform/auth/Register";
import ForgotPassword from "./platform/auth/ForgotPassword";
import ResetPassword from "./platform/auth/ResetPassword";

import ClientDashboard from "./platform/dashboards/ClientDashboard";
import AdminDashboard from "./platform/dashboards/AdminDashboard";
import ManagerDashboard from "./platform/dashboards/ManagerDashboard";
import AgentDashboard from "./platform/dashboards/AgentDashboard";

import ManageTasks from "./platform/admin/ManageTasks";
import UserDirectory from "./platform/admin/UserDirectory";
import AuditLogs from "./platform/admin/AuditLogs";
import InvoiceManagement from "./platform/admin/InvoiceManagement";
import PaymentManagement from "./platform/admin/PaymentManagement";
import AgentManagement from "./platform/admin/AgentManagement";
import ManagerManagement from "./platform/admin/ManagerManagement";
import RoleManagement from "./platform/admin/RoleManagement";
import Reports from "./platform/admin/Reports";
import Settings from "./platform/admin/Settings";
import AdminNotifications from "./platform/admin/AdminNotifications";
import ServiceTypes from "./platform/admin/ServiceTypes";
import TargetStates from "./platform/admin/TargetStates";
import SupportTickets from "./platform/admin/SupportTickets";

import ClientTasks from "./platform/client/ClientTasks";
import ClientInvoices from "./platform/client/ClientInvoices";
import ClientNotifications from "./platform/client/ClientNotifications";
import ClientProfile from "./platform/client/ClientProfile";
import ClientReports from "./platform/client/ClientReports";

import AgentTasks from "./platform/agent/AgentTasks";
import AgentNotifications from "./platform/agent/AgentNotifications";
import AgentProfile from "./platform/agent/AgentProfile";
import AgentDocuments from "./platform/agent/AgentDocuments";

import ManagerTeam from "./platform/manager/ManagerTeam";
import ManagerAssignments from "./platform/manager/ManagerAssignments";
import ManagerNotifications from "./platform/manager/ManagerNotifications";
import ManagerReports from "./platform/manager/ManagerReports";
import ManagerApprovals from "./platform/manager/ManagerApprovals";

import NotFound from "./platform/components/NotFound";
import Gone from "./platform/components/Gone";
import HelpSupport from "./platform/components/HelpSupport";
import { UserRole } from "./types";

const App: React.FC = () => {
  const [user, setUser] = useState<{ id: string; role: UserRole } | null>(null);
  const [sessionChecked, setSessionChecked] = useState(false);

  const IDLE_TIMEOUT = 30 * 60 * 1000; // 30 minutes
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleLogoutSilent = useCallback(() => {
    setUser(null);
    localStorage.removeItem("oneus_auth");
    localStorage.removeItem("oneus_remember_me");
    supabase.auth.signOut().catch(() => {});
  }, []);

  // Reset idle timer on user activity (skip if Remember Me is active)
  const resetIdleTimer = useCallback(() => {
    const rememberMe = localStorage.getItem("oneus_remember_me") === "true";
    if (rememberMe) return; // Don't auto-logout when Remember Me is checked
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    idleTimerRef.current = setTimeout(() => {
      handleLogoutSilent();
    }, IDLE_TIMEOUT);
  }, [handleLogoutSilent]);

  // Restore login from localStorage and re-validate role from DB
  useEffect(() => {
    const savedUser = localStorage.getItem("oneus_auth");
    if (!savedUser) {
      setSessionChecked(true);
      return;
    }
    // getSession() handles local token refresh before hitting the API,
    // so it recovers sessions that expired while the tab was idle.
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      const authUser = session?.user;
      if (authUser) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", authUser.id)
          .single();

        if (profile) {
          // Normalize legacy "Customer" role to "Client"
          const role = profile.role === "Customer" ? "Client" : profile.role;
          const validRoles = Object.values(UserRole) as string[];
          if (validRoles.includes(role)) {
            const restored = { id: authUser.id, role: role as UserRole };
            setUser(restored);
            localStorage.setItem("oneus_auth", JSON.stringify(restored));
          } else {
            // Invalid role — clear session
            localStorage.removeItem("oneus_auth");
            localStorage.removeItem("oneus_remember_me");
          }
        } else {
          localStorage.removeItem("oneus_auth");
          localStorage.removeItem("oneus_remember_me");
        }
      } else {
        // Session expired — clear stale localStorage
        localStorage.removeItem("oneus_auth");
        localStorage.removeItem("oneus_remember_me");
      }
      setSessionChecked(true);
    });
  }, []);

  // Listen for Supabase auth state changes (session expiry, token refresh failures)
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event) => {
      if (event === "SIGNED_OUT") {
        // If "Remember Me" is active, try to recover the session before giving up
        const rememberMe = localStorage.getItem("oneus_remember_me") === "true";
        if (rememberMe) {
          const { data: { session } } = await supabase.auth.getSession();
          if (session) return; // Session recovered — don't log out
        }
        handleLogoutSilent();
      }
    });
    return () => subscription.unsubscribe();
  }, [handleLogoutSilent]);

  // Refresh Supabase session when tab becomes visible after idle
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === "visible" && user) {
        supabase.auth.getSession();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [user]);

  // Idle timeout - track user activity
  useEffect(() => {
    if (!user) return;
    const events = ["mousedown", "keydown", "scroll", "touchstart"];
    events.forEach((e) => window.addEventListener(e, resetIdleTimer));
    resetIdleTimer(); // start the timer
    return () => {
      events.forEach((e) => window.removeEventListener(e, resetIdleTimer));
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    };
  }, [user, resetIdleTimer]);

  const handleLogin = (role: UserRole, userId?: string) => {
    const newUser = { id: userId || "unknown", role };
    setUser(newUser);
    localStorage.setItem("oneus_auth", JSON.stringify(newUser));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem("oneus_auth");
    localStorage.removeItem("oneus_remember_me");
    supabase.auth.signOut().catch(() => {});
  };

  // Show loading screen while validating session
  if (!sessionChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-[#2E3192] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm text-gray-500 font-medium">Verifying session...</p>
        </div>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        {/* ========== MARKETING SITE ========== */}
        <Route path="/" element={<MarketingLayout />}>
          <Route index element={<Home />} />
          <Route path="services" element={<Services />} />
          <Route path="how-it-works" element={<HowItWorks />} />
          <Route path="pricing" element={<Pricing />} />
          <Route path="about" element={<About />} />
          <Route path="contact" element={<Contact />} />
          <Route path="terms" element={<Terms />} />
          <Route path="privacy" element={<Privacy />} />
        </Route>

        {/* ========== AUTH ========== */}
        <Route
          path="/login"
          element={<Login onLogin={handleLogin} />}
        />
        {/* Legacy redirects */}
        <Route path="/portal-selection" element={<Navigate to="/login" replace />} />
        <Route path="/login/:portal" element={<Navigate to="/login" replace />} />
        {/* Isolated internal login routes — not linked from public pages */}
        <Route path="/admin/login" element={<Login onLogin={handleLogin} portalType="admin" />} />
        <Route path="/manager/login" element={<Login onLogin={handleLogin} portalType="manager" />} />
        <Route path="/register" element={<Register onLogin={handleLogin} />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        {/* ========== APP ========== */}
        <Route
          path="/app"
          element={
            user ? (
              <PlatformLayout user={user} onLogout={handleLogout} />
            ) : (
              <Navigate to="/login" />
            )
          }
        >
          {/* Dashboard router by role */}
          <Route
            index
            element={
              user?.role === UserRole.CLIENT ? (
                <ClientDashboard />
              ) : user?.role === UserRole.ADMIN ||
                user?.role === UserRole.SUPER_ADMIN ? (
                <AdminDashboard />
              ) : user?.role === UserRole.MANAGER ? (
                <ManagerDashboard />
              ) : (
                <AgentDashboard />
              )
            }
          />

          {/* ========== CLIENT ROUTES ========== */}
          <Route path="tasks" element={<ClientTasks />} />
          <Route path="invoices" element={<ClientInvoices />} />
          <Route path="notifications" element={<ClientNotifications />} />
          <Route path="reports" element={<ClientReports />} />
          <Route path="profile" element={<ClientProfile />} />

          {/* ========== MANAGER ROUTES ========== */}
          <Route path="team" element={<ManagerTeam />} />
          <Route path="approvals" element={<ManagerApprovals />} />
          <Route path="assignments" element={<ManagerAssignments />} />
          <Route path="manager-notifications" element={<ManagerNotifications />} />
          <Route path="manager-reports" element={<ManagerReports />} />
          <Route path="manager-profile" element={<ClientProfile />} />

          {/* ========== AGENT ROUTES ========== */}
          <Route path="agent-tasks" element={<AgentTasks />} />
          <Route path="agent-notifications" element={<AgentNotifications />} />
          <Route path="agent-documents" element={<AgentDocuments />} />
          <Route path="agent-profile" element={<AgentProfile />} />

          {/* ========== ADMIN ROUTES ========== */}
          <Route path="manage-tasks" element={<ManageTasks />} />
          <Route path="users" element={<UserDirectory />} />
          <Route path="logs" element={<AuditLogs />} />
          <Route path="invoices-admin" element={<InvoiceManagement />} />
          <Route path="payments" element={<PaymentManagement />} />
          <Route path="agents" element={<AgentManagement />} />
          <Route path="managers" element={<ManagerManagement />} />
          <Route path="roles" element={<RoleManagement />} />
          <Route path="reports-admin" element={<Reports />} />
          <Route path="settings" element={<Settings />} />
          <Route path="notifications-admin" element={<AdminNotifications />} />
          <Route path="service-types" element={<ServiceTypes />} />
          <Route path="target-states" element={<TargetStates />} />
          <Route path="support-tickets" element={<SupportTickets />} />
          <Route path="admin-profile" element={<ClientProfile />} />

          {/* ========== SHARED ROUTES (all roles) ========== */}
          <Route path="help" element={<HelpSupport />} />
        </Route>
        {/* ========== 410 GONE (legacy/spam paths redirected here) ========== */}
        <Route path="/gone" element={<Gone />} />
        {/* ========== CATCH-ALL 404 ========== */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
