const API_BASE_URL = "/api";
let currentDeleteAction = null;

document.addEventListener("DOMContentLoaded", async function () {
  try {
    const response = await fetch("/api/check-auth");
    const data = await response.json();

    if (!data.authenticated) {
      window.location.href = "/login.html";
      return;
    }

    console.log("✅ Система учета РЖД-ТехСервис запущена");
    initTheme();
    updateServerTime();
    setInterval(updateServerTime, 1000);
    loadUserInfo();
    initNavigation();

    const currentPage = window.location.pathname;
    if (currentPage.includes("dashboard.html")) {
      loadDashboardData();
    } else if (currentPage.includes("projects.html")) {
      loadProjects();
      loadProjectDropdowns();
    } else if (currentPage.includes("customers.html")) {
      loadCustomers();
    } else if (currentPage.includes("tasks.html")) {
      loadTasks();
      loadTaskDropdowns();
    } else if (currentPage.includes("expenses.html")) {
      loadExpenses();
      loadExpenseDropdowns();
    } else if (currentPage.includes("websites.html")) {
      loadWebsites();
      loadExpiringSSL();
    }

    const confirmBtn = document.getElementById("confirmDeleteBtn");
    if (confirmBtn) {
      confirmBtn.addEventListener("click", function () {
        if (currentDeleteAction) currentDeleteAction();
        closeModal("deleteModal");
      });
    }

    const today = new Date().toISOString().split("T")[0];
    document.querySelectorAll('input[type="date"]').forEach((input) => {
      if (!input.value) {
        input.value = today;
      }
    });
  } catch (error) {
    console.error("Ошибка авторизации:", error);
    window.location.href = "/login.html";
  }
});

async function loadUserInfo() {
  try {
    const response = await fetch("/api/current-user");
    const data = await response.json();

    if (data.success && data.user) {
      document.getElementById("userName").textContent =
        data.user.name || data.user.email;
      document.getElementById("userRole").textContent = "Сотрудник";
    }
  } catch (error) {
    console.error("Ошибка загрузки информации о пользователе:", error);
  }
}

async function logout() {
  if (confirm("Вы уверены, что хотите выйти?")) {
    try {
      await fetch("/api/logout", { method: "POST" });
      window.location.href = "/";
    } catch (error) {
      console.error("Ошибка выхода:", error);
      window.location.href = "/";
    }
  }
}

function initTheme() {
  const savedTheme = localStorage.getItem("theme") || "light";
  document.documentElement.setAttribute("data-theme", savedTheme);

  const themeIcon = document.querySelector(
    '.btn-icon[onclick="toggleTheme()"] i',
  );
  if (themeIcon) {
    themeIcon.className = savedTheme === "dark" ? "fas fa-sun" : "fas fa-moon";
  }
}

function toggleTheme() {
  const currentTheme = document.documentElement.getAttribute("data-theme");
  const newTheme = currentTheme === "dark" ? "light" : "dark";

  document.documentElement.setAttribute("data-theme", newTheme);
  localStorage.setItem("theme", newTheme);

  const themeIcon = document.querySelector(
    '.btn-icon[onclick="toggleTheme()"] i',
  );
  if (themeIcon) {
    themeIcon.className = newTheme === "dark" ? "fas fa-sun" : "fas fa-moon";
  }

  showNotification(
    `Переключена ${newTheme === "dark" ? "тёмная" : "светлая"} тема`,
    "info",
  );
}

function updateServerTime() {
  const now = new Date();
  const timeString = now.toLocaleTimeString("ru-RU");
  const timeElement = document.querySelector("#serverTime span");
  if (timeElement) {
    timeElement.textContent = timeString;
  }
}

function initNavigation() {
  const navItems = document.querySelectorAll(".nav-item");

  navItems.forEach((item) => {
    item.addEventListener("click", function () {
      const section = this.getAttribute("data-section");

      if (section === "dashboard") {
        window.location.href = "/dashboard.html";
      } else if (section === "projects") {
        window.location.href = "/projects.html";
      } else if (section === "customers") {
        window.location.href = "/customers.html";
      } else if (section === "tasks") {
        window.location.href = "/tasks.html";
      } else if (section === "expenses") {
        window.location.href = "/expenses.html";
      } else if (section === "websites") {
        window.location.href = "/websites.html";
      }
    });
  });
}

async function loadDashboardData() {
  try {
    const response = await fetch(`${API_BASE_URL}/dashboard/stats`);
    const result = await response.json();

    if (result.success) {
      const data = result.data;
      document.getElementById("statActiveProjects").textContent =
        data.activeProjects || 0;
      document.getElementById("statTotalCustomers").textContent =
        data.totalCustomers || 0;
      document.getElementById("statPendingTasks").textContent =
        data.pendingTasks || 0;
      document.getElementById("statExpiringSSL").textContent =
        data.expiringSSL || 0;
      document.getElementById("statTotalProjects").textContent =
        data.totalProjects || 0;
      document.getElementById("statTotalEmployees").textContent =
        data.totalEmployees || 0;
      document.getElementById("statTotalExpenses").textContent = formatCurrency(
        data.totalExpenses || 0,
      );
      document.getElementById("statActiveWebsites").textContent =
        data.activeWebsites || 0;
    }

    await loadActiveProjects();
    await loadExpiringSSL();
    await loadTaskStatistics();
  } catch (error) {
    console.error("Ошибка загрузки дашборда:", error);
  }
}

