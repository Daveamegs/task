import React, { useEffect, useState } from "react";
import { Outlet, Link, useLocation } from "react-router-dom";
import { UserRole } from "../types";
import { supabase, supabaseAdmin } from "../lib/supabase";
import NotificationDropdown from "./components/NotificationDropdown";
import PageMeta from "./components/PageMeta";

interface PlatformLayoutProps {
  user: { id: string; role: UserRole };
  onLogout: () => void;
}

const PlatformLayout: React.FC<PlatformLayoutProps> = ({ user, onLogout }) => {
  const location = useLocation();
  const [profile, setProfile] = useState<any>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      const { data: { user: authUser } } = await supabase.auth.getUser();
      if (!authUser) return;

      // Try anon client first, fall back to admin client if RLS blocks
      const { data: d1 } = await supabase
        .from("profiles")
        .select("full_name, email, avatar_url")
        .eq("id", authUser.id)
        .single();

      if (d1) {
        setProfile(d1);
      } else {
        const { data: d2 } = await supabaseAdmin
          .from("profiles")
          .select("full_name, email, avatar_url")
          .eq("id", authUser.id)
          .single();

        if (d2) {
          setProfile(d2);
        } else {
          // Last resort: populate from auth user metadata
          setProfile({
            full_name: authUser.user_metadata?.full_name || null,
            email: authUser.email || null,
            avatar_url: null,
          });
        }
      }
    };

    loadProfile();
  }, []);

  const getMenuItems = () => {
    const baseItems = [{ name: "Dashboard", path: "/app", icon: "📊" }];
    const footerItems = [{ name: "Help & Support", path: "/app/help", icon: "💬" }];

    if (user.role === UserRole.CLIENT) {
      return [
        ...baseItems,
        { name: "My Requests", path: "/app/tasks", icon: "📝" },
        { name: "Invoices", path: "/app/invoices", icon: "📄" },
        { name: "Reports", path: "/app/reports", icon: "📊" },
        { name: "Notifications", path: "/app/notifications", icon: "🔔" },
        { name: "My Profile", path: "/app/profile", icon: "👤" },
        ...footerItems,
      ];
    }

    if (user.role === UserRole.ADMIN || user.role === UserRole.SUPER_ADMIN) {
      return [
        ...baseItems,
        { name: "Task Management", path: "/app/manage-tasks", icon: "📋" },
        { name: "Invoices", path: "/app/invoices-admin", icon: "📄" },
        { name: "Payments", path: "/app/payments", icon: "💰" },
        { name: "User Management", path: "/app/users", icon: "👥" },
        { name: "Role Management", path: "/app/roles", icon: "🛡" },
        { name: "Agent Management", path: "/app/agents", icon: "🏃" },
        { name: "Manager Management", path: "/app/managers", icon: "👔" },
        { name: "Reports", path: "/app/reports-admin", icon: "📈" },
        { name: "Audit Logs", path: "/app/logs", icon: "📜" },
        { name: "Notifications", path: "/app/notifications-admin", icon: "🔔" },
        { name: "Support Tickets", path: "/app/support-tickets", icon: "🎫" },
        { name: "Settings", path: "/app/settings", icon: "⚙️" },
        { name: "My Profile", path: "/app/admin-profile", icon: "👤" },
      ];
    }

    if (user.role === UserRole.MANAGER) {
      return [
        ...baseItems,
        { name: "Task Management", path: "/app/manage-tasks", icon: "📋" },
        { name: "Approvals", path: "/app/approvals", icon: "✅" },
        { name: "Team Status", path: "/app/team", icon: "🤝" },
        { name: "Assignments", path: "/app/assignments", icon: "📌" },
        { name: "Invoices", path: "/app/invoices-admin", icon: "📄" },
        { name: "Payments", path: "/app/payments", icon: "💰" },
        { name: "Reports", path: "/app/manager-reports", icon: "📈" },
        { name: "Notifications", path: "/app/manager-notifications", icon: "🔔" },
        { name: "My Profile", path: "/app/manager-profile", icon: "👤" },
        ...footerItems,
      ];
    }

    if (user.role === UserRole.AGENT) {
      return [
        ...baseItems,
        { name: "My Tasks", path: "/app/agent-tasks", icon: "🏃" },
        { name: "Notifications", path: "/app/agent-notifications", icon: "🔔" },
        { name: "My Documents", path: "/app/agent-documents", icon: "📄" },
        { name: "My Profile", path: "/app/agent-profile", icon: "👤" },
        ...footerItems,
      ];
    }

    return [...baseItems, ...footerItems];
  };

  const menuItems = getMenuItems();

  return (
    <div className="flex min-h-screen h-screen md:h-screen bg-gray-50 font-['Poppins']" style={{ minHeight: '-webkit-fill-available' }}>
      <PageMeta title={`${user.role} Dashboard`} noindex />
      {/* Sidebar */}
      <aside className="w-64 bg-[#2E3192] text-white hidden md:flex flex-col">
        <div className="p-8 flex items-center space-x-3">
          {/* LOGO */}
          <img src="/oneus-logo.png" alt="OneUs" className="h-8" />
          <span className="font-bold tracking-tight">OneUs Platform</span>
        </div>

        <nav className="flex-grow px-4 space-y-2 mt-4 overflow-y-auto">
          {menuItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors text-sm font-medium ${
                location.pathname === item.path
                  ? "bg-white/10 border-l-4 border-green-400"
                  : "hover:bg-white/5"
              }`}
            >
              <span>{item.icon}</span>
              <span>{item.name}</span>
            </Link>
          ))}
        </nav>

        <div className="p-6 border-t border-white/10">
          <div className="flex items-center space-x-3 mb-3 px-2">
            {profile?.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt="Avatar"
                className="w-10 h-10 rounded-full object-cover flex-shrink-0"
                onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center text-black text-xs font-bold flex-shrink-0">
                {(profile?.full_name || profile?.email || "U")[0].toUpperCase()}
              </div>
            )}
            <div className="overflow-hidden flex-1">
              <p className="text-sm font-bold truncate">
                {profile?.full_name || profile?.email || "Loading..."}
              </p>
              <p className="text-xs text-white/50 truncate">
                {user.role}
              </p>
            </div>
          </div>

          <div className="space-y-1">
            <button
              onClick={onLogout}
              className="w-full flex items-center space-x-3 px-4 py-2 rounded-lg bg-red-500/20 text-red-100 hover:bg-red-500/30 transition-all text-sm text-left"
            >
              <span>&#128682;</span>
              <span>Logout</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-grow flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 md:px-8">
          {/* Mobile menu toggle */}
          <button
            className="md:hidden p-2 text-gray-600 hover:text-[#2E3192]"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {mobileMenuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
          <h2 className="text-lg font-bold brand-blue">
            {menuItems.find((i) => i.path === location.pathname)?.name ||
              "Dashboard"}
          </h2>
          <div className="flex items-center space-x-4">
            <NotificationDropdown userRole={user.role} />
          </div>
        </header>

        {/* Mobile Sidebar Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-[#2E3192] text-white px-4 py-4 space-y-1 animate-fade-in">
            {menuItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors text-sm font-medium ${
                  location.pathname === item.path
                    ? "bg-white/10 border-l-4 border-green-400"
                    : "hover:bg-white/5"
                }`}
              >
                <span>{item.icon}</span>
                <span>{item.name}</span>
              </Link>
            ))}
            <button
              onClick={onLogout}
              className="w-full py-2 px-4 mt-2 rounded-lg bg-red-500/20 text-red-100 hover:bg-red-500/30 transition-all text-xs font-bold text-left"
            >
              Logout
            </button>
          </div>
        )}

        <main className="flex-grow p-4 md:p-8 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default PlatformLayout;
