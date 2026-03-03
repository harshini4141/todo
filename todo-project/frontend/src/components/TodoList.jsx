import React from "react";
import TodoItem from "./TodoItem.jsx";

export default function TodoList({
  todos,
  onToggle,
  onDelete,
  onUpdate,
  onUpload,
  categories,
  priorities,
  draggable,
}) {
  if (!todos.length) {
    return <p className="empty-state">No todos yet. Add your first task.</p>;
  }

  return (
    <ul className="todo-list">
      {todos.map((todo) => (
        <TodoItem
          key={todo.id}
          todo={todo}
          onToggle={onToggle}
          onDelete={onDelete}
          onUpdate={onUpdate}
          onUpload={onUpload}
          categories={categories}
          priorities={priorities}
          draggable={draggable}
        />
      ))}
    </ul>
  );
}