async function loadActiveProjects() {
  try {
    const response = await fetch(`${API_BASE_URL}/active-projects`);
    const result = await response.json();
    const tableBody = document.querySelector("#activeProjectsTable tbody");

    if (!result.success || !result.data || result.data.length === 0) {
      tableBody.innerHTML =
        '<tr><td colspan="6" class="empty-state">Нет активных проектов</td></tr>';
      return;
    }

    let html = "";
    result.data.forEach((project) => {
      const daysClass = project.days_remaining < 7 ? "text-danger" : "";
      html += `
        <tr>
          <td>${project.project_name}</td>
          <td>${project.company_name}</td>
          <td>${project.manager || "Не назначен"}</td>
          <td>${formatDate(project.start_date)}</td>
          <td>${formatDate(project.end_date)}</td>
          <td class="${daysClass}"><strong>${project.days_remaining}</strong> дн.</td>
        </tr>
      `;
    });

    tableBody.innerHTML = html;
  } catch (error) {
    console.error("Ошибка загрузки активных проектов:", error);
  }
}

async function loadExpiringSSL() {
  try {
    const response = await fetch(`${API_BASE_URL}/websites/expiring-ssl`);
    const result = await response.json();

    const dashboardTable = document.querySelector("#expiringSSLTable tbody");
    const fullTable = document.querySelector("#expiringSSLFullTable tbody");

    if (!result.success || !result.data || result.data.length === 0) {
      if (dashboardTable)
        dashboardTable.innerHTML =
          '<tr><td colspan="6" class="empty-state">Нет истекающих сертификатов</td></tr>';
      if (fullTable)
        fullTable.innerHTML =
          '<tr><td colspan="6" class="empty-state">Нет истекающих сертификатов</td></tr>';
      return;
    }

    let html = "";
    result.data.forEach((cert) => {
      let priorityClass = "normal";
      let priorityText = "Нормальный";

      if (cert.priority_level === "critical") {
        priorityClass = "critical";
        priorityText = "Критический";
      } else if (cert.priority_level === "warning") {
        priorityClass = "warning";
        priorityText = "Внимание";
      }

      html += `
        <tr>
          <td><strong>${cert.domain_name}</strong></td>
          <td>${cert.project_name}</td>
          <td>${cert.company_name}</td>
          <td>${formatDate(cert.ssl_expiry_date)}</td>
          <td><strong>${cert.days_until_expiry}</strong> дн.</td>
          <td><span class="status-badge ${priorityClass}">${priorityText}</span></td>
        </tr>
      `;
    });

    if (dashboardTable) dashboardTable.innerHTML = html;
    if (fullTable) fullTable.innerHTML = html;
  } catch (error) {
    console.error("Ошибка загрузки SSL:", error);
  }
}

async function loadTaskStatistics() {
  try {
    const response = await fetch(`${API_BASE_URL}/task-statistics`);
    const result = await response.json();
    const tableBody = document.querySelector("#taskStatsTable tbody");

    if (!result.success || !result.data || result.data.length === 0) {
      tableBody.innerHTML =
        '<tr><td colspan="5" class="empty-state">Нет данных о задачах</td></tr>';
      return;
    }

    let html = "";
    result.data.forEach((stat) => {
      html += `
        <tr>
          <td><strong>${stat.employee_name || "Не назначен"}</strong></td>
          <td>${stat.total_tasks || 0}</td>
          <td>${stat.completed_tasks || 0}</td>
          <td>${stat.in_progress_tasks || 0}</td>
          <td>${stat.avg_completion_hours ? stat.avg_completion_hours.toFixed(1) : "-"}</td>
        </tr>
      `;
    });

    tableBody.innerHTML = html;
  } catch (error) {
    console.error("Ошибка загрузки статистики задач:", error);
  }
}

async function loadProjects() {
  try {
    const tableBody = document.querySelector("#projectsTable tbody");
    if (!tableBody) return;

    tableBody.innerHTML =
      '<tr><td colspan="8" class="loading-state"><i class="fas fa-spinner fa-spin"></i> Загрузка проектов...</td></tr>';

    const statusFilter =
      document.getElementById("projectStatusFilter")?.value || "";
    const searchFilter = document.getElementById("projectSearch")?.value || "";

    let url = `${API_BASE_URL}/projects`;
    if (statusFilter) url += `?status=${statusFilter}`;

    const response = await fetch(url);
    const result = await response.json();

    if (!result.success) throw new Error(result.error);

    let projects = result.data;
    if (searchFilter) {
      const searchLower = searchFilter.toLowerCase();
      projects = projects.filter(
        (p) =>
          p.project_name.toLowerCase().includes(searchLower) ||
          (p.company_name &&
            p.company_name.toLowerCase().includes(searchLower)),
      );
    }

    tableBody.innerHTML = "";

    if (projects.length === 0) {
      tableBody.innerHTML =
        '<tr><td colspan="8" class="empty-state"><i class="fas fa-inbox"></i><p>Проекты не найдены</p></td></tr>';
      return;
    }

    projects.forEach((project) => {
      const statusText = getProjectStatusText(project.status);
      const statusClass = getProjectStatusClass(project.status);
      const budget = project.budget ? formatCurrency(project.budget) : "-";

      const row = document.createElement("tr");
      row.innerHTML = `
        <td><strong>${project.project_name}</strong></td>
        <td>${project.company_name || "-"}</td>
        <td>${project.manager_name || "-"}</td>
        <td>${formatDate(project.start_date)}</td>
        <td>${formatDate(project.end_date) || "Бессрочный"}</td>
        <td><strong>${budget}</strong></td>
        <td><span class="status-badge ${statusClass}">${statusText}</span></td>
        <td>
          <div class="action-buttons">
            <button class="btn-action view" onclick="viewProject(${project.project_id})" title="Просмотреть">
              <i class="fas fa-eye"></i>
            </button>
            <button class="btn-action edit" onclick="editProject(${project.project_id})" title="Редактировать">
              <i class="fas fa-edit"></i>
            </button>
            <button class="btn-action delete" onclick="deleteProject(${project.project_id})" title="Удалить">
              <i class="fas fa-trash"></i>
            </button>
          </div>
        </td>
      `;
      tableBody.appendChild(row);
    });
  } catch (error) {
    console.error("Ошибка загрузки проектов:", error);
    showNotification("Ошибка загрузки проектов", "error");
  }
}

