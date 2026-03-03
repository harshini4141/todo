import { useEffect, useState } from "react";
import TodoList from "./components/TodoList";
import { todoService } from "./services/todoService";

export default function App() {
  const [todos, setTodos] = useState([]);
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function loadTodos() {
    setLoading(true);
    setError("");
    try {
      const data = await todoService.getAll();
      setTodos(data);
    } catch (err) {
      setError("Failed to load todos");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTodos();
  }, []);

  async function handleAddTodo(event) {
    event.preventDefault();
    if (!title.trim()) return;

    try {
      await todoService.create({ title: title.trim(), description: null, completed: false });
      setTitle("");
      await loadTodos();
    } catch (err) {
      setError("Failed to create todo");
    }
  }

  async function handleToggleTodo(todo) {
    try {
      await todoService.update(todo.id, {
        title: todo.title,
        description: todo.description,
        completed: !todo.completed,
      });
      await loadTodos();
    } catch (err) {
      setError("Failed to update todo");
    }
  }

  async function handleDeleteTodo(id) {
    try {
      await todoService.remove(id);
      await loadTodos();
    } catch (err) {
      setError("Failed to delete todo");
    }
  }

  return (
    <main className="app-shell">
      <section className="card">
        <h1>Todo Project</h1>
        <form onSubmit={handleAddTodo} className="todo-form">
          <input
            type="text"
            placeholder="Add a task"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
          <button type="submit">Add</button>
        </form>

        {loading ? <p>Loading...</p> : <TodoList todos={todos} onToggle={handleToggleTodo} onDelete={handleDeleteTodo} />}
        {error ? <p className="error">{error}</p> : null}
      </section>
    </main>
  );
}
