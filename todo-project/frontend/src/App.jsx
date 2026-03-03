import React, { useEffect, useMemo, useRef, useState } from "react";
import AIAssistant from "./components/AIAssistant.jsx";
import AdvancedReporting from "./components/AdvancedReporting.jsx";
import Dashboard from "./components/Dashboard.jsx";
import GamificationDashboard from "./components/GamificationDashboard.jsx";
import Header from "./components/Header.jsx";
import InteractiveDashboard from "./components/InteractiveDashboard.jsx";
import SkeletonLoader from "./components/SkeletonLoader.jsx";
import TodoList from "./components/TodoList.jsx";
import { authService, todoService } from "./services/todoService";

const CATEGORY_OPTIONS = ["Work", "Personal", "Study"];
const PRIORITY_OPTIONS = ["High", "Medium", "Low"];
const STATUS_COLUMNS = ["Todo", "In Progress", "Done"];
const PERIOD_OPTIONS = ["AM", "PM"];
const DASHBOARD_PAGES = [
  { key: "audit-priority", label: "Audit Status (Priority)" },
  { key: "completed-pending", label: "Completed vs Pending" },
  { key: "monthly-reports", label: "Monthly Reports" },
  { key: "advanced-reporting", label: "Advanced Reporting" },
  { key: "ai-assistant", label: "AI Assistant" },
  { key: "gamification", label: "Gamification Dashboard" },
  { key: "task-workspace", label: "Task Workspace" },
];

function to24Hour(hour12, period) {
  const parsedHour = Number.parseInt(hour12, 10);
  if (Number.isNaN(parsedHour) || parsedHour < 1 || parsedHour > 12) return null;
  if (period === "AM") return parsedHour === 12 ? 0 : parsedHour;
  return parsedHour === 12 ? 12 : parsedHour + 12;
}

function buildDateTimeLocal(dateValue, timeValue, periodValue) {
  if (!dateValue || !timeValue || !periodValue) return "";
  const [hour12, minute] = timeValue.split(":");
  const hour24 = to24Hour(hour12, periodValue);
  if (hour24 === null || minute === undefined) return "";
  return `${dateValue}T${String(hour24).padStart(2, "0")}:${minute}`;
}

function toIsoStringOrNull(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

function extractErrorMessage(err, fallback) {
  if (err && typeof err.message === "string" && err.message.trim()) return err.message;
  return fallback;
}

function useDarkMode() {
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem("todo_dark") === "1");
  useEffect(() => {
    document.body.classList.toggle("dark", darkMode);
    localStorage.setItem("todo_dark", darkMode ? "1" : "0");
  }, [darkMode]);
  return [darkMode, setDarkMode];
}