function getProjectStatusText(status) {
  const statuses = {
    planned: "Планируется",
    in_progress: "В работе",
    completed: "Завершен",
    on_hold: "Приостановлен",
    cancelled: "Отменен",
  };
  return statuses[status] || status;
}

function getProjectStatusClass(status) {
  const classes = {
    planned: "planned",
    in_progress: "in_progress",
    completed: "completed",
    on_hold: "on_hold",
    cancelled: "cancelled",
  };
  return classes[status] || "";
}

async function loadProjectDropdowns() {
  try {
    const customerSelect = document.getElementById("projectCustomer");
    const managerSelect = document.getElementById("projectManager");

    if (customerSelect) {
      const customersResponse = await fetch(`${API_BASE_URL}/customers`);
      const customersResult = await customersResponse.json();

      if (customersResult.success) {
        customerSelect.innerHTML = '<option value="">Выберите клиента</option>';
        customersResult.data.forEach((customer) => {
          const option = document.createElement("option");
          option.value = customer.customer_id;
          option.textContent = customer.company_name;
          customerSelect.appendChild(option);
        });
      }
    }

    if (managerSelect) {
      const employeesResponse = await fetch(`${API_BASE_URL}/employees`);
      const employeesResult = await employeesResponse.json();

      if (employeesResult.success) {
        managerSelect.innerHTML =
          '<option value="">Выберите менеджера</option>';
        employeesResult.data.forEach((emp) => {
          if (emp.is_active) {
            const option = document.createElement("option");
            option.value = emp.employee_id;
            option.textContent = `${emp.first_name} ${emp.last_name}`;
            managerSelect.appendChild(option);
          }
        });
      }
    }
  } catch (error) {
    console.error("Ошибка загрузки списков:", error);
  }
}

function showProjectModal() {
  document.getElementById("projectForm").reset();
  document.getElementById("projectId").value = "";
  document.getElementById("projectModalTitle").innerHTML =
    '<i class="fas fa-plus-circle"></i> Добавить проект';
  showModal("projectModal");
}

async function saveProject(event) {
  event.preventDefault();

  const projectId = document.getElementById("projectId").value;
  const projectData = {
    project_name: document.getElementById("projectName").value,
    customer_id: document.getElementById("projectCustomer").value || null,
    project_manager_id: document.getElementById("projectManager").value || null,
    start_date: document.getElementById("projectStartDate").value || null,
    end_date: document.getElementById("projectEndDate").value || null,
    status: document.getElementById("projectStatus").value,
    budget: document.getElementById("projectBudget").value
      ? parseFloat(document.getElementById("projectBudget").value)
      : null,
    description: document.getElementById("projectDescription").value || null,
  };

  try {
    const url = projectId
      ? `${API_BASE_URL}/projects/${projectId}`
      : `${API_BASE_URL}/projects`;
    const method = projectId ? "PUT" : "POST";

    const response = await fetch(url, {
      method: method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(projectData),
    });

    const result = await response.json();

    if (result.success) {
      closeModal("projectModal");
      loadProjects();
      showNotification(
        projectId ? "Проект обновлен" : "Проект создан",
        "success",
      );
    } else {
      throw new Error(result.error || "Ошибка сохранения");
    }
  } catch (error) {
    console.error("Ошибка сохранения проекта:", error);
    showNotification("Ошибка сохранения проекта", "error");
  }
}

async function editProject(id) {
  try {
    const response = await fetch(`${API_BASE_URL}/projects/${id}`);
    const result = await response.json();

    if (!result.success) throw new Error(result.message);

    const project = result.data;

    await loadProjectDropdowns();

    setTimeout(() => {
      document.getElementById("projectId").value = project.project_id;
      document.getElementById("projectName").value = project.project_name;
      document.getElementById("projectCustomer").value =
        project.customer_id || "";
      document.getElementById("projectManager").value =
        project.project_manager_id || "";
      document.getElementById("projectStartDate").value =
        project.start_date || "";
      document.getElementById("projectEndDate").value = project.end_date || "";
      document.getElementById("projectStatus").value =
        project.status || "planned";
      document.getElementById("projectBudget").value = project.budget || "";
      document.getElementById("projectDescription").value =
        project.description || "";

      document.getElementById("projectModalTitle").innerHTML =
        '<i class="fas fa-edit"></i> Редактировать проект';
      showModal("projectModal");
    }, 100);
  } catch (error) {
    console.error("Ошибка загрузки проекта:", error);
    showNotification("Ошибка загрузки проекта", "error");
  }
}

