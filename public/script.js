const Format = {
  currency(amount) {
    if (amount === undefined || amount === null || isNaN(amount)) {
      return "0 ₽";
    }
    return new Intl.NumberFormat("ru-RU", {
      style: "currency",
      currency: "RUB",
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(amount);
  },

  date(dateString) {
    if (!dateString) return "-";
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString("ru-RU");
    } catch (error) {
      return dateString;
    }
  },

  dateTime(dateTimeString) {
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
  },
};

const Toast = {
  show(message, type = "info") {
    const toast = document.getElementById("toast");
    if (!toast) return;

    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
      <i class="fas fa-${this.getIcon(type)}"></i>
      <span>${message}</span>
    `;
    toast.style.display = "flex";

    setTimeout(() => {
      toast.style.display = "none";
    }, 3000);
  },

  getIcon(type) {
    const icons = {
      success: "check-circle",
      error: "exclamation-circle",
      warning: "exclamation-triangle",
      info: "info-circle",
    };
    return icons[type] || "info-circle";
  },
};

const API = {
  base: "/api",

  async get(endpoint) {
    try {
      console.log(`API GET: ${endpoint}`);
      const res = await fetch(this.base + endpoint, {
        credentials: "include",
      });
      if (!res.ok) {
        if (res.status === 401) {
          window.location.href = "/login.html";
          return { success: false };
        }
        throw new Error(`HTTP error! status: ${res.status}`);
      }
      const data = await res.json();
      console.log(`API GET ${endpoint} response:`, data);
      return data;
    } catch (error) {
      console.error(`API GET ${endpoint} error:`, error);
      return { success: false, error: error.message };
    }
  },

  async post(endpoint, data) {
    try {
      console.log(`API POST: ${endpoint}`, data);
      const res = await fetch(this.base + endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      const result = await res.json();
      console.log(`API POST ${endpoint} response:`, result);
      return result;
    } catch (error) {
      console.error(`API POST ${endpoint} error:`, error);
      return { success: false, error: error.message };
    }
  },

  async put(endpoint, data) {
    try {
      console.log(`API PUT: ${endpoint}`, data);
      const res = await fetch(this.base + endpoint, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      const result = await res.json();
      console.log(`API PUT ${endpoint} response:`, result);
      return result;
    } catch (error) {
      console.error(`API PUT ${endpoint} error:`, error);
      return { success: false, error: error.message };
    }
  },

  async delete(endpoint) {
    try {
      console.log(`API DELETE: ${endpoint}`);
      const res = await fetch(this.base + endpoint, {
        method: "DELETE",
        credentials: "include",
      });
      const result = await res.json();
      console.log(`API DELETE ${endpoint} response:`, result);
      return result;
    } catch (error) {
      console.error(`API DELETE ${endpoint} error:`, error);
      return { success: false, error: error.message };
    }
  },
};

document.addEventListener("DOMContentLoaded", async function () {
  const currentPage = window.location.pathname;

  if (
    !currentPage.includes("index.html") &&
    !currentPage.includes("login.html") &&
    currentPage !== "/"
  ) {
    try {
      const response = await fetch("/api/check-auth", {
        credentials: "include",
      });
      const data = await response.json();

      if (!data.authenticated) {
        console.log("Не авторизован, перенаправление на логин");
        window.location.href = "/login.html";
        return;
      }
    } catch (error) {
      console.error("Ошибка проверки авторизации:", error);
      window.location.href = "/login.html";
    }
  }
});

function openModal(modalId) {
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

async function logout() {
  if (confirm("Выйти из системы?")) {
    await fetch("/api/logout", {
      method: "POST",
      credentials: "include",
    });
    window.location.href = "/";
  }
}

document.addEventListener("DOMContentLoaded", function () {
  document.querySelectorAll(".modal-overlay").forEach((modal) => {
    modal.addEventListener("click", function (e) {
      if (e.target === this) {
        closeModal(this.id);
      }
    });
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      document.querySelectorAll(".modal-overlay.active").forEach((modal) => {
        closeModal(modal.id);
      });
    }
  });
});

window.API = API;
window.Toast = Toast;
window.Format = Format;
window.openModal = openModal;
window.closeModal = closeModal;
window.logout = logout;
