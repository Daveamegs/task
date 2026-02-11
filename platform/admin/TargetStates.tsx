import React, { useEffect, useState, useMemo } from "react";
import { supabase } from "../../lib/supabase";

interface TargetState {
  id: string;
  name: string;
  code: string;
  region: string;
  status: string;
}

const TargetStates: React.FC = () => {
  const [states, setStates] = useState<TargetState[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [formName, setFormName] = useState("");
  const [formCode, setFormCode] = useState("");
  const [formRegion, setFormRegion] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

  const loadStates = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("target_states")
      .select("*")
      .order("name");

    if (error) console.error(error);
    setStates(data || []);
    setLoading(false);
  };

  useEffect(() => {
    loadStates();
  }, []);

  const filtered = useMemo(() => {
    if (!search) return states;
    return states.filter(
      (s) =>
        s.name.toLowerCase().includes(search.toLowerCase()) ||
        s.code?.toLowerCase().includes(search.toLowerCase()) ||
        s.region?.toLowerCase().includes(search.toLowerCase())
    );
  }, [states, search]);

  const handleSave = async () => {
    if (!formName.trim()) return;

    if (editingId) {
      await supabase
        .from("target_states")
        .update({ name: formName, code: formCode, region: formRegion })
        .eq("id", editingId);
    } else {
      await supabase
        .from("target_states")
        .insert({ name: formName, code: formCode, region: formRegion, status: "active" });
    }

    setShowForm(false);
    setFormName("");
    setFormCode("");
    setFormRegion("");
    setEditingId(null);
    loadStates();
  };

  const handleEdit = (state: TargetState) => {
    setEditingId(state.id);
    setFormName(state.name);
    setFormCode(state.code);
    setFormRegion(state.region);
    setShowForm(true);
  };

  const toggleStatus = async (id: string, currentStatus: string) => {
    const newStatus = currentStatus === "active" ? "inactive" : "active";
    await supabase.from("target_states").update({ status: newStatus }).eq("id", id);
    loadStates();
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this state?")) return;
    await supabase.from("target_states").delete().eq("id", id);
    loadStates();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold" style={{ color: "#2E3192" }}>Target States</h1>
        <button
          onClick={() => {
            setEditingId(null);
            setFormName("");
            setFormCode("");
            setFormRegion("");
            setShowForm(true);
          }}
          className="px-5 py-2.5 bg-[#2E3192] text-white rounded-xl text-sm font-bold hover:opacity-90"
        >
          + Add State
        </button>
      </div>

      {/* Add/Edit Form */}
      {showForm && (
        <div className="bg-white rounded-2xl border border-gray-100 p-6">
          <h3 className="font-bold mb-4" style={{ color: "#2E3192" }}>
            {editingId ? "Edit State" : "New Target State"}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase mb-2">State Name</label>
              <input
                type="text"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm focus:outline-none focus:border-[#2E3192]"
                placeholder="e.g. Lagos"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase mb-2">State Code</label>
              <input
                type="text"
                value={formCode}
                onChange={(e) => setFormCode(e.target.value)}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm focus:outline-none focus:border-[#2E3192]"
                placeholder="e.g. LG"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Region</label>
              <select
                value={formRegion}
                onChange={(e) => setFormRegion(e.target.value)}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm focus:outline-none focus:border-[#2E3192]"
              >
                <option value="">Select Region</option>
                <option value="South West">South West</option>
                <option value="South East">South East</option>
                <option value="South South">South South</option>
                <option value="North Central">North Central</option>
                <option value="North West">North West</option>
                <option value="North East">North East</option>
              </select>
            </div>
          </div>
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
            placeholder="Search states..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full max-w-md px-4 py-2 bg-gray-50 border border-gray-100 rounded-lg text-sm focus:outline-none focus:border-[#2E3192]"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-xs uppercase font-bold border-b border-gray-50">
                <th className="px-6 py-4">State</th>
                <th className="px-6 py-4">Code</th>
                <th className="px-6 py-4">Region</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-sm">
              {loading && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-gray-400">Loading...</td>
                </tr>
              )}
              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-gray-400">No states found.</td>
                </tr>
              )}
              {filtered.map((state) => (
                <tr key={state.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 font-bold text-gray-900">{state.name}</td>
                  <td className="px-6 py-4 text-gray-600 font-mono">{state.code || "—"}</td>
                  <td className="px-6 py-4">
                    <span className="px-3 py-1 bg-blue-50 text-blue-700 rounded text-[10px] font-bold">
                      {state.region || "—"}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <button
                      onClick={() => toggleStatus(state.id, state.status)}
                      className={`px-3 py-1 rounded text-[10px] font-bold uppercase ${
                        state.status === "active"
                          ? "bg-green-100 text-green-700"
                          : "bg-gray-100 text-gray-500"
                      }`}
                    >
                      {state.status}
                    </button>
                  </td>
                  <td className="px-6 py-4 text-right space-x-2">
                    <button
                      onClick={() => handleEdit(state)}
                      className="px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg text-xs font-bold hover:bg-blue-100"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(state.id)}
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
    </div>
  );
};

export default TargetStates;
