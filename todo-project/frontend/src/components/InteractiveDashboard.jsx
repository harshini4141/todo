import React from "react";

export default function InteractiveDashboard({ todos }) {
  const completed = todos.filter((item) => item.completed).length;
  const pending = todos.length - completed;
  const completionRate = todos.length ? Math.round((completed / todos.length) * 100) : 0;

  return (
    <section className="stats-grid fade-in">
      <article className="stat-card">
        <p>Total Tasks</p>
        <h4>{todos.length}</h4>
      </article>
      <article className="stat-card">
        <p>Completed</p>
        <h4>{completed}</h4>
      </article>
      <article className="stat-card">
        <p>Pending</p>
        <h4>{pending}</h4>
      </article>
      <article className="stat-card">
        <p>Completion Rate</p>
        <h4>{completionRate}%</h4>
      </article>
    </section>
  );
}
