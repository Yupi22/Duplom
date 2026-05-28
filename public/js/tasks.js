let tasksData = [];

async function loadTasks() {
  const projectId = document.getElementById("projectFilter")?.value || "";
  const url = projectId ? `/tasks?project_id=${projectId}` : "/tasks";
  const res = await API.get(url);
  if (!res.success) { Toast.show("Ошибка загрузки", "error"); return; }
  tasksData = res.data;
  renderTasks(tasksData);
  await loadTaskSelects();
}

function renderTasks(tasks) {
  const tbody = document.querySelector("#tasksTable tbody");
  if (!tbody) return;
  if (!tasks.length) {
    tbody.innerHTML = '<tr><td colspan="8" class="empty-state"><i class="fas fa-tasks"></i>Нет задач</td>' + '</tr>';
    return;
  }
  tbody.innerHTML = tasks.map(t => `
    <tr>
      <td><strong>${escapeHtml(t.task_name)}</strong></td>
      <td>${t.project_name || "-"}</td>
      <td>${t.assigned_name || "-"}</td>
      <td><span class="status-badge ${t.priority}">${t.priority === "high" ? "Высокий" : t.priority === "medium" ? "Средний" : "Низкий"}</span></td>
      <td>${Format.date(t.due_date) || "-"}</td>
      <td><span class="status-badge ${t.status}">${t.status === "in_progress" ? "В работе" : t.status === "completed" ? "Завершена" : "Новая"}</span></td>
      <td>
        <div class="actions">
          <button class="action-btn" onclick="openStatusModal(${t.task_id}, '${t.status}')" title="Изменить статус"><i class="fas fa-edit"></i></button>
          <button class="action-btn delete" onclick="deleteTask(${t.task_id})" title="Удалить задачу"><i class="fas fa-trash"></i></button>
        </div>
      </td>
    </tr>
  `).join("");
}

function escapeHtml(str) {
  if (!str) return "";
  return str.replace(/[&<>]/g, function(m) {
    if (m === '&') return '&amp;';
    if (m === '<') return '&lt;';
    if (m === '>') return '&gt;';
    return m;
  });
}

async function loadTaskSelects() {
  const projects = await API.get("/projects");
  const employees = await API.get("/employees");
  const projectSelect = document.getElementById("taskProject");
  if (projectSelect && projects.success) {
    projectSelect.innerHTML = '<option value="">Выберите проект</option>' + projects.data.map(p => `<option value="${p.project_id}">${escapeHtml(p.project_name)}</option>`).join("");
  }
  const assigneeSelect = document.getElementById("taskAssignee");
  if (assigneeSelect && employees.success) {
    assigneeSelect.innerHTML = '<option value="">Выберите исполнителя</option>' + employees.data.map(e => `<option value="${e.employee_id}">${escapeHtml(e.first_name)} ${escapeHtml(e.last_name)}</option>`).join("");
  }
  const filterSelect = document.getElementById("projectFilter");
  if (filterSelect && projects.success) {
    filterSelect.innerHTML = '<option value="">Все проекты</option>' + projects.data.map(p => `<option value="${p.project_id}">${escapeHtml(p.project_name)}</option>`).join("");
    filterSelect.onchange = loadTasks;
  }
}

function openTaskModal() {
  document.getElementById("taskForm")?.reset();
  document.getElementById("taskModalTitle").innerHTML = '<i class="fas fa-plus"></i> Новая задача';
  
  const dueDate = document.getElementById("taskDueDate");
  if (dueDate) setDateRestriction(dueDate);
  
  openModal("taskModal");
}

async function saveTask(e) {
  e.preventDefault();
  
  const dueDate = document.getElementById("taskDueDate").value;
  if (dueDate && !validateDate(dueDate)) {
    Toast.show("Дата выполнения не может быть раньше 2020 года", "error");
    return;
  }
  
  const data = {
    project_id: document.getElementById("taskProject").value || null,
    assigned_to: document.getElementById("taskAssignee").value || null,
    task_name: document.getElementById("taskName").value,
    description: document.getElementById("taskDescription").value || null,
    priority: document.getElementById("taskPriority").value,
    status: document.getElementById("taskStatus").value,
    due_date: dueDate || null,
    estimated_hours: parseFloat(document.getElementById("taskEstimatedHours").value) || null
  };
  
  const res = await API.post("/tasks", data);
  if (res.success) {
    Toast.show("Задача создана", "success");
    closeModal("taskModal");
    loadTasks();
  } else { 
    Toast.show(res.error || "Ошибка", "error"); 
  }
}

function openStatusModal(id, currentStatus) {
  document.getElementById("currentTaskId").value = id;
  document.getElementById("taskStatusSelect").value = currentStatus;
  openModal("statusModal");
}

async function updateTaskStatus() {
  const id = document.getElementById("currentTaskId").value;
  const status = document.getElementById("taskStatusSelect").value;
  const actualHours = document.getElementById("taskActualHours").value;
  
  const res = await API.put(`/tasks/${id}/status`, { status, actual_hours: actualHours || null });
  if (res.success) {
    Toast.show("Статус обновлён", "success");
    closeModal("statusModal");
    loadTasks();
  } else { 
    Toast.show(res.error || "Ошибка", "error"); 
  }
}

// Функция удаления задачи
async function deleteTask(id) {
  if (confirm("Вы уверены, что хотите удалить эту задачу?")) {
    const res = await API.delete(`/tasks/${id}`);
    if (res.success) {
      Toast.show("Задача удалена", "success");
      loadTasks();
    } else {
      Toast.show(res.error || "Ошибка удаления", "error");
    }
  }
}

function filterTasks() {
  const status = document.querySelector(".filter-item.active")?.dataset.filter || "all";
  let filtered = tasksData;
  if (status !== "all") filtered = filtered.filter(t => t.status === status);
  renderTasks(filtered);
}

window.loadTasks = loadTasks;
window.openTaskModal = openTaskModal;
window.saveTask = saveTask;
window.openStatusModal = openStatusModal;
window.updateTaskStatus = updateTaskStatus;
window.deleteTask = deleteTask;
window.filterTasks = filterTasks;