async function viewProject(id) {
  try {
    const response = await fetch(`${API_BASE_URL}/projects/${id}`);
    const result = await response.json();

    if (!result.success) throw new Error(result.message);

    const project = result.data;

    const statusText = getProjectStatusText(project.status);
    const statusClass = getProjectStatusClass(project.status);

    const html = `
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px;">
        <div>
          <p><strong>Название проекта:</strong> ${project.project_name}</p>
          <p><strong>Клиент:</strong> ${project.company_name || "Не указан"}</p>
          <p><strong>Менеджер:</strong> ${project.manager_name || "Не назначен"}</p>
          <p><strong>Статус:</strong> <span class="status-badge ${statusClass}">${statusText}</span></p>
        </div>
        <div>
          <p><strong>Дата начала:</strong> ${formatDate(project.start_date) || "Не указана"}</p>
          <p><strong>Дата окончания:</strong> ${formatDate(project.end_date) || "Бессрочный"}</p>
          <p><strong>Бюджет:</strong> ${formatCurrency(project.budget || 0)}</p>
        </div>
      </div>
      <div>
        <p><strong>Описание:</strong></p>
        <p style="background: var(--bg-secondary); padding: 10px; border-radius: var(--border-radius);">${project.description || "Нет описания"}</p>
      </div>
    `;

    document.getElementById("projectDetails").innerHTML = html;
    document.getElementById("editFromViewBtn").onclick = () => {
      closeModal("viewProjectModal");
      editProject(id);
    };
    showModal("viewProjectModal");
  } catch (error) {
    console.error("Ошибка загрузки проекта:", error);
    showNotification("Ошибка загрузки проекта", "error");
  }
}

function deleteProject(id) {
  askDelete(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/projects/${id}`, {
        method: "DELETE",
      });
      const result = await response.json();
      if (result.success) {
        showNotification("Проект удален", "success");
        loadProjects();
      } else {
        throw new Error(result.error || "Ошибка удаления");
      }
    } catch (error) {
      console.error("Ошибка удаления проекта:", error);
      showNotification("Ошибка удаления проекта", "error");
    }
  }, "Удалить этот проект? Все связанные задачи, расходы и сайты также будут удалены.");
}

function searchProjects() {
  clearTimeout(window.projectSearchTimeout);
  window.projectSearchTimeout = setTimeout(loadProjects, 500);
}

async function loadCustomers() {
  try {
    const tableBody = document.querySelector("#customersTable tbody");
    if (!tableBody) return;

    tableBody.innerHTML =
      '<tr><td colspan="6" class="loading-state"><i class="fas fa-spinner fa-spin"></i> Загрузка клиентов...</td></tr>';

    const search = document.getElementById("customerSearch")?.value || "";
    let url = `${API_BASE_URL}/customers`;
    if (search) url += `?search=${encodeURIComponent(search)}`;

    const response = await fetch(url);
    const result = await response.json();

    if (!result.success) throw new Error(result.error);

    tableBody.innerHTML = "";

    if (result.data.length === 0) {
      tableBody.innerHTML =
        '<tr><td colspan="6" class="empty-state"><i class="fas fa-users"></i><p>Клиенты не найдены</p></td></tr>';
      return;
    }

    result.data.forEach((customer) => {
      const row = document.createElement("tr");
      row.innerHTML = `
        <td><strong>${customer.company_name || "Без названия"}</strong></td>
        <td>${customer.contact_person || "-"}</td>
        <td>${customer.email || "-"}</td>
        <td>${customer.phone || "-"}</td>
        <td>${customer.inn || "-"}</td>
        <td>
          <div class="action-buttons">
            <button class="btn-action view" onclick="viewCustomer(${customer.customer_id})" title="Просмотреть">
              <i class="fas fa-eye"></i>
            </button>
            <button class="btn-action edit" onclick="editCustomer(${customer.customer_id})" title="Редактировать">
              <i class="fas fa-edit"></i>
            </button>
            <button class="btn-action delete" onclick="deleteCustomer(${customer.customer_id})" title="Удалить">
              <i class="fas fa-trash"></i>
            </button>
          </div>
        </td>
      `;
      tableBody.appendChild(row);
    });
  } catch (error) {
    console.error("Ошибка загрузки клиентов:", error);
    showNotification("Ошибка загрузки клиентов", "error");
  }
}

function showCustomerModal() {
  document.getElementById("customerForm").reset();
  document.getElementById("customerId").value = "";
  document.getElementById("customerModalTitle").innerHTML =
    '<i class="fas fa-user-plus"></i> Добавить клиента';
  showModal("customerModal");
}

async function saveCustomer(event) {
  event.preventDefault();

  const customerId = document.getElementById("customerId").value;
  const customerData = {
    company_name: document.getElementById("customerCompany").value,
    contact_person: document.getElementById("customerContact").value || null,
    email: document.getElementById("customerEmail").value || null,
    phone: document.getElementById("customerPhone").value || null,
    address: document.getElementById("customerAddress").value || null,
    inn: document.getElementById("customerINN").value || null,
    kpp: document.getElementById("customerKPP").value || null,
    ogrn: document.getElementById("customerOGRN").value || null,
  };

  try {
    const url = customerId
      ? `${API_BASE_URL}/customers/${customerId}`
      : `${API_BASE_URL}/customers`;
    const method = customerId ? "PUT" : "POST";

    const response = await fetch(url, {
      method: method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(customerData),
    });

    const result = await response.json();

    if (result.success) {
      closeModal("customerModal");
      loadCustomers();
      showNotification(
        customerId ? "Клиент обновлен" : "Клиент добавлен",
        "success",
      );
    } else {
      throw new Error(result.error || "Ошибка сохранения");
    }
  } catch (error) {
    console.error("Ошибка сохранения клиента:", error);
    showNotification("Ошибка сохранения клиента", "error");
  }
}

async function editCustomer(id) {
  try {
    const response = await fetch(`${API_BASE_URL}/customers/${id}`);
    const result = await response.json();

    if (!result.success) throw new Error(result.message);

    const customer = result.data;

    document.getElementById("customerId").value = customer.customer_id;
    document.getElementById("customerCompany").value =
      customer.company_name || "";
    document.getElementById("customerContact").value =
      customer.contact_person || "";
    document.getElementById("customerEmail").value = customer.email || "";
    document.getElementById("customerPhone").value = customer.phone || "";
    document.getElementById("customerAddress").value = customer.address || "";
    document.getElementById("customerINN").value = customer.inn || "";
    document.getElementById("customerKPP").value = customer.kpp || "";
    document.getElementById("customerOGRN").value = customer.ogrn || "";

    document.getElementById("customerModalTitle").innerHTML =
      '<i class="fas fa-edit"></i> Редактировать клиента';
    showModal("customerModal");
  } catch (error) {
    console.error("Ошибка загрузки клиента:", error);
    showNotification("Ошибка загрузки клиента", "error");
  }
}

async function viewCustomer(id) {
  try {
    const response = await fetch(`${API_BASE_URL}/customers/${id}`);
    const result = await response.json();

    if (!result.success) throw new Error(result.message);

    const customer = result.data;

    const html = `
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px;">
        <div>
          <p><strong>Компания:</strong> ${customer.company_name}</p>
          <p><strong>Контактное лицо:</strong> ${customer.contact_person || "-"}</p>
          <p><strong>Email:</strong> ${customer.email || "-"}</p>
          <p><strong>Телефон:</strong> ${customer.phone || "-"}</p>
        </div>
        <div>
          <p><strong>ИНН:</strong> ${customer.inn || "-"}</p>
          <p><strong>КПП:</strong> ${customer.kpp || "-"}</p>
          <p><strong>ОГРН:</strong> ${customer.ogrn || "-"}</p>
        </div>
      </div>
      <div>
        <p><strong>Адрес:</strong> ${customer.address || "Не указан"}</p>
      </div>
    `;

    document.getElementById("customerDetails").innerHTML = html;
    document.getElementById("editCustomerFromViewBtn").onclick = () => {
      closeModal("viewCustomerModal");
      editCustomer(id);
    };
    showModal("viewCustomerModal");
  } catch (error) {
    console.error("Ошибка загрузки клиента:", error);
    showNotification("Ошибка загрузки клиента", "error");
  }
}

function deleteCustomer(id) {
  askDelete(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/customers/${id}`, {
        method: "DELETE",
      });
      const result = await response.json();
      if (result.success) {
        showNotification("Клиент удален", "success");
        loadCustomers();
      } else {
        throw new Error(result.error || "Ошибка удаления");
      }
    } catch (error) {
      console.error("Ошибка удаления клиента:", error);
      showNotification("Ошибка удаления клиента", "error");
    }
  }, "Удалить этого клиента?");
}

