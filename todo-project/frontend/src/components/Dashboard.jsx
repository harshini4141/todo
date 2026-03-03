import React, { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const PIE_COLORS = ["#22c55e", "#ef4444"];

export default function Dashboard({ todos, mode = "all" }) {
  const { priorityData, statusData, monthlyData } = useMemo(() => {
    const priorityData = ["High", "Medium", "Low"].map((priority) => ({
      name: priority,
      count: todos.filter((task) => task.priority === priority).length,
    }));

    const completed = todos.filter((task) => task.completed).length;
    const pending = todos.length - completed;
    const statusData = [
      { name: "Completed", value: completed },
      { name: "Pending", value: pending },
    ];

    const months = [];
    const now = new Date();
    for (let index = 5; index >= 0; index -= 1) {
      const date = new Date(now.getFullYear(), now.getMonth() - index, 1);
      const label = `${date.toLocaleString("default", { month: "short" })} ${String(date.getFullYear()).slice(-2)}`;
      months.push({ key: `${date.getFullYear()}-${date.getMonth()}`, name: label, count: 0 });
    }

    todos.forEach((task) => {
      const date = new Date(task.created_at || task.updated_at || Date.now());
      const key = `${date.getFullYear()}-${date.getMonth()}`;
      const month = months.find((item) => item.key === key);
      if (month) {
        month.count += 1;
      }
    });

    return {
      priorityData,
      statusData,
      monthlyData: months,
    };
  }, [todos]);

  if (mode === "priority") {
    return (
      <section className="analytics-grid fade-in">
        <article className="chart-card full-width">
          <h3>Audit Status (Priority)</h3>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={priorityData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Legend />
              <Bar dataKey="count" fill="#6366f1" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </article>
      </section>
    );
  }

  if (mode === "completed") {
    return (
      <section className="analytics-grid fade-in">
        <article className="chart-card full-width">
          <h3>Completed vs Pending</h3>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie data={statusData} dataKey="value" nameKey="name" outerRadius={84} label>
                {statusData.map((entry, index) => (
                  <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </article>
      </section>
    );
  }

  if (mode === "monthly") {
    return (
      <section className="analytics-grid fade-in">
        <article className="chart-card full-width">
          <h3>Monthly Reports</h3>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Line type="monotone" dataKey="count" stroke="#0ea5e9" strokeWidth={3} />
            </LineChart>
          </ResponsiveContainer>
        </article>
      </section>
    );
  }

  return (
    <section className="analytics-grid fade-in">
      <article className="chart-card">
        <h3>Audit Status (Priority)</h3>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={priorityData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Legend />
            <Bar dataKey="count" fill="#6366f1" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </article>

      <article className="chart-card">
        <h3>Completed vs Pending</h3>
        <ResponsiveContainer width="100%" height={220}>
          <PieChart>
            <Pie data={statusData} dataKey="value" nameKey="name" outerRadius={78} label>
              {statusData.map((entry, index) => (
                <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </article>

      <article className="chart-card full-width">
        <h3>Monthly Reports</h3>
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={monthlyData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Line type="monotone" dataKey="count" stroke="#0ea5e9" strokeWidth={3} />
          </LineChart>
        </ResponsiveContainer>
      </article>
    </section>
  );
}
