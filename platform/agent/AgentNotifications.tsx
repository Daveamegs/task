import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { supabase, supabaseAdmin } from "../../lib/supabase";
import BulkSelectionToolbar from "../components/BulkSelectionToolbar";
import Pagination from "../components/Pagination";

interface Notification {
  id: string;
  title: string;
  description: string;
  type: string;
  is_read: boolean;
  is_critical: boolean;
  created_at: string;
  task_id?: string;
  _source?: "notifications" | "client_notifications";
}

const PAGE_SIZE = 10;

const typeConfig: Record<string, { icon: string; iconBg: string; iconColor: string }> = {
  task_update: { icon: "&#9881;", iconBg: "bg-blue-50", iconColor: "text-blue-600" },
  invoice: { icon: "&#128179;", iconBg: "bg-orange-50", iconColor: "text-orange-500" },
  payment: { icon: "&#128176;", iconBg: "bg-green-50", iconColor: "text-green-600" },
  report: { icon: "&#128196;", iconBg: "bg-indigo-50", iconColor: "text-indigo-600" },
  system: { icon: "&#128276;", iconBg: "bg-gray-50", iconColor: "text-gray-500" },
  assignment: { icon: "&#128203;", iconBg: "bg-purple-50", iconColor: "text-purple-600" },
  document: { icon: "&#128196;", iconBg: "bg-teal-50", iconColor: "text-teal-600" },
};