function searchCustomers() {
  clearTimeout(window.customerSearchTimeout);
  window.customerSearchTimeout = setTimeout(loadCustomers, 500);
}

async function loadTasks() {
  try {
    const tableBody = document.querySelector("#tasksTable tbody");
    if (!tableBody) return;

    tableBody.innerHTML =
      '<tr><td colspan="8" class="loading-state"><i class="fas fa-spinner fa-spin"></i> Загрузка задач...</td></tr>';

    const statusFilter =
      document.getElementById("taskStatusFilter")?.value || "";
    const projectFilter =
      document.getElementById("taskProjectFilter")?.value || "";

    let url = `${API_BASE_URL}/tasks`;
    const params = new URLSearchParams();
    if (statusFilter) params.append("status", statusFilter);
    if (projectFilter) params.append("project_id", projectFilter);

    if (params.toString()) url += `?${params.toString()}`;

    const response = await fetch(url);
    const result = await response.json();

    if (!result.success) throw new Error(result.error);

    tableBody.innerHTML = "";

    if (result.data.length === 0) {
      tableBody.innerHTML =
        '<tr><td colspan="8" class="empty-state"><i class="fas fa-tasks"></i><p>Задачи не найдены</p></td></tr>';
      return;
    }

    result.data.forEach((task) => {
      const priorityClass = getPriorityClass(task.priority);
      const priorityText = getPriorityText(task.priority);
      const statusClass = getTaskStatusClass(task.status);
      const statusText = getTaskStatusText(task.status);
      const dueDate = task.due_date ? formatDate(task.due_date) : "-";
      const isOverdue =
        task.due_date &&
        task.status !== "completed" &&
        new Date(task.due_date) < new Date();

      const row = document.createElement("tr");
      row.innerHTML = `
        <td><strong>${task.task_name}</strong></td>
        <td>${task.project_name || "-"}</td>
        <td>${task.assigned_name || "Не назначен"}</td>
        <td><span class="status-badge ${priorityClass}">${priorityText}</span></td>
        <td>${formatDateTime(task.created_date)}</td>
        <td class="${isOverdue ? "text-danger" : ""}">${dueDate}</td>
        <td><span class="status-badge ${statusClass}">${statusText}</span></td>
        <td>
          <div class="action-buttons">
            <button class="btn-action edit" onclick="openTaskStatusModal(${task.task_id}, '${task.status}', ${task.actual_hours || 0})" title="Изменить статус">
              <i class="fas fa-edit"></i>
            </button>
          </div>
        </td>
      `;
      tableBody.appendChild(row);
    });
  } catch (error) {
    console.error("Ошибка загрузки задач:", error);
    showNotification("Ошибка загрузки задач", "error");
  }
}

