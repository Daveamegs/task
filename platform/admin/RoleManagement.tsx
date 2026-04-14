import React, { useEffect, useState } from "react";
import { supabaseAdmin } from "../../lib/supabase";
import Toast from "../components/Toast";

interface Permission {
  name: string;
  superAdmin: boolean;
  admin: boolean;
  manager: boolean;
  agent: boolean;
  client: boolean;
}

const defaultPermissions: Permission[] = [
  { name: "Create Users", superAdmin: true, admin: true, manager: false, agent: false, client: false },
  { name: "Assign Roles", superAdmin: true, admin: true, manager: false, agent: false, client: false },
  { name: "Create Task", superAdmin: false, admin: false, manager: false, agent: false, client: true },
  { name: "Approve Client Request", superAdmin: true, admin: true, manager: true, agent: false, client: false },
  { name: "Generate Invoice", superAdmin: true, admin: true, manager: true, agent: false, client: false },
  { name: "Confirm Payment", superAdmin: true, admin: true, manager: true, agent: false, client: false },
  { name: "Assign Agent", superAdmin: true, admin: true, manager: true, agent: false, client: false },
  { name: "Update Task Status", superAdmin: true, admin: true, manager: true, agent: true, client: false },
  { name: "Upload Report", superAdmin: true, admin: true, manager: false, agent: true, client: false },
  { name: "View Own Tasks", superAdmin: true, admin: true, manager: true, agent: true, client: true },
  { name: "View All Tasks", superAdmin: true, admin: true, manager: true, agent: false, client: false },
  { name: "View Audit Logs", superAdmin: true, admin: true, manager: false, agent: false, client: false },
  { name: "System Settings", superAdmin: true, admin: false, manager: false, agent: false, client: false },
];

const roleKeys = ["superAdmin", "admin", "manager", "agent", "client"] as const;
const roleLabels: Record<string, string> = {
  superAdmin: "Super Admin",
  admin: "Admin",
  manager: "Manager",
  agent: "Agent",
  client: "Client",
};

