import React, { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

const AuditLogs: React.FC = () => {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadLogs = async () => {
      const { data, error } = await supabase
        .from("audit_logs")
        .select(`
          id,
          action,
          entity_type,
          entity_id,
          created_at,
          profiles: user_id ( full_name, email )
        `)
        .order("created_at", { ascending: false })
        .limit(100);

      if (error) {
        alert("Failed to load audit logs");
        console.error(error);
      } else {
        setLogs(data || []);
      }

      setLoading(false);
    };

    loadLogs();
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold brand-blue">Audit Logs</h1>

      <div className="bg-white rounded-2xl border overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-gray-50 text-gray-500 text-xs uppercase">
              <th className="px-6 py-4">User</th>
              <th className="px-6 py-4">Action</th>
              <th className="px-6 py-4">Entity</th>
              <th className="px-6 py-4">Time</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading && (
              <tr>
                <td colSpan={4} className="px-6 py-8 text-center">
                  Loading...
                </td>
              </tr>
            )}

            {!loading && logs.length === 0 && (
              <tr>
                <td colSpan={4} className="px-6 py-8 text-center">
                  No logs found.
                </td>
              </tr>
            )}

            {logs.map((log) => (
              <tr key={log.id}>
                <td className="px-6 py-4 text-sm">
                  {log.profiles?.full_name || "System"}
                </td>
                <td className="px-6 py-4 font-medium">{log.action}</td>
                <td className="px-6 py-4 text-gray-600">
                  {log.entity_type}
                </td>
                <td className="px-6 py-4 text-xs text-gray-500">
                  {new Date(log.created_at).toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AuditLogs;