async function loadTaskDropdowns() {
  try {
    const projectSelect = document.getElementById("taskProject");
    const assigneeSelect = document.getElementById("taskAssignee");
    const projectFilter = document.getElementById("taskProjectFilter");

    const projectsResponse = await fetch(`${API_BASE_URL}/projects`);
    const projectsResult = await projectsResponse.json();

    if (projectsResult.success) {
      let projectOptions = '<option value="">Выберите проект</option>';
      let filterOptions = '<option value="">Все проекты</option>';

      projectsResult.data.forEach((project) => {
        projectOptions += `<option value="${project.project_id}">${project.project_name}</option>`;
        filterOptions += `<option value="${project.project_id}">${project.project_name}</option>`;
      });

      if (projectSelect) projectSelect.innerHTML = projectOptions;
      if (projectFilter) projectFilter.innerHTML = filterOptions;
    }

    await loadEmployeesForTask();
  } catch (error) {
    console.error("Ошибка загрузки списков:", error);
  }
}

async function loadEmployeesForTask() {
  try {
    const assigneeSelect = document.getElementById("taskAssignee");
    if (!assigneeSelect) return;

    const employeesResponse = await fetch(`${API_BASE_URL}/employees`);
    const employeesResult = await employeesResponse.json();

    if (employeesResult.success) {
      assigneeSelect.innerHTML =
        '<option value="">Выберите исполнителя</option>';
      employeesResult.data.forEach((emp) => {
        if (emp.is_active) {
          const option = document.createElement("option");
          option.value = emp.employee_id;
          option.textContent = `${emp.first_name} ${emp.last_name}`;
          assigneeSelect.appendChild(option);
        }
      });
    }
  } catch (error) {
    console.error("Ошибка загрузки сотрудников:", error);
  }
}

function getPriorityClass(priority) {
  const classes = {
    low: "planned",
    medium: "in_progress",
    high: "warning",
    critical: "critical",
  };
  return classes[priority] || "";
}

function getPriorityText(priority) {
  const texts = {
    low: "Низкий",
    medium: "Средний",
    high: "Высокий",
    critical: "Критический",
  };
  return texts[priority] || priority;
}

function getTaskStatusClass(status) {
  const classes = {
    new: "planned",
    in_progress: "in_progress",
    testing: "warning",
    completed: "completed",
  };
  return classes[status] || "";
}

function getTaskStatusText(status) {
  const texts = {
    new: "Новая",
    in_progress: "В работе",
    testing: "Тестирование",
    completed: "Завершена",
  };
  return texts[status] || status;
}

function showTaskModal() {
  document.getElementById("taskForm").reset();
  document.getElementById("taskId").value = "";
  document.getElementById("taskModalTitle").innerHTML =
    '<i class="fas fa-plus-circle"></i> Добавить задачу';
  showModal("taskModal");
}

async function saveTask(event) {
  event.preventDefault();

  const taskId = document.getElementById("taskId").value;
  const taskData = {
    project_id: document.getElementById("taskProject").value || null,
    assigned_to: document.getElementById("taskAssignee").value || null,
    task_name: document.getElementById("taskName").value,
    description: document.getElementById("taskDescription").value || null,
    priority: document.getElementById("taskPriority").value,
    status: document.getElementById("taskStatus").value,
    due_date: document.getElementById("taskDueDate").value || null,
    estimated_hours: document.getElementById("taskEstimatedHours").value
      ? parseFloat(document.getElementById("taskEstimatedHours").value)
      : null,
  };

  try {
    const url = taskId
      ? `${API_BASE_URL}/tasks/${taskId}`
      : `${API_BASE_URL}/tasks`;
    const method = taskId ? "PUT" : "POST";

    const response = await fetch(url, {
      method: method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(taskData),
    });

    const result = await response.json();

    if (result.success) {
      closeModal("taskModal");
      loadTasks();
      showNotification(
        taskId ? "Задача обновлена" : "Задача создана",
        "success",
      );
    } else {
      throw new Error(result.error || "Ошибка сохранения");
    }
  } catch (error) {
    console.error("Ошибка сохранения задачи:", error);
    showNotification("Ошибка сохранения задачи", "error");
  }
}

function openTaskStatusModal(id, currentStatus, actualHours) {
  document.getElementById("currentTaskId").value = id;
  document.getElementById("taskStatusSelect").value = currentStatus;
  document.getElementById("taskActualHours").value = actualHours || "";

  const actualHoursGroup = document.getElementById("actualHoursGroup");
  actualHoursGroup.style.display =
    currentStatus === "completed" ? "block" : "none";

  showModal("taskStatusModal");
}

