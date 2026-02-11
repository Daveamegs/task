import React, { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import MarketingLayout from "./marketing/MarketingLayout";
import Home from "./marketing/pages/Home";
import Services from "./marketing/pages/Services";
import HowItWorks from "./marketing/pages/HowItWorks";
import About from "./marketing/pages/About";
import Contact from "./marketing/pages/Contact";
import Pricing from "./marketing/pages/Pricing";

import PlatformLayout from "./platform/PlatformLayout";
import Login from "./platform/auth/Login";
import Register from "./platform/auth/Register";
import ForgotPassword from "./platform/auth/ForgotPassword";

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

import ClientTasks from "./platform/client/ClientTasks";
import ClientInvoices from "./platform/client/ClientInvoices";
import ClientNotifications from "./platform/client/ClientNotifications";
import ClientProfile from "./platform/client/ClientProfile";
import ClientReports from "./platform/client/ClientReports";

import AgentTasks from "./platform/agent/AgentTasks";
import AgentNotifications from "./platform/agent/AgentNotifications";

import ManagerTeam from "./platform/manager/ManagerTeam";
import ManagerAssignments from "./platform/manager/ManagerAssignments";
import ManagerNotifications from "./platform/manager/ManagerNotifications";
import ManagerReports from "./platform/manager/ManagerReports";
import ManagerApprovals from "./platform/manager/ManagerApprovals";

import { UserRole } from "./types";

const App: React.FC = () => {
  const [user, setUser] = useState<{ id: string; role: UserRole } | null>(null);

  // Restore login from localStorage
  useEffect(() => {
    const savedUser = localStorage.getItem("oneus_auth");
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
  }, []);

  const handleLogin = (role: UserRole, userId?: string) => {
    const newUser = { id: userId || "unknown", role };
    setUser(newUser);
    localStorage.setItem("oneus_auth", JSON.stringify(newUser));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem("oneus_auth");
  };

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
        </Route>

        {/* ========== AUTH ========== */}
        <Route
          path="/login"
          element={<Login onLogin={handleLogin} />}
        />
        {/* Legacy redirects */}
        <Route path="/portal-selection" element={<Navigate to="/login" replace />} />
        <Route path="/login/:portal" element={<Navigate to="/login" replace />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />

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

          {/* ========== AGENT ROUTES ========== */}
          <Route path="agent-tasks" element={<AgentTasks />} />
          <Route path="agent-notifications" element={<AgentNotifications />} />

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
        </Route>
      </Routes>
    </BrowserRouter>
  );
};

export default App;
