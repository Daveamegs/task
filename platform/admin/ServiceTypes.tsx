import React, { useEffect, useState, useMemo } from "react";
import { supabaseAdmin } from "../../lib/supabase";
import ConfirmModal from "../components/ConfirmModal";

const TEST_NAME_PATTERNS = /\b(test|demo|sample|dummy|placeholder|fake|temp|tmp|foo|bar|baz|example|lorem|ipsum)\b/i;

interface ServiceType {
  id: string;
  name: string;
  description: string;
  is_active: boolean;
  created_at?: string;
}

const ServiceTypes: React.FC = () => {
  const [services, setServices] = useState<ServiceType[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [formName, setFormName] = useState("");
  const [formDesc, setFormDesc] = useState("");
  // icon column removed — not in DB schema
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ServiceType | null>(null);
  const [saveError, setSaveError] = useState("");

  const loadServices = async () => {
    setLoading(true);
    const { data, error } = await supabaseAdmin
      .from("service_types")
      .select("*")
      .order("name");

    if (error) console.error(error);
    setServices(data || []);
    setLoading(false);
  };

  useEffect(() => {
    loadServices();
  }, []);

  const filtered = useMemo(() => {
    if (!search) return services;
    return services.filter(
      (s) =>
        s.name.toLowerCase().includes(search.toLowerCase()) ||
        s.description?.toLowerCase().includes(search.toLowerCase())
    );
  }, [services, search]);

  const stats = useMemo(() => {
    const active = services.filter((s) => s.is_active === true).length;
    const inactive = services.filter((s) => s.is_active !== true).length;
    return { total: services.length, active, inactive };
  }, [services]);

  const handleSave = async () => {
    setSaveError("");
    if (!formName.trim()) {
      setSaveError("Service name is required.");
      return;
    }

    if (TEST_NAME_PATTERNS.test(formName.trim())) {
      setSaveError(`"${formName.trim()}" looks like test/placeholder content and cannot be saved to production. Use a real service name.`);
      return;
    }

    if (editingId) {
      await supabaseAdmin
        .from("service_types")
        .update({ name: formName, description: formDesc })
        .eq("id", editingId);
    } else {
      await supabaseAdmin.from("service_types").insert({
        name: formName,
        description: formDesc,
        is_active: true,
      });
    }

    setShowForm(false);
    setFormName("");
    setFormDesc("");
    setEditingId(null);
    setSaveError("");
    loadServices();
  };

  const handleEdit = (service: ServiceType) => {
    setEditingId(service.id);
    setFormName(service.name);
    setFormDesc(service.description);
    // icon not in schema
    setShowForm(true);
  };

  const toggleStatus = async (id: string, currentlyActive: boolean) => {
    await supabaseAdmin
      .from("service_types")
      .update({ is_active: !currentlyActive })
      .eq("id", id);
    loadServices();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await supabaseAdmin.from("service_types").delete().eq("id", deleteTarget.id);
    setDeleteTarget(null);
    loadServices();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold" style={{ color: "#2E3192" }}>
          Service Types
        </h1>
        <button
          onClick={() => {
            setEditingId(null);
            setFormName("");
            setFormDesc("");
            setSaveError("");
            setShowForm(true);
          }}
          className="px-5 py-2.5 bg-[#2E3192] text-white rounded-xl text-sm font-bold hover:opacity-90"
        >
          + Add Service Type
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-gray-100">
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">
            Total Services
          </p>
          <p className="text-2xl font-black" style={{ color: "#2E3192" }}>
            {stats.total}
          </p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-gray-100">
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">
            Active
          </p>
          <p className="text-2xl font-black text-green-600">{stats.active}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-gray-100">
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">
            Inactive
          </p>
          <p className="text-2xl font-black text-gray-400">{stats.inactive}</p>
        </div>
      </div>

      {/* Warning: test/placeholder services detected in database */}
      {services.filter((s) => TEST_NAME_PATTERNS.test(s.name)).length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-2xl px-6 py-4 flex items-start gap-3">
          <span className="text-red-500 text-lg flex-shrink-0">⚠</span>
          <div>
            <p className="text-sm font-bold text-red-700 mb-1">Test/placeholder content detected</p>
            <p className="text-xs text-red-600">
              The following service types appear to be test data and should be deleted before going live:{" "}
              <strong>{services.filter((s) => TEST_NAME_PATTERNS.test(s.name)).map((s) => `"${s.name}"`).join(", ")}</strong>.
              Delete them using the Delete button in the table below.
            </p>
          </div>
        </div>
      )}

      {/* Add/Edit Form */}
      {showForm && (
        <div className="bg-white rounded-2xl border border-gray-100 p-6">
          <h3 className="font-bold mb-4" style={{ color: "#2E3192" }}>
            {editingId ? "Edit Service Type" : "New Service Type"}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase mb-2">
                Service Name
              </label>
              <input
                type="text"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm focus:outline-none focus:border-[#2E3192]"
                placeholder="e.g. Property Visit"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase mb-2">
                Description
              </label>
              <input
                type="text"
                value={formDesc}
                onChange={(e) => setFormDesc(e.target.value)}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm focus:outline-none focus:border-[#2E3192]"
                placeholder="Brief description"
              />
            </div>
          </div>
          {saveError && (
            <p className="text-red-600 text-xs font-bold mb-3 bg-red-50 border border-red-100 rounded-xl px-4 py-2">
              ⚠ {saveError}
            </p>
          )}
          <div className="flex gap-3">
            <button
              onClick={handleSave}
              className="px-5 py-2.5 bg-[#2E3192] text-white rounded-xl text-sm font-bold hover:opacity-90"
            >
              {editingId ? "Update" : "Create"}
            </button>
            <button
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
                setSaveError("");
              }}
              className="px-5 py-2.5 bg-gray-100 text-gray-600 rounded-xl text-sm font-bold hover:bg-gray-200"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-50">
          <input
            type="text"
            placeholder="Search service types..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full max-w-md px-4 py-2 bg-gray-50 border border-gray-100 rounded-lg text-sm focus:outline-none focus:border-[#2E3192]"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-xs uppercase font-bold border-b border-gray-50">
                <th className="px-6 py-4">Icon</th>
                <th className="px-6 py-4">Service Name</th>
                <th className="px-6 py-4">Description</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-sm">
              {loading && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-8 text-center text-gray-400"
                  >
                    Loading...
                  </td>
                </tr>
              )}
              {!loading && filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-8 text-center text-gray-400"
                  >
                    No service types found.
                  </td>
                </tr>
              )}
              {filtered.map((service) => (
                <tr
                  key={service.id}
                  className="hover:bg-gray-50 transition-colors"
                >
                  <td className="px-6 py-4">
                    <div
                      className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-lg"
                      style={{ color: "#2E3192" }}
                    >
                      {"\u2699"}
                    </div>
                  </td>
                  <td className="px-6 py-4 font-bold text-gray-900">
                    {service.name}
                  </td>
                  <td className="px-6 py-4 text-gray-600">
                    {service.description || "\u2014"}
                  </td>
                  <td className="px-6 py-4">
                    <button
                      onClick={() =>
                        toggleStatus(service.id, service.is_active)
                      }
                      className={`px-3 py-1 rounded text-[10px] font-bold uppercase ${
                        service.is_active
                          ? "bg-green-100 text-green-700"
                          : "bg-gray-100 text-gray-500"
                      }`}
                    >
                      {service.is_active ? "Active" : "Inactive"}
                    </button>
                  </td>
                  <td className="px-6 py-4 text-right space-x-2">
                    <button
                      onClick={() => handleEdit(service)}
                      className="px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg text-xs font-bold hover:bg-blue-100"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => setDeleteTarget(service)}
                      className="px-3 py-1.5 bg-red-50 text-red-600 rounded-lg text-xs font-bold hover:bg-red-100"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete Confirm Modal */}
      {deleteTarget && (
        <ConfirmModal
          title="Delete Service Type"
          message={`Are you sure you want to delete "${deleteTarget.name}"? This action cannot be undone.`}
          confirmLabel="Delete"
          danger
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
};

export default ServiceTypes;
