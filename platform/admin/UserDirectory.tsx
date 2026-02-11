import React, { useEffect, useState, useMemo } from "react";
import { supabase, supabaseAdmin } from "../../lib/supabase";
import ConfirmModal from "../components/ConfirmModal";
import Pagination from "../components/Pagination";

interface UserRow {
  id: string;
  full_name: string;
  email: string;
  avatar_url: string | null;
  role: string;
  updated_at: string;
}

interface UserStats {
  total_tasks: number;
  completed: number;
  active: number;
  total_spent: number;
}

const roleBadgeColors: Record<string, { bg: string; text: string; avatar: string }> = {
  Customer: { bg: "bg-blue-100", text: "text-blue-700", avatar: "bg-blue-100 text-[#2E3192]" },
  Agent: { bg: "bg-purple-100", text: "text-purple-700", avatar: "bg-purple-100 text-purple-700" },
  Manager: { bg: "bg-indigo-100", text: "text-indigo-700", avatar: "bg-indigo-100 text-indigo-700" },
  Admin: { bg: "bg-green-100", text: "text-green-700", avatar: "bg-green-100 text-green-700" },
  "Super Admin": { bg: "bg-red-100", text: "text-red-700", avatar: "bg-red-100 text-red-700" },
};

const getInitials = (name: string) =>
  name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();

const PAGE_SIZE = 10;

