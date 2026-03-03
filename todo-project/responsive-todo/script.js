const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const dueDateInput = document.getElementById("dueDateInput");
const priorityInput = document.getElementById("priorityInput");
const statusFilter = document.getElementById("statusFilter");
const searchInput = document.getElementById("searchInput");
const taskList = document.getElementById("taskList");
const themeToggle = document.getElementById("themeToggle");

let tasks = JSON.parse(localStorage.getItem("responsiveTodoTasks") || "[]");

const theme = localStorage.getItem("responsiveTodoTheme") || "light";
document.body.classList.toggle("dark", theme === "dark");
themeToggle.textContent = theme === "dark" ? "☀️ Light" : "🌙 Dark";

themeToggle.addEventListener("click", () => {
  const dark = !document.body.classList.contains("dark");
  document.body.classList.toggle("dark", dark);
  localStorage.setItem("responsiveTodoTheme", dark ? "dark" : "light");
  themeToggle.textContent = dark ? "☀️ Light" : "🌙 Dark";
});

function saveTasks() {
  localStorage.setItem("responsiveTodoTasks", JSON.stringify(tasks));
}

function formatDate(dateValue) {
  if (!dateValue) return "No due date";
  return new Date(dateValue).toLocaleDateString();
}

function priorityClass(priority) {
  return {
    High: "priority-high",
    Medium: "priority-medium",
    Low: "priority-low",
  }[priority] || "priority-medium";
}

function filteredTasks() {
  const search = searchInput.value.trim().toLowerCase();
  const filter = statusFilter.value;

  return tasks.filter((task) => {
    const matchesSearch = task.title.toLowerCase().includes(search);
    const matchesStatus =
      filter === "all" ||
      (filter === "completed" && task.completed) ||
      (filter === "pending" && !task.completed);

    return matchesSearch && matchesStatus;
  });
}

function renderTasks() {
  const visible = filteredTasks();

  if (!visible.length) {
    taskList.innerHTML = '<li class="empty">No tasks found.</li>';
    return;
  }

  taskList.innerHTML = visible
    .map(
      (task) => `
      <li class="task-item" data-id="${task.id}">
        <input type="checkbox" class="toggle-complete" ${task.completed ? "checked" : ""} />

        <div class="task-main">
          <p class="task-title ${task.completed ? "done" : ""}">${task.title}</p>
          <div class="task-meta">
            <span class="badge ${priorityClass(task.priority)}">${task.priority}</span>
            <span class="badge badge-status">${task.completed ? "Completed" : "Pending"}</span>
            <span class="badge">${formatDate(task.dueDate)}</span>
          </div>
        </div>

        <div class="task-actions">
          <button class="icon-btn edit-btn" data-action="edit">Edit</button>
          <button class="icon-btn delete-btn" data-action="delete">Delete</button>
        </div>
      </li>
    `
    )
    .join("");
}

function addTask(event) {
  event.preventDefault();

  const title = taskInput.value.trim();
  const dueDate = dueDateInput.value || null;
  const priority = priorityInput.value;

  if (!title) return;

  tasks.unshift({
    id: crypto.randomUUID(),
    title,
    dueDate,
    priority,
    completed: false,
  });

  saveTasks();
  renderTasks();
  taskForm.reset();
  priorityInput.value = "Medium";
}

function handleListClick(event) {
  const item = event.target.closest(".task-item");
  if (!item) return;

  const id = item.dataset.id;
  const task = tasks.find((t) => t.id === id);
  if (!task) return;

  if (event.target.classList.contains("toggle-complete")) {
    task.completed = event.target.checked;
    saveTasks();
    renderTasks();
    return;
  }

  const action = event.target.dataset.action;

  if (action === "delete") {
    tasks = tasks.filter((t) => t.id !== id);
    saveTasks();
    renderTasks();
  }

  if (action === "edit") {
    const nextTitle = prompt("Edit task title", task.title);
    if (nextTitle === null) return;

    const trimmed = nextTitle.trim();
    if (!trimmed) return;

    task.title = trimmed;
    saveTasks();
    renderTasks();
  }
}

taskForm.addEventListener("submit", addTask);
taskList.addEventListener("click", handleListClick);
searchInput.addEventListener("input", renderTasks);
statusFilter.addEventListener("change", renderTasks);

renderTasks();
