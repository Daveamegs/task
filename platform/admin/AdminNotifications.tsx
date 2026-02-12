import React, { useEffect, useState, useMemo } from "react";
import { supabase, supabaseAdmin } from "../../lib/supabase";
import ConfirmModal from "../components/ConfirmModal";

interface Notification {
  id: string;
  title: string;
  description: string;
  type: string;
  is_read: boolean;
  is_critical: boolean;
  created_at: string;
}

const typeIcons: Record<string, { icon: string; bg: string; color: string }> = {
  user: { icon: "\uD83D\uDC64", bg: "bg-blue-50", color: "text-blue-600" },
  payment: { icon: "\uD83D\uDCB0", bg: "bg-green-50", color: "text-green-600" },
  system: { icon: "\u2699", bg: "bg-gray-50", color: "text-gray-600" },
  task: { icon: "\uD83D\uDCCB", bg: "bg-orange-50", color: "text-orange-600" },
  security: { icon: "\uD83D\uDEE1", bg: "bg-red-50", color: "text-red-600" },
};

const AdminNotifications: React.FC = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "unread" | "critical">("all");

  // Bulk select
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);

  const loadNotifications = async () => {
    setLoading(true);
    const { data, error } = await supabaseAdmin
      .from("notifications")
      .select("*")
      .eq("target_role", "admin")
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) console.error(error);
    setNotifications(data || []);
    setLoading(false);
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const toggleRead = async (id: string, currentRead: boolean) => {
    await supabaseAdmin
      .from("notifications")
      .update({ is_read: !currentRead })
      .eq("id", id);
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: !currentRead } : n))
    );
  };

  const deleteNotification = async (id: string) => {
    await supabaseAdmin.from("notifications").delete().eq("id", id);
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    setSelected((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  };

  const markAllRead = async () => {
    const unreadIds = notifications
      .filter((n) => !n.is_read)
      .map((n) => n.id);
    if (unreadIds.length === 0) return;
    await supabaseAdmin
      .from("notifications")
      .update({ is_read: true })
      .in("id", unreadIds);
    setNotifications((prev) =>
      prev.map((n) => ({ ...n, is_read: true }))
    );
  };

  // Bulk actions
  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selected.size === filtered.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(filtered.map((n) => n.id)));
    }
  };

  const bulkMarkRead = async () => {
    const ids = Array.from(selected);
    if (ids.length === 0) return;
    await supabaseAdmin
      .from("notifications")
      .update({ is_read: true })
      .in("id", ids);
    setNotifications((prev) =>
      prev.map((n) => (selected.has(n.id) ? { ...n, is_read: true } : n))
    );
    setSelected(new Set());
  };

  const bulkDelete = async () => {
    const ids = Array.from(selected);
    if (ids.length === 0) return;
    await supabaseAdmin.from("notifications").delete().in("id", ids);
    setNotifications((prev) => prev.filter((n) => !selected.has(n.id)));
    setSelected(new Set());
    setShowBulkDeleteConfirm(false);
  };

  const filtered = useMemo(() => {
    if (filter === "unread")
      return notifications.filter((n) => !n.is_read);
    if (filter === "critical")
      return notifications.filter((n) => n.is_critical);
    return notifications;
  }, [notifications, filter]);

  const counts = useMemo(
    () => ({
      all: notifications.length,
      unread: notifications.filter((n) => !n.is_read).length,
      critical: notifications.filter((n) => n.is_critical).length,
    }),
    [notifications]
  );

  const timeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    return `${days}d ago`;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1
          className="text-2xl font-bold"
          style={{ color: "#2E3192" }}
        >
          Notifications
        </h1>
        <button
          onClick={markAllRead}
          className="px-4 py-2 bg-gray-50 text-gray-600 rounded-lg text-xs font-bold hover:bg-gray-100"
        >
          Mark all as read
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2">
        {(["all", "unread", "critical"] as const).map((f) => (
          <button
            key={f}
            onClick={() => {
              setFilter(f);
              setSelected(new Set());
            }}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors ${
              filter === f
                ? "bg-[#2E3192] text-white"
                : "bg-gray-50 text-gray-600 hover:bg-gray-100"
            }`}
          >
            {f === "all" ? "All" : f === "unread" ? "Unread" : "Critical"}
            <span className="ml-1.5 px-1.5 py-0.5 rounded bg-white/20 text-[10px]">
              {counts[f]}
            </span>
          </button>
        ))}
      </div>

      {/* Bulk Action Bar */}
      {selected.size > 0 && (
        <div className="bg-[#2E3192] text-white rounded-2xl p-4 flex items-center justify-between">
          <p className="text-sm font-bold">
            {selected.size} notification{selected.size > 1 ? "s" : ""}{" "}
            selected
          </p>
          <div className="flex items-center gap-3">
            <button
              onClick={bulkMarkRead}
              className="px-4 py-2 bg-white/20 rounded-lg text-xs font-bold hover:bg-white/30"
            >
              Mark as Read
            </button>
            <button
              onClick={() => setShowBulkDeleteConfirm(true)}
              className="px-4 py-2 bg-red-500 rounded-lg text-xs font-bold hover:bg-red-600"
            >
              Delete Selected
            </button>
            <button
              onClick={() => setSelected(new Set())}
              className="px-4 py-2 bg-white/10 rounded-lg text-xs font-bold hover:bg-white/20"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Select All */}
      {filtered.length > 0 && (
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-gray-500 cursor-pointer">
            <input
              type="checkbox"
              checked={
                selected.size === filtered.length && filtered.length > 0
              }
              onChange={toggleSelectAll}
              className="w-4 h-4 rounded border-gray-300 accent-[#2E3192]"
            />
            Select All ({filtered.length})
          </label>
        </div>
      )}

      {/* Notification List */}
      <div className="space-y-3">
        {loading && (
          <p className="text-gray-400 text-center py-8">Loading...</p>
        )}

        {!loading && filtered.length === 0 && (
          <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center">
            <p className="text-gray-400">No notifications.</p>
          </div>
        )}

        {filtered.map((notif) => {
          const typeStyle =
            typeIcons[notif.type] || typeIcons.system;
          return (
            <div
              key={notif.id}
              className={`bg-white rounded-2xl border p-5 flex items-start gap-4 transition-colors hover:shadow-sm ${
                !notif.is_read
                  ? "border-l-4 border-l-[#2E3192] border-gray-100"
                  : "border-gray-100"
              } ${selected.has(notif.id) ? "ring-2 ring-[#2E3192] ring-offset-1" : ""}`}
            >
              {/* Checkbox */}
              <input
                type="checkbox"
                checked={selected.has(notif.id)}
                onChange={() => toggleSelect(notif.id)}
                className="w-4 h-4 mt-1 rounded border-gray-300 accent-[#2E3192] flex-shrink-0"
              />

              <div
                className={`w-10 h-10 rounded-xl ${typeStyle.bg} ${typeStyle.color} flex items-center justify-center text-lg flex-shrink-0`}
              >
                {typeStyle.icon}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold text-gray-900">
                    {notif.title}
                  </p>
                  {notif.is_critical && (
                    <span className="px-2 py-0.5 bg-red-100 text-red-700 rounded text-[10px] font-bold">
                      CRITICAL
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  {notif.description}
                </p>
                <p className="text-[10px] text-gray-400 mt-2">
                  {timeAgo(notif.created_at)}
                </p>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  onClick={() => toggleRead(notif.id, notif.is_read)}
                  className="p-2 hover:bg-gray-50 rounded-lg text-xs text-gray-400 hover:text-gray-600"
                  title={notif.is_read ? "Mark unread" : "Mark read"}
                >
                  {notif.is_read ? "\u25CB" : "\u25CF"}
                </button>
                <button
                  onClick={() => deleteNotification(notif.id)}
                  className="p-2 hover:bg-red-50 rounded-lg text-xs text-gray-400 hover:text-red-600"
                  title="Delete"
                >
                  &#10005;
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bulk Delete Confirm Modal */}
      {showBulkDeleteConfirm && (
        <ConfirmModal
          title="Delete Notifications"
          message={`Are you sure you want to delete ${selected.size} notification${selected.size > 1 ? "s" : ""}? This action cannot be undone.`}
          confirmLabel="Delete"
          danger
          onConfirm={bulkDelete}
          onCancel={() => setShowBulkDeleteConfirm(false)}
        />
      )}
    </div>
  );
};

export default AdminNotifications;
