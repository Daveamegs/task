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

  const handleLogin = (role: UserRole) => {
    const newUser = { id: "dummy-id", role };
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

          {/* ========== ADMIN ROUTES ========== */}
          <Route path="manage-tasks" element={<ManageTasks />} />
          <Route path="users" element={<UserDirectory />} />
          <Route path="logs" element={<AuditLogs />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
};

export default App;
