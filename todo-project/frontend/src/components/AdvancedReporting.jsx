import React, { useMemo } from "react";

export default function AdvancedReporting({ todos }) {
  const rows = useMemo(() => {
    const categories = ["Work", "Personal", "Study"];
    return categories.map((category) => {
      const categoryTodos = todos.filter((item) => item.category === category);
      const completed = categoryTodos.filter((item) => item.completed).length;
      const total = categoryTodos.length;
      return {
        category,
        total,
        completed,
        pending: total - completed,
        rate: total ? `${Math.round((completed / total) * 100)}%` : "0%",
      };
    });
  }, [todos]);

  return (
    <section className="report-card fade-in">
      <h3>Advanced Reporting</h3>
      <div className="report-table-wrap">
        <table className="report-table">
          <thead>
            <tr>
              <th>Category</th>
              <th>Total</th>
              <th>Completed</th>
              <th>Pending</th>
              <th>Completion %</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.category}>
                <td>{row.category}</td>
                <td>{row.total}</td>
                <td>{row.completed}</td>
                <td>{row.pending}</td>
                <td>{row.rate}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
