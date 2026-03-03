export default function TodoItem({ todo, onToggle, onDelete }) {
  return (
    <li className="todo-item">
      <label className="todo-label">
        <input
          type="checkbox"
          checked={todo.completed}
          onChange={() => onToggle(todo)}
        />
        <span className={todo.completed ? "completed" : ""}>{todo.title}</span>
      </label>
      <button onClick={() => onDelete(todo.id)} className="danger-btn">
        Delete
      </button>
    </li>
  );
}
