import React, { useState } from "react";

function to12HourParts(value) {
  if (!value) {
    return { date: "", time: "", period: "AM" };
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return { date: "", time: "", period: "AM" };
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const hours24 = date.getHours();
  const period = hours24 >= 12 ? "PM" : "AM";
  const hours12 = hours24 % 12 || 12;

  return {
    date: `${year}-${month}-${day}`,
    time: `${String(hours12).padStart(2, "0")}:${minutes}`,
    period,
  };
}

function to24Hour(hour12, period) {
  const parsedHour = Number.parseInt(hour12, 10);
  if (Number.isNaN(parsedHour) || parsedHour < 1 || parsedHour > 12) {
    return null;
  }

  if (period === "AM") {
    return parsedHour === 12 ? 0 : parsedHour;
  }

  return parsedHour === 12 ? 12 : parsedHour + 12;
}

function buildDateTimeLocal(dateValue, timeValue, periodValue) {
  if (!dateValue || !timeValue || !periodValue) {
    return null;
  }

  const [hour12, minute] = timeValue.split(":");
  const hour24 = to24Hour(hour12, periodValue);
  if (hour24 === null || minute === undefined) {
    return null;
  }

  return `${dateValue}T${String(hour24).padStart(2, "0")}:${minute}`;
}

export default function TodoItem({ todo, onToggle, onDelete, onUpdate, onUpload, categories, priorities }) {
  const initialDue = to12HourParts(todo.due_date);
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(todo.title);
  const [editCategory, setEditCategory] = useState(todo.category || "Personal");
  const [editPriority, setEditPriority] = useState(todo.priority || "Medium");
  const [editStatus, setEditStatus] = useState(todo.status || "Todo");
  const [editDueDate, setEditDueDate] = useState(initialDue.date);
  const [editDueTime, setEditDueTime] = useState(initialDue.time);
  const [editDuePeriod, setEditDuePeriod] = useState(initialDue.period);
  const [uploadFile, setUploadFile] = useState(null);

  function getPriorityClass(priority) {
    if (priority === "High") return "priority-high";
    if (priority === "Medium") return "priority-medium";
    return "priority-low";
  }

  async function handleSave() {
    if (!editTitle.trim()) {
      return;
    }

    await onUpdate(todo.id, {
      title: editTitle.trim(),
      description: todo.description,
      completed: editStatus === "Done",
      due_date: buildDateTimeLocal(editDueDate, editDueTime, editDuePeriod),
      category: editCategory,
      priority: editPriority,
      status: editStatus,
    });

    if (uploadFile) {
      await onUpload(todo.id, uploadFile);
      setUploadFile(null);
    }

    setIsEditing(false);
  }

  return (
    <li
      className="todo-item"
      draggable
      onDragStart={(event) => event.dataTransfer.setData("todoId", String(todo.id))}
    >
      <div className="todo-main">
        <label className="todo-label">
          <input
            type="checkbox"
            checked={todo.completed}
            onChange={() => onToggle(todo)}
          />
          <span className={todo.completed ? "completed" : ""}>{todo.title}</span>
        </label>
        <div className="todo-meta">
          <span>{todo.category}</span>
          <span className={`priority-pill ${getPriorityClass(todo.priority)}`}>{todo.priority || "Medium"}</span>
          <span>{todo.status || "Todo"}</span>
          <span>{todo.due_date ? `Due: ${new Date(todo.due_date).toLocaleString()}` : "No due date"}</span>
          <span>{todo.completed ? "Complete" : "Incomplete"}</span>
          {todo.attachment_path ? (
            <a href={todo.attachment_path} target="_blank" rel="noreferrer">
              Attachment
            </a>
          ) : null}
        </div>

        {isEditing ? (
          <div className="edit-panel">
            <input value={editTitle} onChange={(event) => setEditTitle(event.target.value)} />
            <input
              type="date"
              value={editDueDate}
              onChange={(event) => setEditDueDate(event.target.value)}
            />
            <input
              type="time"
              value={editDueTime}
              onChange={(event) => setEditDueTime(event.target.value)}
            />
            <select value={editDuePeriod} onChange={(event) => setEditDuePeriod(event.target.value)}>
              <option value="AM">AM</option>
              <option value="PM">PM</option>
            </select>
            <select value={editCategory} onChange={(event) => setEditCategory(event.target.value)}>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
            <select value={editPriority} onChange={(event) => setEditPriority(event.target.value)}>
              {priorities.map((priority) => (
                <option key={priority} value={priority}>
                  {priority}
                </option>
              ))}
            </select>
            <select value={editStatus} onChange={(event) => setEditStatus(event.target.value)}>
              <option value="Todo">Todo</option>
              <option value="In Progress">In Progress</option>
              <option value="Done">Done</option>
            </select>
            <input type="file" onChange={(event) => setUploadFile(event.target.files?.[0] || null)} />
            <div className="edit-actions">
              <button onClick={handleSave}>Save</button>
              <button onClick={() => setIsEditing(false)}>Cancel</button>
            </div>
          </div>
        ) : null}
      </div>

      <div className="todo-actions">
        <button onClick={() => setIsEditing((value) => !value)}>
          {isEditing ? "Close" : "Edit"}
        </button>
        <button onClick={() => onDelete(todo.id)} className="danger-btn">
          Delete
        </button>
      </div>
    </li>
  );
}