const UserDirectory: React.FC = () => {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [sortBy, setSortBy] = useState("name");
  const [page, setPage] = useState(1);

  // Bulk select
  const [selected, setSelected] = useState<Set<string>>(new Set());

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserRow | null>(null);
  const [userStats, setUserStats] = useState<UserStats | null>(null);

  // Form fields
  const [formName, setFormName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formRole, setFormRole] = useState("Customer");
  const [formPassword, setFormPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");

  // Confirm modal
  const [confirmAction, setConfirmAction] = useState<{ title: string; message: string; action: () => void } | null>(null);

  const loadUsers = async () => {
    setLoading(true);
    const { data, error } = await supabaseAdmin.from("profiles").select("*");

    if (error) console.error("Failed to load users:", error);

    const dbUsers: UserRow[] = (data || []).map((u: any) => ({
      id: u.id,
      full_name: u.full_name || "\u2014",
      email: u.email || "",
      avatar_url: u.avatar_url || null,
      role: u.role || "Customer",
      updated_at: u.updated_at || "",
    }));

    setUsers(dbUsers);
    setLoading(false);
  };

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    setPage(1);
    setSelected(new Set());
  }, [search, roleFilter, sortBy]);

  const filtered = useMemo(() => {
    let result = users;
    if (roleFilter !== "All") result = result.filter((u) => u.role === roleFilter);
    if (search) {
      const term = search.toLowerCase();
      result = result.filter(
        (u) => u.full_name.toLowerCase().includes(term) || u.email.toLowerCase().includes(term)
      );
    }
    result = [...result].sort((a, b) => {
      if (sortBy === "name") return a.full_name.localeCompare(b.full_name);
      if (sortBy === "newest") return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
      if (sortBy === "role") return a.role.localeCompare(b.role);
      return 0;
    });
    return result;
  }, [users, search, roleFilter, sortBy]);

  const paged = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  const roleCounts = useMemo(() => {
    const counts: Record<string, number> = { All: users.length };
    users.forEach((u) => {
      counts[u.role] = (counts[u.role] || 0) + 1;
    });
    return counts;
  }, [users]);

  // Bulk selection
  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    if (selected.size === paged.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(paged.map((u) => u.id)));
    }
  };

  const bulkDelete = () => {
    setConfirmAction({
      title: "Delete Selected Users",
      message: `Are you sure you want to delete ${selected.size} user(s)? This cannot be undone.`,
      action: async () => {
        for (const id of selected) {
          await supabaseAdmin.auth.admin.deleteUser(id);
          await supabaseAdmin.from("profiles").delete().eq("id", id);
        }
        setSelected(new Set());
        setConfirmAction(null);
        loadUsers();
      },
    });
  };

  const bulkChangeRole = async (newRole: string) => {
    for (const id of selected) {
      await supabaseAdmin.from("profiles").update({ role: newRole }).eq("id", id);
    }
    setSelected(new Set());
    loadUsers();
  };

  const exportCSV = () => {
    const headers = ["Name", "Email", "Role", "Last Updated"];
    const rows = filtered.map(
      (u) => `"${u.full_name}","${u.email}","${u.role}","${u.updated_at}"`
    );
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "users-export.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  // Load user stats when editing
  const loadUserStats = async (userId: string) => {
    const [taskRes, paymentRes] = await Promise.all([
      supabaseAdmin.from("tasks").select("id, status").eq("client_id", userId),
      supabaseAdmin.from("payments").select("amount").eq("client_id", userId).eq("status", "verified"),
    ]);

    const tasks = taskRes.data || [];
    setUserStats({
      total_tasks: tasks.length,
      completed: tasks.filter((t: any) => t.status === "Completed").length,
      active: tasks.filter((t: any) => !["Completed", "Closed", "Draft"].includes(t.status)).length,
      total_spent: (paymentRes.data || []).reduce((s: number, p: any) => s + (p.amount || 0), 0),
    });
  };

  const openAddModal = () => {
    setEditingUser(null);
    setUserStats(null);
    setFormName("");
    setFormEmail("");
    setFormRole("Customer");
    setFormPassword("");
    setShowPassword(false);
    setFormError("");
    setFormSuccess("");
    setShowModal(true);
  };

  const openEditModal = (user: UserRow) => {
    setEditingUser(user);
    setFormName(user.full_name);
    setFormEmail(user.email);
    setFormRole(user.role);
    setFormPassword("");
    setShowPassword(false);
    setFormError("");
    setFormSuccess("");
    setShowModal(true);
    loadUserStats(user.id);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingUser(null);
    setUserStats(null);
    setFormError("");
    setFormSuccess("");
  };

  const handleSave = async () => {
    setFormError("");
    setFormSuccess("");

    if (!formName.trim() || !formEmail.trim()) {
      setFormError("Name and email are required.");
      return;
    }
    if (!editingUser && !formPassword.trim()) {
      setFormError("Password is required for new users.");
      return;
    }
    if (!editingUser && formPassword.length < 6) {
      setFormError("Password must be at least 6 characters.");
      return;
    }

    setSaving(true);

    try {
      if (editingUser) {
        // --- UPDATE EXISTING USER ---
        // 1. Update profile
        const { error: profileError } = await supabaseAdmin
          .from("profiles")
          .update({
            full_name: formName,
            role: formRole,
            updated_at: new Date().toISOString(),
          })
          .eq("id", editingUser.id);

        if (profileError) {
          setFormError("Failed to update profile: " + profileError.message);
          setSaving(false);
          return;
        }

        // 2. Update email in auth if changed
        if (formEmail !== editingUser.email) {
          const { error: emailError } = await supabaseAdmin.auth.admin.updateUserById(
            editingUser.id,
            { email: formEmail }
          );
          if (emailError) {
            setFormError("Profile updated but email change failed: " + emailError.message);
            setSaving(false);
            loadUsers();
            return;
          }
          // Also update email in profiles
          await supabaseAdmin.from("profiles").update({ email: formEmail }).eq("id", editingUser.id);
        }

        // 3. Update password if provided
        if (formPassword.trim()) {
          if (formPassword.length < 6) {
            setFormError("Password must be at least 6 characters.");
            setSaving(false);
            return;
          }
          const { error: pwError } = await supabaseAdmin.auth.admin.updateUserById(
            editingUser.id,
            { password: formPassword }
          );
          if (pwError) {
            setFormError("Profile updated but password change failed: " + pwError.message);
            setSaving(false);
            loadUsers();
            return;
          }
        }

        setFormSuccess("User updated successfully!");
      } else {
        // --- CREATE NEW USER ---
        // 1. Create auth user (using admin API - doesn't affect current session)
        const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
          email: formEmail,
          password: formPassword,
          email_confirm: true,
          user_metadata: { full_name: formName, role: formRole },
        });

        if (authError) {
          setFormError("Failed to create user: " + authError.message);
          setSaving(false);
          return;
        }

        if (!authData.user) {
          setFormError("User creation returned no user data.");
          setSaving(false);
          return;
        }

        // 2. Create profile record
        const { error: profileError } = await supabaseAdmin.from("profiles").upsert({
          id: authData.user.id,
          full_name: formName,
          email: formEmail,
          role: formRole,
          updated_at: new Date().toISOString(),
        });

        if (profileError) {
          setFormError("Auth user created but profile insert failed: " + profileError.message);
          setSaving(false);
          loadUsers();
          return;
        }

        setFormSuccess("User created successfully!");
      }
    } catch (err: any) {
      setFormError("Error: " + (err.message || "Unknown error"));
    }

    setSaving(false);
    loadUsers();

    // Auto-close after success
    setTimeout(() => {
      closeModal();
    }, 1000);
  };

  const deleteUser = (user: UserRow) => {
    setConfirmAction({
      title: "Remove User",
      message: `Are you sure you want to remove "${user.full_name}" (${user.email})? This will delete their account and cannot be undone.`,
      action: async () => {
        // 1. Delete profile first
        await supabaseAdmin.from("profiles").delete().eq("id", user.id);
        // 2. Delete auth user
        await supabaseAdmin.auth.admin.deleteUser(user.id);
        setConfirmAction(null);
        loadUsers();
      },
    });
  };

  const filterTabs = ["All", "Customer", "Agent", "Manager", "Admin"];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold" style={{ color: "#2E3192" }}>
          User Management
        </h1>
        <button
          onClick={openAddModal}
          className="px-5 py-2.5 bg-[#2E3192] hover:opacity-90 text-white rounded-xl text-sm font-bold shadow-sm transition-colors"
        >
          + Add User
        </button>
      </div>

      {/* Table Card */}
      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
        {/* Filters */}
        <div className="p-6 border-b border-gray-50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-gray-50/30">
          <div className="flex flex-wrap gap-2 items-center">
            {filterTabs.map((tab) => (
              <button
                key={tab}
                onClick={() => setRoleFilter(tab)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                  roleFilter === tab
                    ? "bg-[#2E3192] text-white shadow-sm"
                    : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"
                }`}
              >
                {tab === "All" ? "All Users" : tab === "Customer" ? "Customers" : `${tab}s`}
                {roleCounts[tab] !== undefined && (
                  <span className="ml-1.5 opacity-70">({roleCounts[tab] || 0})</span>
                )}
              </button>
            ))}

            <div className="h-8 w-px bg-gray-200 mx-2 hidden sm:block" />

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-4 py-2 bg-white border border-gray-200 text-gray-600 rounded-xl text-xs font-bold hover:bg-gray-50 focus:outline-none cursor-pointer"
            >
              <option value="name">Sort By: Name</option>
              <option value="newest">Sort By: Newest</option>
              <option value="role">Sort By: Role</option>
            </select>
          </div>

          <div className="flex items-center bg-white border border-gray-200 rounded-xl px-3 py-2 w-full sm:w-64">
            <span className="text-gray-400 mr-2 text-xs">&#128269;</span>
            <input
              type="text"
              placeholder="Search name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="text-xs w-full focus:outline-none"
            />
          </div>
        </div>

        {/* Bulk Actions Bar */}
        {selected.size > 0 && (
          <div className="px-6 py-3 bg-blue-50 border-b border-blue-100 flex items-center gap-4">
            <span className="text-xs font-bold text-[#2E3192]">
              {selected.size} selected
            </span>
            <button
              onClick={bulkDelete}
              className="px-3 py-1.5 bg-red-50 text-red-600 rounded-lg text-xs font-bold hover:bg-red-100"
            >
              Delete
            </button>
            <select
              onChange={(e) => {
                if (e.target.value) bulkChangeRole(e.target.value);
                e.target.value = "";
              }}
              defaultValue=""
              className="px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-bold"
            >
              <option value="" disabled>
                Change Role...
              </option>
              <option value="Customer">Customer</option>
              <option value="Agent">Agent</option>
              <option value="Manager">Manager</option>
              <option value="Admin">Admin</option>
            </select>
            <button
              onClick={exportCSV}
              className="px-3 py-1.5 bg-white border border-gray-200 text-gray-600 rounded-lg text-xs font-bold hover:bg-gray-50"
            >
              Export CSV
            </button>
          </div>
        )}

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100 text-xs uppercase text-gray-400 tracking-wider font-bold">
                <th className="px-6 py-4 w-10">
                  <input
                    type="checkbox"
                    checked={paged.length > 0 && selected.size === paged.length}
                    onChange={toggleAll}
                    className="rounded"
                  />
                </th>
                <th className="px-6 py-4">User</th>
                <th className="px-6 py-4">Role</th>
                <th className="px-6 py-4">Last Updated</th>
                <th className="px-6 py-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-sm">
              {loading && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-gray-400">Loading...</td>
                </tr>
              )}
              {!loading && paged.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-gray-400">No users found.</td>
                </tr>
              )}
              {paged.map((u) => {
                const colors = roleBadgeColors[u.role] || roleBadgeColors.Customer;
                return (
                  <tr key={u.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <input
                        type="checkbox"
                        checked={selected.has(u.id)}
                        onChange={() => toggleSelect(u.id)}
                        className="rounded"
                      />
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-full ${colors.avatar} flex items-center justify-center font-bold text-sm`}>
                          {getInitials(u.full_name)}
                        </div>
                        <div>
                          <p className="font-bold text-gray-900">{u.full_name}</p>
                          <p className="text-xs text-gray-400">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded text-[10px] font-bold uppercase tracking-wide ${colors.bg} ${colors.text}`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-gray-600 text-xs">
                      {u.updated_at
                        ? new Date(u.updated_at).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })
                        : "\u2014"}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openEditModal(u)}
                          className="px-3 py-1.5 bg-blue-50 text-[#2E3192] rounded-lg text-xs font-bold hover:bg-blue-100 transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => deleteUser(u)}
                          className="px-3 py-1.5 bg-red-50 text-red-600 rounded-lg text-xs font-bold hover:bg-red-100 transition-colors"
                        >
                          Remove
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <Pagination
          currentPage={page}
          totalItems={filtered.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
        />
      </div>

      {/* ADD / EDIT USER MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-3xl shadow-2xl border border-gray-100 w-full max-w-2xl max-h-[90vh] overflow-y-auto mx-4">
            {/* Modal Header */}
            <div className="p-6 border-b border-gray-50 flex items-center justify-between sticky top-0 bg-white rounded-t-3xl z-10">
              <div className="flex items-center gap-3">
                <button onClick={closeModal} className="w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center text-gray-400 hover:bg-[#2E3192] hover:text-white transition-colors">
                  &larr;
                </button>
                <div>
                  <h2 className="text-lg font-bold" style={{ color: "#2E3192" }}>
                    {editingUser ? "Edit User Profile" : "Add New User"}
                  </h2>
                  {editingUser && (
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                      ID: {editingUser.id.slice(0, 8).toUpperCase()}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button onClick={closeModal} className="px-4 py-2 text-gray-500 hover:text-gray-700 font-bold text-sm">
                  Cancel
                </button>
                <button onClick={handleSave} disabled={saving} className="bg-[#2E3192] hover:opacity-90 text-white px-6 py-2 rounded-lg text-sm font-bold shadow-sm transition-colors disabled:opacity-50">
                  {saving ? "Saving..." : editingUser ? "Save Changes" : "Create User"}
                </button>
              </div>
            </div>

            <div className="p-8 space-y-8">
              {/* Status Messages */}
              {formError && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm font-medium">
                  {formError}
                </div>
              )}
              {formSuccess && (
                <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-xl text-sm font-medium">
                  {formSuccess}
                </div>
              )}

              {/* User Stats (edit only) */}
              {editingUser && userStats && (
                <div className="grid grid-cols-4 gap-3">
                  <div className="bg-gray-50 rounded-xl p-3 text-center">
                    <p className="text-[10px] font-bold text-gray-400 uppercase">Total Tasks</p>
                    <p className="text-lg font-black" style={{ color: "#2E3192" }}>{userStats.total_tasks}</p>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-3 text-center">
                    <p className="text-[10px] font-bold text-gray-400 uppercase">Completed</p>
                    <p className="text-lg font-black text-green-600">{userStats.completed}</p>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-3 text-center">
                    <p className="text-[10px] font-bold text-gray-400 uppercase">Active</p>
                    <p className="text-lg font-black text-orange-600">{userStats.active}</p>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-3 text-center">
                    <p className="text-[10px] font-bold text-gray-400 uppercase">Total Spent</p>
                    <p className="text-lg font-black" style={{ color: "#2E3192" }}>&#8358;{userStats.total_spent.toLocaleString()}</p>
                  </div>
                </div>
              )}

              {/* Personal Information */}
              <div>
                <h3 className="font-bold text-gray-900 border-l-4 border-[#22c55e] pl-3 mb-4">Personal Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Full Name</label>
                    <input type="text" value={formName} onChange={(e) => setFormName(e.target.value)} placeholder="e.g. John Doe" className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#2E3192]/10 focus:border-[#2E3192] transition-all" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Email Address</label>
                    <input type="email" value={formEmail} onChange={(e) => setFormEmail(e.target.value)} placeholder="john@example.com" className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#2E3192]/10 focus:border-[#2E3192] transition-all" />
                  </div>
                </div>
              </div>

              {/* Role & Security */}
              <div className="pt-4 border-t border-gray-50">
                <h3 className="font-bold text-gray-900 border-l-4 border-[#22c55e] pl-3 mb-4">Account Security & Role</h3>
                <div className="space-y-6">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Assign Role</label>
                    <div className="grid grid-cols-4 gap-3">
                      {[
                        { value: "Customer", icon: "\uD83D\uDC64", activeColor: "bg-blue-50 border-[#2E3192] text-[#2E3192]" },
                        { value: "Agent", icon: "\uD83D\uDCBC", activeColor: "bg-purple-50 border-purple-600 text-purple-600" },
                        { value: "Manager", icon: "\uD83D\uDCCB", activeColor: "bg-indigo-50 border-indigo-600 text-indigo-600" },
                        { value: "Admin", icon: "\uD83D\uDEE1", activeColor: "bg-green-50 border-[#22c55e] text-[#22c55e]" },
                      ].map((r) => (
                        <button key={r.value} type="button" onClick={() => setFormRole(r.value)} className={`text-center p-3 rounded-xl border transition-all ${formRole === r.value ? r.activeColor : "border-gray-100 bg-gray-50 text-gray-400"}`}>
                          <span className="block text-lg mb-1">{r.icon}</span>
                          <span className="text-[10px] font-bold uppercase">{r.value}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">
                      {editingUser ? "New Password (leave blank to keep current)" : "Login Password"}
                    </label>
                    <div className="relative">
                      <input type={showPassword ? "text" : "password"} value={formPassword} onChange={(e) => setFormPassword(e.target.value)} placeholder={editingUser ? "Leave blank to keep current" : "Min 6 characters"} className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#2E3192]/10 focus:border-[#2E3192] transition-all pr-12" />
                      <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#2E3192] transition-colors text-sm">
                        {showPassword ? "\uD83D\uDC40" : "\uD83D\uDC41"}
                      </button>
                    </div>
                  </div>

                  {/* View Tasks link */}
                  {editingUser && (
                    <a
                      href={`/app/manage-tasks?client=${editingUser.id}`}
                      className="inline-block px-4 py-2 bg-blue-50 text-[#2E3192] rounded-lg text-xs font-bold hover:bg-blue-100"
                    >
                      View Tasks
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Modal */}
      {confirmAction && (
        <ConfirmModal
          title={confirmAction.title}
          message={confirmAction.message}
          danger
          onConfirm={confirmAction.action}
          onCancel={() => setConfirmAction(null)}
        />
      )}
    </div>
  );
};

export default UserDirectory;