document
  .getElementById("taskStatusSelect")
  ?.addEventListener("change", function () {
    const actualHoursGroup = document.getElementById("actualHoursGroup");
    actualHoursGroup.style.display =
      this.value === "completed" ? "block" : "none";
  });

async function updateTaskStatus() {
  const id = document.getElementById("currentTaskId").value;
  const status = document.getElementById("taskStatusSelect").value;
  const actualHours = document.getElementById("taskActualHours").value;

  try {
    const response = await fetch(`${API_BASE_URL}/tasks/${id}/status`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status,
        actual_hours: actualHours ? parseFloat(actualHours) : null,
      }),
    });

    const result = await response.json();

    if (result.success) {
      showNotification("Статус задачи обновлен", "success");
      closeModal("taskStatusModal");
      loadTasks();
    } else {
      throw new Error(result.error || "Ошибка обновления");
    }
  } catch (error) {
    console.error("Ошибка обновления статуса:", error);
    showNotification("Ошибка обновления статуса", "error");
  }
}

async function loadExpenses() {
  try {
    console.log("Загрузка расходов...");
    const projectFilter =
      document.getElementById("expenseProjectFilter")?.value || "";
    const statusFilter =
      document.getElementById("expenseStatusFilter")?.value || "";

    let url = "/api/expenses";
    const params = [];
    if (projectFilter && projectFilter !== "")
      params.push(`project_id=${projectFilter}`);
    if (statusFilter && statusFilter !== "")
      params.push(`payment_status=${statusFilter}`);
    if (params.length) url += "?" + params.join("&");

    console.log("URL запроса:", url);

    const response = await fetch(url, {
      credentials: "include",
    });

    if (!response.ok) {
      if (response.status === 404) {
        console.log("Расходы не найдены (404)");
        const tbody = document.querySelector("#expensesTable tbody");
        if (tbody) {
          tbody.innerHTML = `
            <tr>
              <td colspan="7" style="text-align: center; padding: 3rem; color: var(--text-muted);">
                <i class="fas fa-file-invoice-dollar" style="font-size: 2rem; margin-bottom: 1rem; display: block;"></i>
                Нет расходов
              </td>
            </tr>
          `;
        }
        updateTotals([]);
        return;
      }
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    console.log("Расходы загружены:", result);

    const expenses = result.data || [];
    renderExpenses(expenses);
    updateTotals(expenses);
  } catch (error) {
    console.error("Ошибка загрузки расходов:", error);
    Toast.show("Ошибка загрузки расходов", "error");
  }
}

function getExpenseTypeText(type) {
  const types = {
    hosting: "Хостинг",
    domain: "Домен",
    ssl: "SSL сертификат",
    development: "Разработка",
    design: "Дизайн",
    other: "Другое",
  };
  return types[type] || type;
}

function getExpenseStatusClass(status) {
  const classes = {
    pending: "pending",
    paid: "paid",
    overdue: "cancelled",
  };
  return classes[status] || "";
}

function getExpenseStatusText(status) {
  const texts = {
    pending: "Ожидает оплаты",
    paid: "Оплачено",
    overdue: "Просрочено",
  };
  return texts[status] || status;
}

async function loadExpenseDropdowns() {
  try {
    const projectSelect = document.getElementById("expenseProject");
    const projectFilter = document.getElementById("expenseProjectFilter");
    const paidBySelect = document.getElementById("expensePaidBy");

    const projectsResponse = await fetch(`${API_BASE_URL}/projects`);
    const projectsResult = await projectsResponse.json();

    if (projectsResult.success) {
      let projectOptions = '<option value="">Выберите проект</option>';
      let filterOptions = '<option value="">Все проекты</option>';

      projectsResult.data.forEach((project) => {
        if (project.status === "in_progress" || project.status === "planned") {
          projectOptions += `<option value="${project.project_id}">${project.project_name}</option>`;
        }
        filterOptions += `<option value="${project.project_id}">${project.project_name}</option>`;
      });

      if (projectSelect) projectSelect.innerHTML = projectOptions;
      if (projectFilter) projectFilter.innerHTML = filterOptions;
    }

    const employeesResponse = await fetch(`${API_BASE_URL}/employees`);
    const employeesResult = await employeesResponse.json();

    if (employeesResult.success && paidBySelect) {
      paidBySelect.innerHTML = '<option value="">Выберите сотрудника</option>';
      employeesResult.data.forEach((emp) => {
        if (emp.is_active) {
          const option = document.createElement("option");
          option.value = emp.employee_id;
          option.textContent = `${emp.first_name} ${emp.last_name}`;
          paidBySelect.appendChild(option);
        }
      });
    }
  } catch (error) {
    console.error("Ошибка загрузки списков:", error);
  }
}

function showExpenseModal() {
  document.getElementById("expenseForm").reset();
  document.getElementById("expenseId").value = "";
  document.getElementById("expenseModalTitle").innerHTML =
    '<i class="fas fa-plus-circle"></i> Добавить расход';

  const today = new Date().toISOString().split("T")[0];
  document.getElementById("expenseDate").value = today;

  showModal("expenseModal");
}

async function saveExpense(event) {
  event.preventDefault();

  const expenseId = document.getElementById("expenseId").value;
  const expenseData = {
    project_id: document.getElementById("expenseProject").value,
    expense_type: document.getElementById("expenseType").value,
    amount: parseFloat(document.getElementById("expenseAmount").value),
    expense_date: document.getElementById("expenseDate").value || null,
    description: document.getElementById("expenseDescription").value || null,
    paid_by: document.getElementById("expensePaidBy").value || null,
    payment_status: document.getElementById("expensePaymentStatus").value,
    invoice_number:
      document.getElementById("expenseInvoiceNumber").value || null,
  };

  try {
    const response = await fetch(`${API_BASE_URL}/expenses`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(expenseData),
    });

    const result = await response.json();

    if (result.success) {
      closeModal("expenseModal");
      loadExpenses();
      showNotification("Расход добавлен", "success");
    } else {
      throw new Error(result.error || "Ошибка сохранения");
    }
  } catch (error) {
    console.error("Ошибка сохранения расхода:", error);
    showNotification("Ошибка сохранения расхода", "error");
  }
}