export default function App() {
  const [user, setUser] = useState(authService.getCurrentUser());
  const [darkMode, setDarkMode] = useDarkMode();

  const [authMode, setAuthMode] = useState("login");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [todos, setTodos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [dueTime, setDueTime] = useState("");
  const [duePeriod, setDuePeriod] = useState("AM");
  const [category, setCategory] = useState("Personal");
  const [priority, setPriority] = useState("Medium");

  const [search, setSearch] = useState("");
  const [completedFilter, setCompletedFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("date");
  const [sortOrder, setSortOrder] = useState("desc");

  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [total, setTotal] = useState(0);
  const [activePage, setActivePage] = useState("audit-priority");

  const [kanbanMode, setKanbanMode] = useState(true);
  const notifiedRef = useRef(new Set());

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const queryParams = useMemo(() => {
    return {
      page,
      page_size: pageSize,
      search,
      completed: completedFilter === "all" ? undefined : completedFilter === "completed",
      priority: priorityFilter === "all" ? undefined : priorityFilter,
      category: categoryFilter === "all" ? undefined : categoryFilter,
      status_filter: statusFilter === "all" ? undefined : statusFilter,
      sort_by: sortBy,
      sort_order: sortOrder,
    };
  }, [page, search, completedFilter, priorityFilter, categoryFilter, statusFilter, sortBy, sortOrder]);

  async function loadTodos() {
    if (!authService.isAuthenticated()) return;
    setLoading(true);
    setError("");
    try {
      const data = await todoService.getAll(queryParams);
      setTodos(Array.isArray(data.items) ? data.items : []);
      setTotal(data.total ?? 0);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load todos"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTodos();
  }, [user, queryParams]);

  useEffect(() => {
    if (!user) return undefined;
    const ws = new WebSocket(todoService.websocketUrl);
    ws.onmessage = () => {
      loadTodos();
    };
    return () => ws.close();
  }, [user]);

  useEffect(() => {
    if (!user || !("Notification" in window)) return undefined;
    if (Notification.permission === "default") {
      Notification.requestPermission();
    }

    const interval = setInterval(() => {
      if (Notification.permission !== "granted") return;
      const now = Date.now();
      todos.forEach((todo) => {
        if (!todo.due_date || todo.completed) return;
        const diffMs = new Date(todo.due_date).getTime() - now;
        if (diffMs > 0 && diffMs <= 30 * 60 * 1000 && !notifiedRef.current.has(todo.id)) {
          notifiedRef.current.add(todo.id);
          new Notification("Task Reminder", { body: `${todo.title} is due soon` });
        }
      });
    }, 30000);

    return () => clearInterval(interval);
  }, [todos, user]);

  async function handleRegister(event) {
    event.preventDefault();
    try {
      await authService.register({ username, email, password });
      setAuthMode("login");
      setError("Registered successfully. Please login.");
    } catch (err) {
      setError(extractErrorMessage(err, "Registration failed"));
    }
  }

  async function handleLogin(event) {
    event.preventDefault();
    try {
      const session = await authService.login({ username, password });
      setUser(session.user);
      setError("");
    } catch (err) {
      setError(extractErrorMessage(err, "Login failed"));
    }
  }

  function handleLogout() {
    authService.logout();
    setUser(null);
    setTodos([]);
  }

  async function handleAddTodo(event) {
    event.preventDefault();
    if (!title.trim()) return;
    try {
      await todoService.create({
        title: title.trim(),
        description: null,
        completed: false,
        due_date: toIsoStringOrNull(buildDateTimeLocal(dueDate, dueTime, duePeriod)),
        category,
        priority,
        status: "Todo",
      });
      setTitle("");
      setDueDate("");
      setDueTime("");
      setDuePeriod("AM");
      setCategory("Personal");
      setPriority("Medium");
      await loadTodos();
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to create todo"));
    }
  }

  async function handleToggleTodo(todo) {
    await handleUpdateTodo(todo.id, {
      ...todo,
      completed: !todo.completed,
      status: !todo.completed ? "Done" : "Todo",
    });
  }

  async function handleUpdateTodo(id, updates) {
    try {
      await todoService.update(id, {
        ...updates,
        due_date: toIsoStringOrNull(updates.due_date),
      });
      await loadTodos();
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to update todo"));
    }
  }

  async function handleDeleteTodo(id) {
    try {
      await todoService.remove(id);
      await loadTodos();
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to delete todo"));
    }
  }

  async function handleUpload(todoId, file) {
    try {
      await todoService.uploadAttachment(todoId, file);
      await loadTodos();
    } catch (err) {
      setError(extractErrorMessage(err, "Upload failed"));
    }
  }

  async function handleDrop(todoId, nextStatus) {
    const todo = todos.find((item) => item.id === todoId);
    if (!todo) return;
    await handleUpdateTodo(todo.id, {
      ...todo,
      status: nextStatus,
      completed: nextStatus === "Done",
    });
  }

  function renderAuth() {
    return (
      <section className="card auth-card">
        <h1>{authMode === "login" ? "Login" : "Register"}</h1>
        <form onSubmit={authMode === "login" ? handleLogin : handleRegister} className="auth-form">
          <input value={username} placeholder="Username" onChange={(event) => setUsername(event.target.value)} />
          {authMode === "register" ? (
            <input value={email} placeholder="Email" onChange={(event) => setEmail(event.target.value)} />
          ) : null}
          <input
            type="password"
            value={password}
            placeholder="Password"
            onChange={(event) => setPassword(event.target.value)}
          />
          <button type="submit">{authMode === "login" ? "Login" : "Register"}</button>
        </form>
        <button className="link-btn" onClick={() => setAuthMode(authMode === "login" ? "register" : "login")}>
          {authMode === "login" ? "Need account? Register" : "Already have account? Login"}
        </button>
        {error ? <p className="error">{error}</p> : null}
      </section>
    );
  }

  if (!user) {
    return <main className="app-shell">{renderAuth()}</main>;
  }

  function renderTaskWorkspace() {
    return (
      <>
        <form onSubmit={handleAddTodo} className="todo-form">
          <input value={title} placeholder="Task name" onChange={(event) => setTitle(event.target.value)} />
          <input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} />
          <input type="time" value={dueTime} onChange={(event) => setDueTime(event.target.value)} />
          <select value={duePeriod} onChange={(event) => setDuePeriod(event.target.value)}>
            {PERIOD_OPTIONS.map((period) => (
              <option key={period} value={period}>{period}</option>
            ))}
          </select>
          <select value={category} onChange={(event) => setCategory(event.target.value)}>
            {CATEGORY_OPTIONS.map((option) => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
          <select value={priority} onChange={(event) => setPriority(event.target.value)}>
            {PRIORITY_OPTIONS.map((option) => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
          <button type="submit">Add</button>
        </form>

        <section className="filters-grid">
          <input placeholder="Search by task" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
          <select value={completedFilter} onChange={(event) => { setCompletedFilter(event.target.value); setPage(1); }}>
            <option value="all">All</option>
            <option value="completed">Completed</option>
            <option value="pending">Pending</option>
          </select>
          <select value={priorityFilter} onChange={(event) => { setPriorityFilter(event.target.value); setPage(1); }}>
            <option value="all">All Priority</option>
            {PRIORITY_OPTIONS.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
          <select value={categoryFilter} onChange={(event) => { setCategoryFilter(event.target.value); setPage(1); }}>
            <option value="all">All Category</option>
            {CATEGORY_OPTIONS.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
          <select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}>
            <option value="all">All Status</option>
            {STATUS_COLUMNS.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
          <select value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
            <option value="date">Sort By Date</option>
            <option value="priority">Sort By Priority</option>
            <option value="status">Sort By Status</option>
          </select>
          <select value={sortOrder} onChange={(event) => setSortOrder(event.target.value)}>
            <option value="desc">Desc</option>
            <option value="asc">Asc</option>
          </select>
          <button onClick={() => setKanbanMode((value) => !value)} type="button">{kanbanMode ? "List View" : "Kanban View"}</button>
        </section>

        {loading ? <SkeletonLoader /> : null}

        {kanbanMode ? (
          <section className="kanban-grid">
            {STATUS_COLUMNS.map((statusName) => (
              <div
                key={statusName}
                className="kanban-col"
                onDragOver={(event) => event.preventDefault()}
                onDrop={async (event) => {
                  event.preventDefault();
                  const todoId = Number.parseInt(event.dataTransfer.getData("todoId"), 10);
                  if (!Number.isNaN(todoId)) await handleDrop(todoId, statusName);
                }}
              >
                <h3>{statusName}</h3>
                <TodoList
                  todos={todos.filter((todo) => todo.status === statusName)}
                  onToggle={handleToggleTodo}
                  onDelete={handleDeleteTodo}
                  onUpdate={handleUpdateTodo}
                  onUpload={handleUpload}
                  categories={CATEGORY_OPTIONS}
                  priorities={PRIORITY_OPTIONS}
                  draggable
                />
              </div>
            ))}
          </section>
        ) : (
          <TodoList
            todos={todos}
            onToggle={handleToggleTodo}
            onDelete={handleDeleteTodo}
            onUpdate={handleUpdateTodo}
            onUpload={handleUpload}
            categories={CATEGORY_OPTIONS}
            priorities={PRIORITY_OPTIONS}
            draggable
          />
        )}

        {total > pageSize ? (
          <div className="pagination">
            <button disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>Prev</button>
            <span>Page {page} / {totalPages}</span>
            <button disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>Next</button>
          </div>
        ) : null}
      </>
    );
  }

  function renderDashboardPage() {
    if (activePage === "audit-priority") {
      return <Dashboard todos={todos} mode="priority" />;
    }
    if (activePage === "completed-pending") {
      return <Dashboard todos={todos} mode="completed" />;
    }
    if (activePage === "monthly-reports") {
      return <Dashboard todos={todos} mode="monthly" />;
    }
    if (activePage === "advanced-reporting") {
      return <AdvancedReporting todos={todos} />;
    }
    if (activePage === "ai-assistant") {
      return <AIAssistant todos={todos} />;
    }
    if (activePage === "gamification") {
      return <GamificationDashboard todos={todos} username={user.username} />;
    }
    if (activePage === "task-workspace") {
      return renderTaskWorkspace();
    }

    return <InteractiveDashboard todos={todos} />;
  }

  return (
    <main className="app-shell">
      <section className="card">
        <div className="dashboard-layout">
          <Header
            user={user}
            darkMode={darkMode}
            onToggleTheme={() => setDarkMode((value) => !value)}
            onLogout={handleLogout}
            pages={DASHBOARD_PAGES}
            activePage={activePage}
            onPageChange={setActivePage}
          />

          <section className="dashboard-content">
            {renderDashboardPage()}
            {error ? <p className="error">{error}</p> : null}
          </section>
        </div>
      </section>
    </main>
  );
}
