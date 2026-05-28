let customersData = [];

async function loadCustomers() {
  const res = await API.get("/customers");
  if (!res.success) { Toast.show("Ошибка загрузки", "error"); return; }
  customersData = res.data;
  renderCustomers(customersData);
}

function renderCustomers(customers) {
  const tbody = document.querySelector("#customersTable tbody");
  if (!tbody) return;
  if (!customers.length) {
    tbody.innerHTML = '<tr><td colspan="4" class="empty-state"><i class="fas fa-users"></i>Нет клиентов</td></tr>';
    return;
  }
  tbody.innerHTML = customers.map(c => `
    <tr>
      <td><strong>${c.company_name}</strong></td>
      <td>${c.contact_person || "-"}</td>
      <td>${c.email || "-"}</td>
      <td><div class="actions"><button class="action-btn" onclick="editCustomer(${c.customer_id})"><i class="fas fa-edit"></i></button><button class="action-btn delete" onclick="deleteCustomer(${c.customer_id})"><i class="fas fa-trash"></i></button></div></td>
    </tr>
  `).join("");
}

function searchCustomers() {
  const s = document.getElementById("customerSearch")?.value.toLowerCase() || "";
  const filtered = customersData.filter(c => c.company_name.toLowerCase().includes(s) || (c.contact_person || "").toLowerCase().includes(s));
  renderCustomers(filtered);
}

function openCustomerModal() {
  document.getElementById("customerForm")?.reset();
  document.getElementById("customerId").value = "";
  openModal("customerModal");
}

async function saveCustomer(e) {
  e.preventDefault();
  const id = document.getElementById("customerId").value;
  const data = {
    company_name: document.getElementById("customerCompany").value,
    contact_person: document.getElementById("customerContact").value || null,
    email: document.getElementById("customerEmail").value || null,
    phone: document.getElementById("customerPhone").value || null,
    address: document.getElementById("customerAddress").value || null,
    inn: document.getElementById("customerINN").value || null,
    kpp: document.getElementById("customerKPP").value || null,
    ogrn: document.getElementById("customerOGRN").value || null
  };
  const res = id ? await API.put(`/customers/${id}`, data) : await API.post("/customers", data);
  if (res.success) {
    Toast.show(id ? "Обновлён" : "Создан", "success");
    closeModal("customerModal");
    loadCustomers();
  } else { Toast.show(res.error || "Ошибка", "error"); }
}

function editCustomer(id) {
  const c = customersData.find(c => c.customer_id === id);
  if (!c) return;
  document.getElementById("customerId").value = c.customer_id;
  document.getElementById("customerCompany").value = c.company_name;
  document.getElementById("customerContact").value = c.contact_person || "";
  document.getElementById("customerEmail").value = c.email || "";
  document.getElementById("customerPhone").value = c.phone || "";
  document.getElementById("customerAddress").value = c.address || "";
  document.getElementById("customerINN").value = c.inn || "";
  document.getElementById("customerKPP").value = c.kpp || "";
  document.getElementById("customerOGRN").value = c.ogrn || "";
  openModal("customerModal");
}

function deleteCustomer(id) {
  if (confirm("Удалить клиента?")) {
    API.delete(`/customers/${id}`).then(res => {
      if (res.success) { Toast.show("Удалён", "success"); loadCustomers(); }
      else Toast.show(res.error || "Ошибка", "error");
    });
  }
}

window.loadCustomers = loadCustomers;
window.searchCustomers = searchCustomers;
window.openCustomerModal = openCustomerModal;
window.saveCustomer = saveCustomer;
window.editCustomer = editCustomer;
window.deleteCustomer = deleteCustomer;