const AgentNotifications: React.FC = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "unread" | "read">("all");
  const [page, setPage] = useState(1);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const navigate = useNavigate();

  const loadNotifications = async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();

    // Fetch role-based broadcast notifications (only those created after this user signed up)
    const userCreatedAt = user?.created_at || new Date().toISOString();
    const { data: broadcastData, error: broadcastError } = await supabaseAdmin
      .from("notifications")
      .select("*")
      .or("target_role.eq.Agent,target_role.is.null")
      .gte("created_at", userCreatedAt)
      .order("created_at", { ascending: false });

    if (broadcastError) console.error(broadcastError);

    // Fetch personal notifications targeted to this specific agent
    let personalData: any[] = [];
    if (user) {
      const { data, error } = await supabaseAdmin
        .from("client_notifications")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) console.error(error);
      personalData = data || [];
    }

    // Merge both sources, mapping personal notifications to the same shape
    const broadcast: Notification[] = (broadcastData || []).map((n: any) => ({
      ...n,
      _source: "notifications" as const,
    }));
    const personal: Notification[] = personalData.map((n: any) => ({
      id: n.id,
      title: n.title,
      description: n.message,
      type: n.type || "assignment",
      is_read: n.is_read,
      is_critical: false,
      created_at: n.created_at,
      task_id: n.task_id,
      _source: "client_notifications" as const,
    }));

    // Combine and sort by date (newest first)
    const merged = [...broadcast, ...personal].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );

    setNotifications(merged);
    setLoading(false);
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const filtered = useMemo(() => {
    if (filter === "unread") return notifications.filter((n) => !n.is_read);
    if (filter === "read") return notifications.filter((n) => n.is_read);
    return notifications;
  }, [notifications, filter]);

  const paged = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  useEffect(() => { setPage(1); }, [filter]);

  const unreadCount = useMemo(() => notifications.filter((n) => !n.is_read).length, [notifications]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const markAsRead = async (ids: string[]) => {
    // Split IDs by source table
    const broadcastIds = notifications.filter((n) => ids.includes(n.id) && n._source === "notifications").map((n) => n.id);
    const personalIds = notifications.filter((n) => ids.includes(n.id) && n._source === "client_notifications").map((n) => n.id);

    if (broadcastIds.length > 0) {
      await supabaseAdmin.from("notifications").update({ is_read: true }).in("id", broadcastIds);
    }
    if (personalIds.length > 0) {
      await supabaseAdmin.from("client_notifications").update({ is_read: true }).in("id", personalIds);
    }

    setNotifications((prev) =>
      prev.map((n) => ids.includes(n.id) ? { ...n, is_read: true } : n)
    );
    setSelectedIds(new Set());
  };

  const markAllAsRead = async () => {
    const unreadIds = notifications.filter((n) => !n.is_read).map((n) => n.id);
    if (unreadIds.length > 0) await markAsRead(unreadIds);
  };

  const deleteSelected = async () => {
    const ids = Array.from(selectedIds);
    const broadcastIds = notifications.filter((n) => ids.includes(n.id) && n._source === "notifications").map((n) => n.id);
    const personalIds = notifications.filter((n) => ids.includes(n.id) && n._source === "client_notifications").map((n) => n.id);

    if (broadcastIds.length > 0) {
      await supabaseAdmin.from("notifications").delete().in("id", broadcastIds);
    }
    if (personalIds.length > 0) {
      await supabaseAdmin.from("client_notifications").delete().in("id", personalIds);
    }

    setNotifications((prev) => prev.filter((n) => !selectedIds.has(n.id)));
    setSelectedIds(new Set());
  };

  const timeAgo = (date: string) => {
    const diff = Date.now() - new Date(date).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    return `${days}d ago`;
  };

  if (loading) return <div className="p-8 text-center text-gray-400">Loading notifications...</div>;

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#2E3192]">Notifications</h1>
          {unreadCount > 0 && (
            <p className="text-xs text-gray-500 mt-0.5">{unreadCount} unread</p>
          )}
        </div>
        {unreadCount > 0 && (
          <button
            onClick={markAllAsRead}
            className="px-4 py-2 bg-white border border-gray-200 text-gray-600 rounded-xl text-xs font-bold hover:bg-gray-50 transition-all"
          >
            Mark All as Read
          </button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2">
        {([
          { key: "all" as const, label: "All", count: notifications.length },
          { key: "unread" as const, label: "Unread", count: unreadCount },
          { key: "read" as const, label: "Read", count: notifications.length - unreadCount },
        ]).map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${
              filter === tab.key
                ? "bg-[#2E3192] text-white"
                : "bg-gray-100 text-gray-500 hover:bg-gray-200"
            }`}
          >
            {tab.label}
            <span className="ml-1.5 opacity-70">({tab.count})</span>
          </button>
        ))}
      </div>

      {/* Bulk Selection Toolbar */}
      <BulkSelectionToolbar
        selectedCount={selectedIds.size}
        totalCount={filtered.length}
        onSelectAll={() => setSelectedIds(new Set(filtered.map((n) => n.id)))}
        onDeselectAll={() => setSelectedIds(new Set())}
        actions={[
          { label: "Mark Read", onClick: () => markAsRead(Array.from(selectedIds)), variant: "primary" },
          { label: "Delete", onClick: deleteSelected, variant: "danger" },
        ]}
      />

      {/* Notification List */}
      <div className="space-y-3">
        {paged.map((notif) => {
          const config = typeConfig[notif.type] || typeConfig.system;

          return (
            <div
              key={notif.id}
              onClick={() => {
                if (!notif.is_read) {
                  const table = notif._source === "client_notifications" ? "client_notifications" : "notifications";
                  supabaseAdmin.from(table).update({ is_read: true }).eq("id", notif.id);
                  setNotifications((prev) => prev.map((n) => n.id === notif.id ? { ...n, is_read: true } : n));
                }
                navigate(
                  notif.type === "document" ? "/app/agent-documents" :
                  notif.task_id ? `/app/agent-tasks?task=${notif.task_id}` :
                  "/app/agent-tasks"
                );
              }}
              className={`bg-white p-4 rounded-2xl border shadow-sm hover:shadow-md transition-all flex gap-4 items-start cursor-pointer ${
                !notif.is_read
                  ? "border-l-4 border-l-[#2E3192] border-t border-r border-b border-t-gray-100 border-r-gray-100 border-b-gray-100"
                  : "border-gray-100"
              }`}
            >
              <input
                type="checkbox"
                checked={selectedIds.has(notif.id)}
                onChange={(e) => { e.stopPropagation(); toggleSelect(notif.id); }}
                className="accent-[#2E3192] mt-2 flex-shrink-0"
              />
              <div className={`w-10 h-10 rounded-xl ${config.iconBg} ${config.iconColor} flex items-center justify-center text-lg flex-shrink-0`}>
                <span dangerouslySetInnerHTML={{ __html: config.icon }} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-start">
                  <div>
                    <p className={`text-sm ${!notif.is_read ? "font-bold text-gray-900" : "font-medium text-gray-600"}`}>
                      {notif.title}
                    </p>
                    {notif.description && (
                      <div className="mt-0.5">
                        <p className={`text-xs text-gray-500 ${expandedId === notif.id ? "" : "line-clamp-2"}`}>
                          {notif.description}
                        </p>
                        {notif.description.length > 80 && (
                          <button
                            onClick={(e) => { e.stopPropagation(); setExpandedId(expandedId === notif.id ? null : notif.id); }}
                            className="text-[10px] font-bold text-[#2E3192] hover:underline mt-0.5"
                          >
                            {expandedId === notif.id ? "Show less ↑" : "Show more ↓"}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {!notif.is_read && (
                      <span className="w-2 h-2 bg-[#2E3192] rounded-full animate-pulse" />
                    )}
                    <span className="text-xs text-gray-400">{timeAgo(notif.created_at)}</span>
                  </div>
                </div>
                <span className="text-[10px] text-[#2E3192] font-bold mt-1 inline-block">View &rarr;</span>
              </div>
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="p-12 text-center text-gray-400">
            <p className="text-3xl mb-2">&#128276;</p>
            <p className="font-bold">No notifications</p>
            <p className="text-xs">You're all caught up!</p>
          </div>
        )}
      </div>

      {filtered.length > PAGE_SIZE && (
        <div className="bg-white rounded-2xl border border-gray-100">
          <Pagination
            currentPage={page}
            totalItems={filtered.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </div>
      )}
    </div>
  );
};

export default AgentNotifications;
