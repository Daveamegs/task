import React, { useEffect, useState, useMemo } from "react";
import { supabase, supabaseAdmin } from "../../lib/supabase";
import BulkSelectionToolbar from "../components/BulkSelectionToolbar";

interface ManagerNotification {
  id: string;
  title: string;
  description: string;
  type: string;
  is_read: boolean;
  is_critical: boolean;
  created_at: string;
}

const typeIcons: Record<string, string> = {
  assignment: "\u{1F4CC}",
  task_update: "\u{1F4CB}",
  payment: "\u{1F4B0}",
  alert: "\u{26A0}\uFE0F",
  message: "\u{1F4E9}",
  default: "\u{1F514}",
};

const ManagerNotifications: React.FC = () => {
  const [notifications, setNotifications] = useState<ManagerNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"all" | "unread" | "urgent">("all");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const bulkMarkRead = async () => {
    const ids = Array.from(selectedIds);
    await supabaseAdmin.from("notifications").update({ is_read: true }).in("id", ids);
    setNotifications((prev) =>
      prev.map((n) => (selectedIds.has(n.id) ? { ...n, is_read: true } : n))
    );
    setSelectedIds(new Set());
  };

  const bulkDelete = async () => {
    const ids = Array.from(selectedIds);
    for (const id of ids) {
      await supabaseAdmin.from("notifications").delete().eq("id", id);
    }
    setNotifications((prev) => prev.filter((n) => !selectedIds.has(n.id)));
    setSelectedIds(new Set());
  };

  const loadNotifications = async () => {
    setLoading(true);
    const { data, error } = await supabaseAdmin
      .from("notifications")
      .select("*")
      .or("target_role.eq.Manager,target_role.is.null")
      .order("created_at", { ascending: false });

    if (error) console.error(error);
    setNotifications(data || []);
    setLoading(false);
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const markRead = async (id: string) => {
    await supabaseAdmin.from("notifications").update({ is_read: true }).eq("id", id);
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    );
  };

  const markAllRead = async () => {
    const unreadIds = notifications.filter((n) => !n.is_read).map((n) => n.id);
    if (unreadIds.length === 0) return;
    await supabaseAdmin.from("notifications").update({ is_read: true }).in("id", unreadIds);
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  };

  const deleteNotification = async (id: string) => {
    await supabaseAdmin.from("notifications").delete().eq("id", id);
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const filtered = useMemo(() => {
    if (tab === "unread") return notifications.filter((n) => !n.is_read);
    if (tab === "urgent") return notifications.filter((n) => n.is_critical);
    return notifications;
  }, [notifications, tab]);

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const urgentCount = notifications.filter((n) => n.is_critical).length;

  const timeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days < 7) return `${days}d ago`;
    return new Date(dateStr).toLocaleDateString();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold" style={{ color: "#2E3192" }}>
          Notifications
        </h1>
        {unreadCount > 0 && (
          <button
            onClick={markAllRead}
            className="px-4 py-2 bg-[#2E3192] text-white rounded-xl text-xs font-bold hover:opacity-90"
          >
            Mark All Read ({unreadCount})
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        {[
          { key: "all" as const, label: "All", count: notifications.length },
          { key: "unread" as const, label: "Unread", count: unreadCount },
          { key: "urgent" as const, label: "Urgent", count: urgentCount },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
              tab === t.key
                ? "bg-[#2E3192] text-white"
                : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"
            }`}
          >
            {t.label} ({t.count})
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
          { label: "Mark Read", onClick: bulkMarkRead, variant: "primary" },
          { label: "Delete", onClick: bulkDelete, variant: "danger" },
        ]}
      />

      {/* List */}
      <div className="space-y-3">
        {loading && <div className="text-center py-8 text-gray-400">Loading...</div>}
        {!loading && filtered.length === 0 && (
          <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center text-gray-400">
            No notifications.
          </div>
        )}
        {filtered.map((notif) => (
          <div
            key={notif.id}
            className={`bg-white rounded-2xl border p-5 flex items-start gap-4 transition-colors ${
              notif.is_read ? "border-gray-100" : "border-blue-200 bg-blue-50/30"
            } ${notif.is_critical ? "border-l-4 border-l-red-500" : ""}`}
          >
            <input
              type="checkbox"
              checked={selectedIds.has(notif.id)}
              onChange={() => toggleSelect(notif.id)}
              className="accent-[#2E3192] mt-1 flex-shrink-0"
            />
            <div className="text-2xl">
              {typeIcons[notif.type] || typeIcons.default}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <p className="font-bold text-gray-900 text-sm">{notif.title}</p>
                {notif.is_critical ? (
                  <span className="px-2 py-0.5 bg-red-500 text-white rounded text-[8px] font-bold uppercase">
                    HIGH
                  </span>
                ) : (
                  <span className="px-2 py-0.5 bg-gray-200 text-gray-500 rounded text-[8px] font-bold uppercase">
                    NORMAL
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-500">{notif.description}</p>
              <p className="text-[10px] text-gray-400 mt-2">{timeAgo(notif.created_at)}</p>
            </div>
            <div className="flex gap-2">
              {!notif.is_read && (
                <button
                  onClick={() => markRead(notif.id)}
                  className="px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg text-[10px] font-bold hover:bg-blue-100"
                >
                  Mark Read
                </button>
              )}
              <button
                onClick={() => deleteNotification(notif.id)}
                className="px-3 py-1.5 bg-red-50 text-red-600 rounded-lg text-[10px] font-bold hover:bg-red-100"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ManagerNotifications;
