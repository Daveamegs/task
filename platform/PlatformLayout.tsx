import React, { useEffect, useState } from "react";
import { Outlet, Link, useLocation } from "react-router-dom";
import { UserRole } from "../types";
import { supabase } from "../lib/supabase";
import NotificationDropdown from "./components/NotificationDropdown";

interface PlatformLayoutProps {
  user: { id: string; role: UserRole };
  onLogout: () => void;
}

const PlatformLayout: React.FC<PlatformLayoutProps> = ({ user, onLogout }) => {
  const location = useLocation();
  const [profile, setProfile] = useState<any>(null);

  useEffect(() => {
    const loadProfile = async () => {
      const { data: { user: authUser } } = await supabase.auth.getUser();
      if (!authUser) return;

      const { data } = await supabase
        .from("profiles")
        .select("full_name, email")
        .eq("id", authUser.id)
        .single();

      setProfile(data);
    };

    loadProfile();
  }, []);

  const getMenuItems = () => {
    const baseItems = [{ name: "Dashboard", path: "/app", icon: "📊" }];

    if (user.role === UserRole.CLIENT) {
      return [
        ...baseItems,
        { name: "My Requests", path: "/app/tasks", icon: "📝" },
        { name: "Invoices", path: "/app/invoices", icon: "📄" },
        { name: "Reports", path: "/app/reports", icon: "📊" },
        { name: "Notifications", path: "/app/notifications", icon: "🔔" },
        { name: "Profile", path: "/app/profile", icon: "👤" },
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
        { name: "Settings", path: "/app/settings", icon: "⚙️" },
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
      ];
    }

    if (user.role === UserRole.AGENT) {
      return [
        ...baseItems,
        { name: "My Tasks", path: "/app/agent-tasks", icon: "🏃" },
        { name: "Notifications", path: "/app/agent-notifications", icon: "🔔" },
      ];
    }

    return baseItems;
  };

  const menuItems = getMenuItems();

  return (
    <div className="flex h-screen bg-gray-50 font-['Poppins']">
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
          <div className="flex items-center space-x-3 mb-4 px-2">
            <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center text-black text-xs font-bold">
              {(profile?.full_name || "U")[0]}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-bold truncate">
                {profile?.full_name || "User"}
              </p>
              <p className="text-xs text-white/50 truncate">
                {user.role}
              </p>
            </div>
          </div>

          <button
            onClick={onLogout}
            className="w-full py-2 px-4 rounded-lg bg-red-500/20 text-red-100 hover:bg-red-500/30 transition-all text-xs font-bold"
          >
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-grow flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-8">
          <h2 className="text-lg font-bold brand-blue">
            {menuItems.find((i) => i.path === location.pathname)?.name ||
              "Dashboard"}
          </h2>
          <div className="flex items-center space-x-4">
            <NotificationDropdown userRole={user.role} />
            <div className="flex items-center gap-1.5 text-xs font-medium text-gray-400">
              <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
              System Live
            </div>
          </div>
        </header>

        <main className="flex-grow p-8 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default PlatformLayout;
