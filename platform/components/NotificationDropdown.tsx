import React, { useState, useEffect, useRef } from "react";
import { supabase, supabaseAdmin } from "../../lib/supabase";
import { useNavigate } from "react-router-dom";
import { UserRole } from "../../types";

interface NotificationDropdownProps {
  userRole: UserRole;
}

interface NotifItem {
  id: string;
  title: string;
  description?: string;
  type: string;
  is_read: boolean;
  created_at: string;
}

const NotificationDropdown: React.FC<NotificationDropdownProps> = ({ userRole }) => {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotifItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const fetchNotifications = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    let allItems: NotifItem[] = [];

    if (userRole === UserRole.CLIENT) {
      // Clients: personal notifications from client_notifications
      const { data } = await supabaseAdmin
        .from("client_notifications")
        .select("id, title, message, type, is_read, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      allItems = (data || []).map((n: any) => ({
        id: n.id,
        title: n.title,
        description: n.message || "",
        type: n.type,
        is_read: n.is_read,
        created_at: n.created_at,
      }));
    } else if (userRole === UserRole.AGENT) {
      // Agents: broadcast from notifications + personal from client_notifications
      const roleFilter = "target_role.eq.Agent,target_role.is.null";
      const { data: broadcastData } = await supabaseAdmin
        .from("notifications")
        .select("id, title, description, type, is_read, created_at")
        .or(roleFilter)
        .order("created_at", { ascending: false });

      const { data: personalData } = await supabaseAdmin
        .from("client_notifications")
        .select("id, title, message, type, is_read, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      const broadcast: NotifItem[] = (broadcastData || []).map((n: any) => ({
        id: n.id,
        title: n.title,
        description: n.description || "",
        type: n.type,
        is_read: n.is_read,
        created_at: n.created_at,
      }));

      const personal: NotifItem[] = (personalData || []).map((n: any) => ({
        id: n.id,
        title: n.title,
        description: n.message || "",
        type: n.type || "assignment",
        is_read: n.is_read,
        created_at: n.created_at,
      }));

      allItems = [...broadcast, ...personal].sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    } else {
      // Admin, Manager: broadcast from notifications
      const roleFilter =
        userRole === UserRole.ADMIN || userRole === UserRole.SUPER_ADMIN
          ? "target_role.eq.Admin,target_role.is.null"
          : `target_role.eq.${userRole},target_role.is.null`;

      const { data } = await supabaseAdmin
        .from("notifications")
        .select("id, title, description, type, is_read, created_at")
        .or(roleFilter)
        .order("created_at", { ascending: false });

      allItems = (data || []).map((n: any) => ({
        id: n.id,
        title: n.title,
        description: n.description || "",
        type: n.type,
        is_read: n.is_read,
        created_at: n.created_at,
      }));
    }

    // Set the TRUE unread count from ALL items, not just displayed ones
    setUnreadCount(allItems.filter((n) => !n.is_read).length);
    // Only display the 10 most recent in the dropdown
    setNotifications(allItems.slice(0, 10));
  };

  useEffect(() => {
    fetchNotifications();

    // Subscribe to realtime changes for live notification updates
    const channels: any[] = [];

    if (userRole === UserRole.CLIENT || userRole === UserRole.AGENT) {
      const ch = supabase
        .channel(`notif-dropdown-personal-${userRole}`)
        .on("postgres_changes", { event: "*", schema: "public", table: "client_notifications" }, () => fetchNotifications())
        .subscribe();
      channels.push(ch);
    }

    if (userRole !== UserRole.CLIENT) {
      const ch = supabase
        .channel(`notif-dropdown-broadcast-${userRole}`)
        .on("postgres_changes", { event: "*", schema: "public", table: "notifications" }, () => fetchNotifications())
        .subscribe();
      channels.push(ch);
    }

    // Poll every 30s as fallback in case realtime doesn't fire
    const poll = setInterval(fetchNotifications, 30000);

    return () => {
      channels.forEach((ch) => supabase.removeChannel(ch));
      clearInterval(poll);
    };
  }, [userRole]);

  // Close on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const timeAgo = (iso: string) => {
    const diff = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  const getNotifPath = () => {
    switch (userRole) {
      case UserRole.CLIENT:
        return "/app/notifications";
      case UserRole.ADMIN:
      case UserRole.SUPER_ADMIN:
        return "/app/notifications-admin";
      case UserRole.MANAGER:
        return "/app/manager-notifications";
      case UserRole.AGENT:
        return "/app/agent-notifications";
      default:
        return "/app/notifications";
    }
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        className="p-2 bg-gray-100 rounded-full cursor-pointer hover:bg-gray-200 transition-colors relative"
      >
        <span className="text-base">&#128276;</span>
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-12 w-80 bg-white rounded-xl shadow-xl border border-gray-100 z-50 overflow-hidden animate-scale-in">
          <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
            <h4 className="text-sm font-bold text-gray-800">Notifications</h4>
            {unreadCount > 0 && (
              <span className="text-[10px] bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-bold">
                {unreadCount} new
              </span>
            )}
          </div>

          <div className="max-h-72 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-6 text-center text-gray-400 text-sm">
                No notifications yet
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={`px-4 py-3 border-b border-gray-50 hover:bg-gray-50 cursor-pointer transition-colors ${
                    !n.is_read ? "bg-blue-50/30 border-l-2 border-l-[#2E3192]" : ""
                  }`}
                >
                  <p className={`text-xs ${!n.is_read ? "font-bold" : "font-medium"} text-gray-800 truncate`}>
                    {n.title}
                  </p>
                  {n.description && (
                    <p className="text-[10px] text-gray-500 truncate mt-0.5">
                      {n.description}
                    </p>
                  )}
                  <p className="text-[10px] text-gray-400 mt-1">{timeAgo(n.created_at)}</p>
                </div>
              ))
            )}
          </div>

          <button
            onClick={() => {
              setOpen(false);
              navigate(getNotifPath());
            }}
            className="w-full py-3 text-center text-xs font-bold text-[#2E3192] hover:bg-gray-50 transition-colors border-t border-gray-100"
          >
            View All Notifications
          </button>
        </div>
      )}
    </div>
  );
};

export default NotificationDropdown;
