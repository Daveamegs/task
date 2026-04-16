import React, { useEffect, useState, useMemo } from "react";
import { supabaseAdmin } from "../../lib/supabase";
import "../../lib/chartSetup";
import { Line, Bar } from "react-chartjs-2";
import AdminStatsCard from "../components/AdminStatsCard";

const Reports: React.FC = () => {
  const [tasks, setTasks] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      const [taskRes, paymentRes, userRes] = await Promise.all([
        supabaseAdmin.from("tasks").select("id, service_type, status, created_at"),
        supabaseAdmin
          .from("payments")
          .select("id, status, created_at, invoice:invoice_id(amount)")
          .eq("status", "verified"),
        supabaseAdmin.from("profiles").select("id, created_at"),
      ]);

      setTasks(taskRes.data || []);
      setPayments(paymentRes.data || []);
      setUsers(userRes.data || []);
      setLoading(false);
    };
    loadData();
  }, []);

  const kpis = useMemo(() => {
    const totalRevenue = payments.reduce(
      (s, p) => s + ((p as any).invoice?.amount || p.amount || 0),
      0
    );
    const completedTasks = tasks.filter(
      (t) => t.status === "Completed"
    ).length;

    const now = new Date();
    const thisMonth = now.getMonth();
    const lastMonth = thisMonth === 0 ? 11 : thisMonth - 1;

    const newUsersThisMonth = users.filter(
      (u) => new Date(u.created_at).getMonth() === thisMonth
    ).length;
    const newUsersLastMonth = users.filter(
      (u) => new Date(u.created_at).getMonth() === lastMonth
    ).length;
    const userGrowth =
      newUsersLastMonth > 0
        ? Math.round(
            ((newUsersThisMonth - newUsersLastMonth) / newUsersLastMonth) *
              100
          )
        : 0;

    return { totalRevenue, completedTasks, newUsersThisMonth, userGrowth };
  }, [tasks, payments, users]);

  const serviceBreakdown = useMemo(() => {
    const counts: Record<string, number> = {};
    tasks.forEach((t) => {
      counts[t.service_type] = (counts[t.service_type] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([service, count]) => ({ service, count }))
      .sort((a, b) => b.count - a.count);
  }, [tasks]);

  // Monthly revenue chart data
  const revenueChartData = useMemo(() => {
    const months: string[] = [];
    const values: number[] = [];
    const now = new Date();

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push(
        d.toLocaleDateString("en-US", { month: "short", year: "2-digit" })
      );
      const monthPayments = payments.filter((p) => {
        const pd = new Date(p.created_at);
        return (
          pd.getMonth() === d.getMonth() &&
          pd.getFullYear() === d.getFullYear()
        );
      });
      values.push(
        monthPayments.reduce((s: number, p: any) => s + (p.invoice?.amount || p.amount || 0), 0)
      );
    }

    return {
      labels: months,
      datasets: [
        {
          label: "Revenue",
          data: values,
          borderColor: "#2E3192",
          backgroundColor: "rgba(46,49,146,0.1)",
          fill: true,
          tension: 0.4,
          pointBackgroundColor: "#2E3192",
        },
      ],
    };
  }, [payments]);

  // Tasks by service type bar chart
  const serviceChartData = useMemo(() => {
    return {
      labels: serviceBreakdown.map((s) => s.service),
      datasets: [
        {
          label: "Tasks",
          data: serviceBreakdown.map((s) => s.count),
          backgroundColor: "#2E3192",
          borderRadius: 8,
        },
      ],
    };
  }, [serviceBreakdown]);

  const exportCSV = () => {
    const headers = ["Service Type", "Task Count", "Percentage"];
    const total = tasks.length || 1;
    const rows = serviceBreakdown.map((s) => {
      const pct = ((s.count / total) * 100).toFixed(1);
      return `"${s.service}",${s.count},${pct}%`;
    });
    rows.push(`"TOTAL",${tasks.length},100%`);
    rows.push("");
    rows.push(`"Total Revenue (Verified)","${kpis.totalRevenue}",""`);
    rows.push(`"Tasks Completed","${kpis.completedTasks}",""`);

    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `oneus-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <p className="text-gray-400">Loading reports...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold" style={{ color: "#2E3192" }}>
          Reports & Analytics
        </h1>
        <button
          onClick={exportCSV}
          className="px-5 py-2.5 bg-[#2E3192] text-white rounded-xl text-sm font-bold hover:opacity-90"
        >
          Export CSV
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <AdminStatsCard
          label="Total Revenue"
          value={`\u20A6${kpis.totalRevenue.toLocaleString()}`}
        />
        <AdminStatsCard
          label="Tasks Completed"
          value={kpis.completedTasks}
          valueColor="#22c55e"
        />
        <AdminStatsCard
          label="New Users This Month"
          value={kpis.newUsersThisMonth}
          trend={
            kpis.userGrowth !== 0
              ? `${kpis.userGrowth > 0 ? "+" : ""}${kpis.userGrowth}% vs last month`
              : undefined
          }
          trendUp={kpis.userGrowth > 0 ? true : kpis.userGrowth < 0 ? false : undefined}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Revenue Line Chart */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100">
          <h3
            className="text-sm font-bold mb-4"
            style={{ color: "#2E3192" }}
          >
            Monthly Revenue
          </h3>
          <div style={{ height: 260 }}>
            <Line
              data={revenueChartData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                  y: {
                    beginAtZero: true,
                    ticks: {
                      callback: (value) =>
                        `\u20A6${Number(value).toLocaleString()}`,
                    },
                  },
                },
              }}
            />
          </div>
        </div>

        {/* Tasks by Service Type Bar Chart */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100">
          <h3
            className="text-sm font-bold mb-4"
            style={{ color: "#2E3192" }}
          >
            Tasks by Service Type
          </h3>
          <div style={{ height: 260 }}>
            {serviceBreakdown.length > 0 ? (
              <Bar
                data={serviceChartData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { display: false } },
                  scales: {
                    y: { beginAtZero: true, ticks: { stepSize: 1 } },
                  },
                }}
              />
            ) : (
              <div className="flex items-center justify-center h-full">
                <p className="text-sm text-gray-400">No task data yet.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Reports;
