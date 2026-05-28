let projectsData = [];

async function loadProjects() {
  const res = await API.get("/projects");
  if (!res.success) { Toast.show("Ошибка загрузки", "error"); return; }
  projectsData = res.data;
  
  for (let i = 0; i < projectsData.length; i++) {
    const budgetStats = await API.get(`/projects/${projectsData[i].project_id}/budget-stats`);
    if (budgetStats.success) {
      projectsData[i].spent = budgetStats.data.spent;
      projectsData[i].remaining = budgetStats.data.remaining;
    } else {
      projectsData[i].spent = 0;
      projectsData[i].remaining = projectsData[i].budget || 0;
    }
  }
  
  renderProjects(projectsData);
  await loadProjectSelects();
}

function renderProjects(projects) {
  const tbody = document.querySelector("#projectsTable tbody");
  if (!tbody) return;
  if (!projects.length) {
    tbody.innerHTML = '<tr><td colspan="9" class="empty-state"><i class="fas fa-folder-open"></i>Нет проектов</td></tr>';
    return;
  }
  tbody.innerHTML = projects.map(p => {
    const remainingClass = p.remaining < 0 ? 'negative' : 'positive';
    return `
      <tr>
        <td><strong>${p.project_name}</strong></td>
        <td>${p.company_name || "-"}</td>
        <td>${p.manager_name || "-"}</td>
        <td>${Format.date(p.start_date)}</td>
        <td>${Format.date(p.end_date) || "-"}</td>
        <td>${Format.currency(p.budget)}</td>
        <td>${Format.currency(p.spent || 0)}</td>
        <td class="budget-remaining ${remainingClass}">${Format.currency(p.remaining)}</td>
        <td><span class="status-badge ${p.status}">${p.status === "in_progress" ? "В работе" : p.status === "planned" ? "План" : "Завершён"}</span></td>
        <td><div class="actions"><button class="action-btn" onclick="editProject(${p.project_id})"><i class="fas fa-edit"></i></button><button class="action-btn delete" onclick="deleteProject(${p.project_id})"><i class="fas fa-trash"></i></button></div></td>
      </tr>
    `;
  }).join("");
}

async function loadProjectSelects() {
  const customers = await API.get("/customers");
  const employees = await API.get("/employees");
  const customerSelect = document.getElementById("projectCustomer");
  if (customerSelect && customers.success) {
    customerSelect.innerHTML = '<option value="">Выберите клиента</option>' + customers.data.map(c => `<option value="${c.customer_id}">${c.company_name}</option>`).join("");
  }
  const managerSelect = document.getElementById("projectManager");
  if (managerSelect && employees.success) {
    managerSelect.innerHTML = '<option value="">Выберите менеджера</option>' + employees.data.map(e => `<option value="${e.employee_id}">${e.first_name} ${e.last_name}</option>`).join("");
  }
}

function openProjectModal() {
  document.getElementById("projectForm")?.reset();
  document.getElementById("projectId").value = "";
  document.getElementById("projectModalTitle").innerHTML = '<i class="fas fa-plus"></i> Добавить проект';
  
  const startDate = document.getElementById("projectStartDate");
  const endDate = document.getElementById("projectEndDate");
  if (startDate) setDateRestriction(startDate);
  if (endDate) setDateRestriction(endDate);
  
  openModal("projectModal");
}

async function saveProject(e) {
  e.preventDefault();
  const id = document.getElementById("projectId").value;
  
  const startDate = document.getElementById("projectStartDate").value;
  const endDate = document.getElementById("projectEndDate").value;
  
  if (startDate && !validateDate(startDate)) {
    Toast.show("Дата начала не может быть раньше 2020 года", "error");
    return;
  }
  if (endDate && !validateDate(endDate)) {
    Toast.show("Дата окончания не может быть раньше 2020 года", "error");
    return;
  }
  
  const data = {
    project_name: document.getElementById("projectName").value,
    customer_id: document.getElementById("projectCustomer").value || null,
    project_manager_id: document.getElementById("projectManager").value || null,
    start_date: startDate || null,
    end_date: endDate || null,
    status: document.getElementById("projectStatus").value,
    budget: parseFloat(document.getElementById("projectBudget").value) || null,
    description: document.getElementById("projectDescription").value || null
  };
  
  const res = id ? await API.put(`/projects/${id}`, data) : await API.post("/projects", data);
  if (res.success) {
    Toast.show(id ? "Обновлён" : "Создан", "success");
    closeModal("projectModal");
    loadProjects();
  } else { 
    Toast.show(res.error || "Ошибка", "error"); 
  }
}

function editProject(id) {
  const p = projectsData.find(p => p.project_id === id);
  if (!p) return;
  document.getElementById("projectId").value = p.project_id;
  document.getElementById("projectName").value = p.project_name;
  document.getElementById("projectCustomer").value = p.customer_id || "";
  document.getElementById("projectManager").value = p.project_manager_id || "";
  document.getElementById("projectStartDate").value = p.start_date || "";
  document.getElementById("projectEndDate").value = p.end_date || "";
  document.getElementById("projectStatus").value = p.status;
  document.getElementById("projectBudget").value = p.budget || "";
  document.getElementById("projectDescription").value = p.description || "";
  document.getElementById("projectModalTitle").innerHTML = '<i class="fas fa-edit"></i> Редактировать проект';
  
  setDateRestriction(document.getElementById("projectStartDate"));
  setDateRestriction(document.getElementById("projectEndDate"));
  
  openModal("projectModal");
}

function deleteProject(id) {
  if (confirm("Удалить проект?")) {
    API.delete(`/projects/${id}`).then(res => {
      if (res.success) { Toast.show("Удалён", "success"); loadProjects(); }
      else Toast.show(res.error || "Ошибка", "error");
    });
  }
}

function filterProjects() {
  const status = document.querySelector(".filter-item.active")?.dataset.filter || "all";
  const search = document.getElementById("projectSearch")?.value.toLowerCase() || "";
  let filtered = projectsData;
  if (status !== "all") filtered = filtered.filter(p => p.status === status);
  if (search) filtered = filtered.filter(p => p.project_name.toLowerCase().includes(search) || (p.company_name || "").toLowerCase().includes(search));
  renderProjects(filtered);
}

window.loadProjects = loadProjects;
window.openProjectModal = openProjectModal;
window.saveProject = saveProject;
window.editProject = editProject;
window.deleteProject = deleteProject;
window.filterProjects = filterProjects;