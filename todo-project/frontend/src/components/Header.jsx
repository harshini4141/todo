import React from "react";

export default function Header({ user, darkMode, onToggleTheme, onLogout, pages, activePage, onPageChange }) {
  return (
    <aside className="sidebar fade-in">
      <div className="sidebar-head">
        <h2>Dashboard</h2>
        <p>{user.username} ({user.role})</p>
      </div>

      <nav className="dashboard-nav" aria-label="Dashboard pages">
        {pages.map((page) => (
          <button
            key={page.key}
            type="button"
            className={`nav-btn ${activePage === page.key ? "nav-btn-active" : ""}`}
            onClick={() => onPageChange(page.key)}
          >
            {page.label}
          </button>
        ))}
      </nav>

      <div className="sidebar-actions">
        <button type="button" onClick={onToggleTheme}>{darkMode ? "☀ Light" : "🌙 Dark"}</button>
        <button type="button" onClick={onLogout}>Logout</button>
      </div>
    </aside>
  );
}
