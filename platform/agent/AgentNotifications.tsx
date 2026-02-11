import React, { useEffect, useState } from "react";
import { supabase, supabaseAdmin } from "../../lib/supabase";

interface AgentNotification {
  id: string;
  title: string;
  description: string;
  type: string;
  target_role?: string;
  is_read: boolean;
  is_critical: boolean;
  created_at: string;
}

const typeIcons: Record<string, { icon: string; bg: string }> = {
  assignment: { icon: "&#128203;", bg: "bg-blue-100" },
  deadline: { icon: "&#9888;", bg: "bg-red-100" },
  message: { icon: "&#128172;", bg: "bg-purple-100" },
  approval: { icon: "&#10003;", bg: "bg-green-100" },
  system: { icon: "&#128276;", bg: "bg-yellow-100" },
  info: { icon: "&#8505;", bg: "bg-gray-100" },
};

const AgentNotifications: React.FC = () => {
  const [notifications, setNotifications] = useState<AgentNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"all" | "unread" | "urgent">("all");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const loadNotifications = async () => {
    setLoading(true);
    const { data, error } = await supabaseAdmin
      .from("notifications")
      .select("*")
      .or("target_role.is.null,target_role.eq.Agent")
      .order("created_at", { ascending: false });

    if (error) console.error(error);
    else setNotifications(data || []);
    setLoading(false);
  };

  useEffect(() => { loadNotifications(); }, []);

  const filtered = notifications.filter((n) => {
    if (tab === "unread") return !n.is_read;
    if (tab === "urgent") return n.is_critical;
    return true;
  });

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const urgentCount = notifications.filter((n) => n.is_critical).length;

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAll = () => {
    if (selected.size === filtered.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(filtered.map((n) => n.id)));
    }
  };

  const markAsRead = async (id: string) => {
    await supabaseAdmin.from("notifications").update({ is_read: true }).eq("id", id);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
  };

  const markAsUnread = async (id: string) => {
    await supabaseAdmin.from("notifications").update({ is_read: false }).eq("id", id);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: false } : n)));
  };

  const markAllRead = async () => {
    const ids = notifications.filter((n) => !n.is_read).map((n) => n.id);
    if (ids.length === 0) return;
    for (const id of ids) {
      await supabaseAdmin.from("notifications").update({ is_read: true }).eq("id", id);
    }
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  };

  const bulkMarkRead = async () => {
    for (const id of selected) {
      await supabaseAdmin.from("notifications").update({ is_read: true }).eq("id", id);
    }
    setNotifications((prev) =>
      prev.map((n) => (selected.has(n.id) ? { ...n, is_read: true } : n))
    );
    setSelected(new Set());
  };

  const bulkDelete = async () => {
    for (const id of selected) {
      await supabaseAdmin.from("notifications").delete().eq("id", id);
    }
    setNotifications((prev) => prev.filter((n) => !selected.has(n.id)));
    setSelected(new Set());
  };

  const deleteOne = async (id: string) => {
    await supabaseAdmin.from("notifications").delete().eq("id", id);
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const timeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days < 7) return `${days}d ago`;
    return new Date(dateStr).toLocaleDateString();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: "#2E3192" }}>Notifications</h1>
          <p className="text-sm text-gray-500 mt-1">Stay updated on your assignments and alerts</p>
        </div>
        <button
          onClick={markAllRead}
          className="text-sm font-bold text-[#2E3192] hover:underline"
        >
          Mark all as read
        </button>
      </div>

      {/* Tabs & Controls */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          {/* Tabs */}
          <div className="flex gap-1">
            {[
              { key: "all" as const, label: "All", count: notifications.length },
              { key: "unread" as const, label: "Unread", count: unreadCount },
              { key: "urgent" as const, label: "Urgent", count: urgentCount },
            ].map((t) => (
              <button
                key={t.key}
                onClick={() => { setTab(t.key); setSelected(new Set()); }}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                  tab === t.key
                    ? "bg-[#2E3192] text-white"
                    : "text-gray-500 hover:bg-gray-50"
                }`}
              >
                {t.label} ({t.count})
              </button>
            ))}
          </div>

          {/* Select All */}
          <label className="flex items-center gap-2 bg-gray-50 px-3 py-2 rounded-xl cursor-pointer">
            <input
              type="checkbox"
              checked={filtered.length > 0 && selected.size === filtered.length}
              onChange={selectAll}
              className="rounded"
            />
            <span className="text-xs font-bold text-gray-500">Select All</span>
          </label>
        </div>

        {/* Bulk Actions */}
        {selected.size > 0 && (
          <div className="px-4 py-3 bg-blue-50 border-b border-blue-100 flex items-center gap-3">
            <span className="text-xs font-bold text-[#2E3192]">{selected.size} selected</span>
            <button
              onClick={bulkMarkRead}
              className="px-3 py-1.5 bg-[#2E3192] text-white rounded-lg text-xs font-bold hover:opacity-90"
            >
              Mark Read
            </button>
            <button
              onClick={bulkDelete}
              className="px-3 py-1.5 bg-red-500 text-white rounded-lg text-xs font-bold hover:bg-red-600"
            >
              Delete
            </button>
          </div>
        )}

        {/* Notifications List */}
        <div className="divide-y divide-gray-50">
          {loading && (
            <div className="p-8 text-center text-gray-400">Loading notifications...</div>
          )}
          {!loading && filtered.length === 0 && (
            <div className="p-12 text-center">
              <p className="text-4xl mb-3">&#128276;</p>
              <p className="text-gray-500 font-medium">No notifications</p>
              <p className="text-xs text-gray-400 mt-1">You're all caught up!</p>
            </div>
          )}
          {filtered.map((n) => {
            const typeInfo = typeIcons[n.type] || typeIcons.info;
            return (
              <div
                key={n.id}
                className={`flex items-center gap-4 px-5 py-4 hover:bg-gray-50/50 transition-colors ${
                  !n.is_read ? "border-l-4 border-l-[#2E3192]" : "border-l-4 border-l-transparent opacity-75"
                }`}
              >
                {/* Checkbox */}
                <input
                  type="checkbox"
                  checked={selected.has(n.id)}
                  onChange={() => toggleSelect(n.id)}
                  className="rounded flex-shrink-0"
                />

                {/* Icon */}
                <div className={`w-10 h-10 ${typeInfo.bg} rounded-xl flex items-center justify-center flex-shrink-0`}>
                  <span dangerouslySetInnerHTML={{ __html: typeInfo.icon }} />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className={`text-sm truncate ${!n.is_read ? "font-bold text-gray-900" : "font-medium text-gray-600"}`}>
                      {n.title}
                    </p>
                    {n.is_critical ? (
                      <span className="px-2 py-0.5 bg-red-500 text-white text-[8px] font-bold rounded uppercase flex-shrink-0">
                        HIGH
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 bg-gray-200 text-gray-500 text-[8px] font-bold rounded uppercase flex-shrink-0">
                        NORMAL
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 truncate">{n.description}</p>
                  <p className="text-[10px] text-gray-400 mt-0.5">&#128339; {timeAgo(n.created_at)}</p>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    onClick={() => (n.is_read ? markAsUnread(n.id) : markAsRead(n.id))}
                    className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center text-gray-400 hover:bg-blue-50 hover:text-[#2E3192] transition-colors"
                    title={n.is_read ? "Mark unread" : "Mark read"}
                  >
                    {n.is_read ? "&#9993;" : "&#9993;"}
                  </button>
                  <button
                    onClick={() => deleteOne(n.id)}
                    className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                    title="Delete"
                  >
                    &#128465;
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default AgentNotifications;