const RoleManagement: React.FC = () => {
  const [permissions, setPermissions] = useState<Permission[]>(defaultPermissions);
  const [editMode, setEditMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [roleCounts, setRoleCounts] = useState<Record<string, number>>({});
  const [toast, setToast] = useState<{ message: string; variant: "info" | "success" | "warning" | "error" } | null>(null);

  // Load dynamic role counts
  useEffect(() => {
    const loadCounts = async () => {
      const { data } = await supabaseAdmin
        .from("profiles")
        .select("role");

      if (data) {
        const counts: Record<string, number> = {};
        data.forEach((u: any) => {
          counts[u.role] = (counts[u.role] || 0) + 1;
        });
        setRoleCounts(counts);
      }
    };

    loadCounts();
    loadPermissions();
  }, []);

  const loadPermissions = async () => {
    const { data } = await supabaseAdmin
      .from("role_permissions")
      .select("capability, role_name, granted");

    if (data && data.length > 0) {
      const perms = defaultPermissions.map((p) => {
        const updated = { ...p };
        roleKeys.forEach((roleKey) => {
          const roleName = roleLabels[roleKey];
          const found = data.find(
            (d: any) => d.capability === p.name && d.role_name === roleName
          );
          if (found !== undefined) {
            (updated as any)[roleKey] = found.granted;
          }
        });
        return updated;
      });
      setPermissions(perms);
    }
  };

  const togglePermission = (index: number, role: keyof Permission) => {
    if (!editMode) return;
    setPermissions((prev) =>
      prev.map((p, i) => (i === index ? { ...p, [role]: !p[role] } : p))
    );
  };

  const savePermissions = async () => {
    setSaving(true);

    // Upsert all permissions
    const rows: any[] = [];
    permissions.forEach((p) => {
      roleKeys.forEach((roleKey) => {
        rows.push({
          capability: p.name,
          role_name: roleLabels[roleKey],
          granted: (p as any)[roleKey],
        });
      });
    });

    const { error } = await supabaseAdmin
      .from("role_permissions")
      .upsert(rows, { onConflict: "capability,role_name" });

    if (error) {
      setToast({ message: "Failed to save permissions: " + error.message, variant: "error" });
    }

    setSaving(false);
    setEditMode(false);
  };

  const renderCheck = (value: boolean, index: number, role: keyof Permission) => {
    if (editMode) {
      return (
        <button
          onClick={() => togglePermission(index, role)}
          className={`w-6 h-6 rounded flex items-center justify-center text-xs transition-colors ${
            value
              ? "bg-green-100 text-green-700"
              : "bg-gray-100 text-gray-300 hover:bg-gray-200"
          }`}
        >
          {value ? "\u2713" : "\u2715"}
        </button>
      );
    }
    return value ? (
      <span className="text-green-600 font-bold">{"\u2713"}</span>
    ) : (
      <span className="text-gray-300">{"\u2715"}</span>
    );
  };

  const roleSummary = [
    { name: "Super Admin", key: "Super Admin", color: "bg-red-50 text-red-700", borderColor: "border-red-200", icon: "👑", desc: "Full System Control" },
    { name: "Admin", key: "Admin", color: "bg-blue-50 text-blue-700", borderColor: "border-blue-200", icon: "🛡", desc: "Operational Oversight" },
    { name: "Manager", key: "Manager", color: "bg-purple-50 text-purple-700", borderColor: "border-purple-200", icon: "💼", desc: "Task Assignment & Review" },
    { name: "Agent", key: "Agent", color: "bg-green-50 text-green-700", borderColor: "border-green-200", icon: "🏃", desc: "Field Execution" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold" style={{ color: "#2E3192" }}>
          Role Management
        </h1>
        <button
          onClick={() => {
            if (editMode) savePermissions();
            else setEditMode(true);
          }}
          disabled={saving}
          className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-colors disabled:opacity-50 ${
            editMode
              ? "bg-green-600 text-white hover:bg-green-700"
              : "bg-[#2E3192] text-white hover:opacity-90"
          }`}
        >
          {saving
            ? "Saving..."
            : editMode
            ? "Save Changes"
            : "Edit Permissions"}
        </button>
      </div>

      {/* Role Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {roleSummary.map((role) => {
          const count = roleCounts[role.key] || 0;
          return (
            <div
              key={role.name}
              className={`bg-white p-5 rounded-2xl border ${role.borderColor}`}
            >
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xl">{role.icon}</span>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                  {role.name}
                </p>
              </div>
              <p
                className="text-2xl font-black"
                style={{ color: "#2E3192" }}
              >
                {count}
              </p>
              <p className="text-[10px] text-gray-400 mt-1">{role.desc}</p>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-bold mt-2 inline-block ${role.color}`}
              >
                {count === 1 ? "1 user" : `${count} users`}
              </span>
            </div>
          );
        })}
      </div>

      {/* Permissions Matrix */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-50">
          <h3 className="font-bold" style={{ color: "#2E3192" }}>
            Permissions Matrix
          </h3>
          {editMode && (
            <p className="text-xs text-orange-600 mt-1">
              Click checkmarks to toggle permissions
            </p>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-xs uppercase font-bold border-b border-gray-50">
                <th className="px-6 py-4">Capability</th>
                <th className="px-6 py-4 text-center">Super Admin</th>
                <th className="px-6 py-4 text-center">Admin</th>
                <th className="px-6 py-4 text-center">Manager</th>
                <th className="px-6 py-4 text-center">Agent</th>
                <th className="px-6 py-4 text-center">Client</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-sm">
              {permissions.map((perm, i) => (
                <tr
                  key={perm.name}
                  className="hover:bg-gray-50 transition-colors"
                >
                  <td className="px-6 py-4 font-medium text-gray-900">
                    {perm.name}
                  </td>
                  {roleKeys.map((roleKey) => (
                    <td key={roleKey} className="px-6 py-4 text-center">
                      {renderCheck(
                        (perm as any)[roleKey],
                        i,
                        roleKey as keyof Permission
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {toast && (
        <Toast message={toast.message} variant={toast.variant} onDismiss={() => setToast(null)} />
      )}
    </div>
  );
};

export default RoleManagement;