function deleteExpense(id) {
  askDelete(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/expenses/${id}`, {
        method: "DELETE",
      });
      const result = await response.json();
      if (result.success) {
        showNotification("Расход удален", "success");
        loadExpenses();
      } else {
        throw new Error(result.error || "Ошибка удаления");
      }
    } catch (error) {
      console.error("Ошибка удаления расхода:", error);
      showNotification("Ошибка удаления расхода", "error");
    }
  }, "Удалить этот расход?");
}

async function loadWebsites() {
  try {
    const tableBody = document.querySelector("#websitesTable tbody");
    if (!tableBody) return;

    tableBody.innerHTML =
      '<tr><td colspan="8" class="loading-state"><i class="fas fa-spinner fa-spin"></i> Загрузка сайтов...</td></tr>';

    const response = await fetch(`${API_BASE_URL}/websites`);
    const result = await response.json();

    if (!result.success) throw new Error(result.error);

    tableBody.innerHTML = "";

    if (result.data.length === 0) {
      tableBody.innerHTML =
        '<tr><td colspan="8" class="empty-state"><i class="fas fa-globe"></i><p>Сайты не найдены</p></td></tr>';
      return;
    }

    result.data.forEach((site) => {
      const sslClass =
        site.ssl_expiry_date && new Date(site.ssl_expiry_date) < new Date()
          ? "text-danger"
          : "";
      const hostingClass =
        site.hosting_expiry_date &&
        new Date(site.hosting_expiry_date) < new Date()
          ? "text-danger"
          : "";

      const row = document.createElement("tr");
      row.innerHTML = `
        <td><strong>${site.domain_name}</strong></td>
        <td>${site.project_name || "-"}</td>
        <td>${site.hosting_provider || "-"}</td>
        <td class="${hostingClass}">${formatDate(site.hosting_expiry_date) || "-"}</td>
        <td class="${sslClass}">${formatDate(site.ssl_expiry_date) || "-"}</td>
        <td>${site.cms_type || "-"}</td>
        <td>${site.php_version || "-"}</td>
        <td><span class="status-badge ${site.is_active ? "active" : "inactive"}">${site.is_active ? "Активен" : "Неактивен"}</span></td>
      `;
      tableBody.appendChild(row);
    });
  } catch (error) {
    console.error("Ошибка загрузки сайтов:", error);
    showNotification("Ошибка загрузки сайтов", "error");
  }
}

function formatCurrency(amount) {
  if (amount === undefined || amount === null || isNaN(amount)) {
    return "0 ₽";
  }
  return new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "RUB",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

function formatDate(dateString) {
  if (!dateString) return "-";
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString("ru-RU");
  } catch (error) {
    return dateString;
  }
}

function formatDateTime(dateTimeString) {
  if (!dateTimeString) return "-";
  try {
    const date = new Date(dateTimeString);
    return date.toLocaleString("ru-RU", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch (error) {
    return dateTimeString;
  }
}

function showNotification(message, type = "info") {
  const container =
    document.getElementById("notificationContainer") ||
    createNotificationContainer();

  const notification = document.createElement("div");
  notification.className = `notification ${type}`;
  notification.innerHTML = `
    <i class="fas fa-${getNotificationIcon(type)}"></i>
    <div class="notification-content">${message}</div>
    <button class="btn-close" onclick="this.parentElement.remove()">&times;</button>
  `;

  container.appendChild(notification);

  setTimeout(() => {
    if (notification.parentElement) notification.remove();
  }, 5000);
}

function createNotificationContainer() {
  const container = document.createElement("div");
  container.id = "notificationContainer";
  container.className = "notification-container";
  document.body.appendChild(container);
  return container;
}

function getNotificationIcon(type) {
  const icons = {
    success: "check-circle",
    error: "exclamation-circle",
    warning: "exclamation-triangle",
    info: "info-circle",
  };
  return icons[type] || "info-circle";
}

function initModals() {
  const modals = document.querySelectorAll(".modal-overlay");
  modals.forEach((modal) => {
    modal.addEventListener("click", function (e) {
      if (e.target === this) closeModal(this.id);
    });
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      const openModal = document.querySelector(".modal-overlay.active");
      if (openModal) closeModal(openModal.id);
    }
  });
}

function showModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.add("active");
    document.body.style.overflow = "hidden";
  }
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.remove("active");
    document.body.style.overflow = "";
  }
}

function askDelete(action, message = "Вы уверены?") {
  currentDeleteAction = action;
  document.getElementById("deleteModalText").textContent = message;
  showModal("deleteModal");
}

initModals();
