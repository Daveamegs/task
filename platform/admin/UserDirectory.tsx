import React, { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

interface UserRow {
  id: string;
  full_name: string;
  email: string;
  role: string;
}

const UserDirectory: React.FC = () => {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadUsers = async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select(`
          id,
          full_name,
          email,
          user_roles (
            roles ( name )
          )
        `);

      if (error) {
        alert("Failed to load users");
        console.error(error);
      } else {
        const mapped =
          data?.map((u: any) => ({
            id: u.id,
            full_name: u.full_name || "—",
            email: u.email,
            role: u.user_roles?.[0]?.roles?.name || "Client",
          })) || [];

        setUsers(mapped);
      }

      setLoading(false);
    };

    loadUsers();
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold brand-blue">User Directory</h1>

      <div className="bg-white rounded-2xl border overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-gray-50 text-gray-500 text-xs uppercase">
              <th className="px-6 py-4">Name</th>
              <th className="px-6 py-4">Email</th>
              <th className="px-6 py-4">Role</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading && (
              <tr>
                <td colSpan={3} className="px-6 py-8 text-center">
                  Loading...
                </td>
              </tr>
            )}

            {!loading && users.length === 0 && (
              <tr>
                <td colSpan={3} className="px-6 py-8 text-center">
                  No users found.
                </td>
              </tr>
            )}

            {users.map((u) => (
              <tr key={u.id}>
                <td className="px-6 py-4 font-medium">{u.full_name}</td>
                <td className="px-6 py-4 text-gray-600">{u.email}</td>
                <td className="px-6 py-4">
                  <span className="px-3 py-1 rounded text-xs bg-blue-100 text-blue-700">
                    {u.role}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default UserDirectory;
