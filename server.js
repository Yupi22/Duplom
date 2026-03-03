require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mysql = require("mysql2/promise");
const path = require("path");
const bcrypt = require("bcrypt");
const cookieParser = require("cookie-parser");
const jwt = require("jsonwebtoken");

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || "rzd-techservice-secret-key-2026";

app.use(
  cors({
    origin: "http://localhost:3000",
    credentials: true,
  }),
);
app.use(express.json({ limit: "10mb" }));
app.use(express.static(path.join(__dirname, "public")));
app.use(cookieParser());

const pool = mysql.createPool({
  host: process.env.DB_HOST || "cfif31.ru",
  database: process.env.DB_NAME || "ISPr25-24_GryaznovNS_duplom",
  user: process.env.DB_USER || "ISPr25-24_GryaznovNS",
  password: process.env.DB_PASSWORD || "ISPr25-24_GryaznovNS",
  port: process.env.DB_PORT || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  ssl: {
    rejectUnauthorized: false,
  },
});

function authenticateToken(req, res, next) {
  const token = req.cookies?.token;

  if (!token) {
    return res.status(401).json({ success: false, message: "Не авторизован" });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res
        .status(403)
        .json({ success: false, message: "Недействительный токен" });
    }
    req.user = user;
    next();
  });
}

async function initializeDatabase() {
  const connection = await pool.getConnection();
  try {
    console.log("🔄 Проверка структуры базы данных...");

    const [employeesCount] = await connection.execute(
      "SELECT COUNT(*) as count FROM employees",
    );
    if (employeesCount[0].count === 0) {
      const employees = [
        [
          "Иван",
          "Иванов",
          "Петрович",
          "Генеральный директор",
          "Руководство",
          "ivanov@rzd-tech.ru",
          "+7 (495) 111-22-33",
          "2024-01-15",
          1,
        ],
        [
          "Петр",
          "Петров",
          "Сергеевич",
          "Руководитель проектов",
          "Управление проектами",
          "petrov@rzd-tech.ru",
          "+7 (495) 444-55-66",
          "2024-01-20",
          1,
        ],
        [
          "Анна",
          "Сидорова",
          "Алексеевна",
          "Ведущий разработчик",
          "Разработка",
          "sidorova@rzd-tech.ru",
          "+7 (495) 777-88-99",
          "2024-02-01",
          1,
        ],
      ];

      for (const emp of employees) {
        await connection.execute(
          "INSERT INTO employees (first_name, last_name, patronymic, position, department, email, phone, hire_date, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
          emp,
        );
      }
      console.log("✅ Добавлены сотрудники");
    }

    const [customersCount] = await connection.execute(
      "SELECT COUNT(*) as count FROM customers",
    );
    if (customersCount[0].count === 0) {
      const customers = [
        [
          "РЖД Логистика",
          "Иванов И.И.",
          "info@rzd-log.ru",
          "+7 (495) 123-45-67",
          "г. Москва, ул. Ленина, 1",
          "7701234567",
          "770101001",
          "1027700123456",
        ],
        [
          "ТрансСтрой",
          "Петров П.П.",
          "info@transstroy.ru",
          "+7 (495) 234-56-78",
          "г. Москва, ул. Строителей, 10",
          "7702345678",
          "770201002",
          "1027700234567",
        ],
      ];

      for (const cust of customers) {
        await connection.execute(
          "INSERT INTO customers (company_name, contact_person, email, phone, address, inn, kpp, ogrn) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
          cust,
        );
      }
      console.log("✅ Добавлены клиенты");
    }

    const [projectsCount] = await connection.execute(
      "SELECT COUNT(*) as count FROM projects",
    );
    if (projectsCount[0].count === 0) {
      const projects = [
        [
          "Разработка CRM системы",
          1,
          1,
          "2026-01-15",
          "2026-06-30",
          "in_progress",
          1500000.0,
          "Разработка внутренней CRM",
        ],
        [
          "Обновление сайта компании",
          2,
          2,
          "2026-02-01",
          "2026-04-30",
          "in_progress",
          500000.0,
          "Ребрендинг и обновление",
        ],
        [
          "Внедрение BI-системы",
          1,
          3,
          "2026-03-01",
          "2026-08-31",
          "planned",
          2000000.0,
          "Аналитическая платформа",
        ],
      ];

      for (const proj of projects) {
        await connection.execute(
          "INSERT INTO projects (project_name, customer_id, project_manager_id, start_date, end_date, status, budget, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
          proj,
        );
      }
      console.log("✅ Добавлены проекты");
    }

    const [websitesCount] = await connection.execute(
      "SELECT COUNT(*) as count FROM websites",
    );
    if (websitesCount[0].count === 0) {
      const websites = [
        [
          1,
          "crm.rzd-tech.ru",
          "Timeweb",
          "2026-12-31",
          "2026-05-15",
          "WordPress",
          "8.1",
          1,
          "2026-03-01 10:00:00",
        ],
        [
          2,
          "www.rzd-tech.ru",
          "Beget",
          "2026-12-31",
          "2026-04-01",
          "Custom",
          "8.2",
          1,
          "2026-03-01 10:00:00",
        ],
        [
          3,
          "bi.rzd-tech.ru",
          "Reg.ru",
          "2026-11-30",
          "2026-06-10",
          "Bitrix",
          "8.0",
          1,
          "2026-03-01 10:00:00",
        ],
      ];

      for (const site of websites) {
        await connection.execute(
          "INSERT INTO websites (project_id, domain_name, hosting_provider, hosting_expiry_date, ssl_expiry_date, cms_type, php_version, is_active, last_backup_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
          site,
        );
      }
      console.log("✅ Добавлены сайты");
    }

    const [tasksCount] = await connection.execute(
      "SELECT COUNT(*) as count FROM tasks",
    );
    if (tasksCount[0].count === 0) {
      const tasks = [
        [
          1,
          1,
          "Разработка архитектуры",
          "Спроектировать БД и API",
          "high",
          "completed",
          "2026-02-01 09:00:00",
          "2026-02-15",
          "2026-02-14 18:00:00",
          80.0,
          75.5,
        ],
        [
          1,
          1,
          "Разработка фронтенда",
          "Создать интерфейс администратора",
          "high",
          "in_progress",
          "2026-02-15 09:00:00",
          "2026-03-15",
          null,
          120.0,
          60.0,
        ],
        [
          2,
          2,
          "Дизайн макетов",
          "Разработать дизайн страниц",
          "medium",
          "completed",
          "2026-02-05 09:00:00",
          "2026-02-20",
          "2026-02-18 15:30:00",
          40.0,
          42.0,
        ],
        [
          3,
          3,
          "Настройка серверов",
          "Подготовка инфраструктуры",
          "high",
          "new",
          "2026-03-01 10:00:00",
          "2026-03-20",
          null,
          60.0,
          null,
        ],
      ];

      for (const task of tasks) {
        await connection.execute(
          "INSERT INTO tasks (project_id, assigned_to, task_name, description, priority, status, created_date, due_date, completed_date, estimated_hours, actual_hours) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
          task,
        );
      }
      console.log("✅ Добавлены задачи");
    }

    const [expensesCount] = await connection.execute(
      "SELECT COUNT(*) as count FROM expenses",
    );
    if (expensesCount[0].count === 0) {
      const expenses = [
        [
          1,
          "hosting",
          5000.0,
          "2026-02-01",
          "Хостинг на полгода",
          1,
          "paid",
          "INV-2026-001",
        ],
        [
          1,
          "domain",
          1500.0,
          "2026-02-01",
          "Продление домена",
          1,
          "paid",
          "INV-2026-002",
        ],
        [
          2,
          "development",
          50000.0,
          "2026-02-15",
          "Услуги дизайнера",
          2,
          "paid",
          "INV-2026-003",
        ],
        [
          3,
          "ssl",
          3000.0,
          "2026-03-01",
          "SSL сертификат",
          3,
          "pending",
          "INV-2026-004",
        ],
      ];

      for (const exp of expenses) {
        await connection.execute(
          "INSERT INTO expenses (project_id, expense_type, amount, expense_date, description, paid_by, payment_status, invoice_number) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
          exp,
        );
      }
      console.log("✅ Добавлены расходы");
    }

    console.log("✅ Инициализация данных завершена");
  } catch (error) {
    console.error("❌ Ошибка инициализации:", error.message);
  } finally {
    connection.release();
  }
}

app.get("/api/public/projects", async (req, res) => {
  try {
    const [rows] = await pool.execute(`
      SELECT project_id, project_name, customer_id, status 
      FROM projects 
      ORDER BY project_name
    `);
    res.json({ success: true, data: rows });
  } catch (error) {
    console.error("Public projects error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get("/api/check-auth", (req, res) => {
  const token = req.cookies?.token;

  if (!token) {
    return res.json({ authenticated: false });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.json({ authenticated: false });
    }
    res.json({ authenticated: true, user });
  });
});

app.get("/api/current-user", (req, res) => {
  const token = req.cookies?.token;

  if (!token) {
    return res.json({ success: false });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.json({ success: false });
    }
    res.json({ success: true, user });
  });
});

app.post("/api/login", async (req, res) => {
  const { username, password } = req.body;

  try {
    console.log("Login attempt:", username);

    const [users] = await pool.execute(
      "SELECT employee_id, first_name, last_name, email, position FROM employees WHERE email = ? AND is_active = 1",
      [username],
    );

    if (users.length === 0) {
      console.log("User not found:", username);
      return res
        .status(401)
        .json({ success: false, error: "Неверный email или пароль" });
    }

    const user = users[0];

    if (password !== "admin123") {
      console.log("Invalid password for:", username);
      return res
        .status(401)
        .json({ success: false, error: "Неверный email или пароль" });
    }

    const token = jwt.sign(
      {
        id: user.employee_id,
        email: user.email,
        name: `${user.first_name} ${user.last_name}`,
        position: user.position,
      },
      JWT_SECRET,
      { expiresIn: "24h" },
    );

    res.cookie("token", token, {
      maxAge: 24 * 60 * 60 * 1000,
      httpOnly: true,
      sameSite: "lax",
      path: "/",
    });

    console.log("Login successful for:", username);

    res.json({
      success: true,
      user: {
        id: user.employee_id,
        name: `${user.first_name} ${user.last_name}`,
        email: user.email,
        position: user.position,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ success: false, error: "Ошибка сервера" });
  }
});

app.post("/api/logout", (req, res) => {
  res.clearCookie("token", { path: "/" });
  res.json({ success: true });
});

app.get("/api/dashboard/stats", authenticateToken, async (req, res) => {
  try {
    const [activeProjects] = await pool.execute(
      "SELECT COUNT(*) as count FROM projects WHERE status IN ('planned', 'in_progress')",
    );

    const [totalProjects] = await pool.execute(
      "SELECT COUNT(*) as count FROM projects",
    );
    const [totalCustomers] = await pool.execute(
      "SELECT COUNT(*) as count FROM customers",
    );
    const [totalEmployees] = await pool.execute(
      "SELECT COUNT(*) as count FROM employees",
    );

    const [pendingTasks] = await pool.execute(
      "SELECT COUNT(*) as count FROM tasks WHERE status IN ('new', 'in_progress')",
    );

    const [expiringSSL] = await pool.execute(`
      SELECT COUNT(*) as count FROM websites 
      WHERE ssl_expiry_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 30 DAY)
    `);

    const [totalExpenses] = await pool.execute(
      "SELECT SUM(amount) as total FROM expenses",
    );

    const [activeWebsites] = await pool.execute(
      "SELECT COUNT(*) as count FROM websites WHERE is_active = 1",
    );

    res.json({
      success: true,
      data: {
        activeProjects: activeProjects[0].count || 0,
        totalProjects: totalProjects[0].count || 0,
        totalCustomers: totalCustomers[0].count || 0,
        totalEmployees: totalEmployees[0].count || 0,
        pendingTasks: pendingTasks[0].count || 0,
        expiringSSL: expiringSSL[0].count || 0,
        totalExpenses: totalExpenses[0].total || 0,
        activeWebsites: activeWebsites[0].count || 0,
      },
    });
  } catch (error) {
    console.error("Stats error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get("/api/projects", authenticateToken, async (req, res) => {
  try {
    const { status } = req.query;
    let sql = `
      SELECT p.*, c.company_name, 
             CONCAT(e.first_name, ' ', e.last_name) as manager_name
      FROM projects p
      LEFT JOIN customers c ON p.customer_id = c.customer_id
      LEFT JOIN employees e ON p.project_manager_id = e.employee_id
    `;
    const params = [];

    if (status) {
      sql += " WHERE p.status = ?";
      params.push(status);
    }

    sql += " ORDER BY p.created_at DESC";

    const [rows] = await pool.execute(sql, params);
    res.json({ success: true, data: rows });
  } catch (error) {
    console.error("Projects error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get("/api/projects/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.execute(
      `
      SELECT p.*, c.company_name, 
             CONCAT(e.first_name, ' ', e.last_name) as manager_name
      FROM projects p
      LEFT JOIN customers c ON p.customer_id = c.customer_id
      LEFT JOIN employees e ON p.project_manager_id = e.employee_id
      WHERE p.project_id = ?
    `,
      [id],
    );

    if (rows.length === 0) {
      return res
        .status(404)
        .json({ success: false, message: "Проект не найден" });
    }

    res.json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post("/api/projects", authenticateToken, async (req, res) => {
  try {
    const {
      project_name,
      customer_id,
      project_manager_id,
      start_date,
      end_date,
      status,
      budget,
      description,
    } = req.body;

    const [result] = await pool.execute(
      `
      INSERT INTO projects (
        project_name, customer_id, project_manager_id,
        start_date, end_date, status, budget, description
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `,
      [
        project_name,
        customer_id || null,
        project_manager_id || null,
        start_date,
        end_date || null,
        status || "planned",
        budget || null,
        description || null,
      ],
    );

    res.status(201).json({
      success: true,
      message: "Проект создан",
      data: { id: result.insertId },
    });
  } catch (error) {
    console.error("Create project error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.put("/api/projects/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const {
      project_name,
      customer_id,
      project_manager_id,
      start_date,
      end_date,
      status,
      budget,
      description,
    } = req.body;

    const [result] = await pool.execute(
      `
      UPDATE projects SET
        project_name = ?, customer_id = ?, project_manager_id = ?,
        start_date = ?, end_date = ?, status = ?, budget = ?, description = ?
      WHERE project_id = ?
    `,
      [
        project_name,
        customer_id || null,
        project_manager_id || null,
        start_date,
        end_date || null,
        status,
        budget || null,
        description || null,
        id,
      ],
    );

    if (result.affectedRows === 0) {
      return res
        .status(404)
        .json({ success: false, message: "Проект не найден" });
    }

    res.json({ success: true, message: "Проект обновлен" });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.delete("/api/projects/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    await pool.execute("DELETE FROM tasks WHERE project_id = ?", [id]);
    await pool.execute("DELETE FROM expenses WHERE project_id = ?", [id]);
    await pool.execute("DELETE FROM websites WHERE project_id = ?", [id]);
    await pool.execute("DELETE FROM feedback WHERE project_id = ?", [id]);

    const [result] = await pool.execute(
      "DELETE FROM projects WHERE project_id = ?",
      [id],
    );

    if (result.affectedRows === 0) {
      return res
        .status(404)
        .json({ success: false, message: "Проект не найден" });
    }

    res.json({ success: true, message: "Проект удален" });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get("/api/customers", authenticateToken, async (req, res) => {
  try {
    const { search } = req.query;
    let sql = "SELECT * FROM customers";
    const params = [];

    if (search) {
      sql +=
        " WHERE company_name LIKE ? OR contact_person LIKE ? OR email LIKE ?";
      const searchParam = `%${search}%`;
      params.push(searchParam, searchParam, searchParam);
    }

    sql += " ORDER BY company_name";

    const [rows] = await pool.execute(sql, params);
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get("/api/customers/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.execute(
      "SELECT * FROM customers WHERE customer_id = ?",
      [id],
    );

    if (rows.length === 0) {
      return res
        .status(404)
        .json({ success: false, message: "Клиент не найден" });
    }

    res.json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post("/api/customers", authenticateToken, async (req, res) => {
  try {
    const {
      company_name,
      contact_person,
      email,
      phone,
      address,
      inn,
      kpp,
      ogrn,
    } = req.body;

    const [result] = await pool.execute(
      `
      INSERT INTO customers (
        company_name, contact_person, email, phone,
        address, inn, kpp, ogrn
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `,
      [
        company_name,
        contact_person || null,
        email || null,
        phone || null,
        address || null,
        inn || null,
        kpp || null,
        ogrn || null,
      ],
    );

    res.status(201).json({
      success: true,
      message: "Клиент создан",
      data: { id: result.insertId },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.put("/api/customers/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const {
      company_name,
      contact_person,
      email,
      phone,
      address,
      inn,
      kpp,
      ogrn,
    } = req.body;

    const [result] = await pool.execute(
      `
      UPDATE customers SET
        company_name = ?, contact_person = ?, email = ?, phone = ?,
        address = ?, inn = ?, kpp = ?, ogrn = ?
      WHERE customer_id = ?
    `,
      [
        company_name,
        contact_person || null,
        email || null,
        phone || null,
        address || null,
        inn || null,
        kpp || null,
        ogrn || null,
        id,
      ],
    );

    if (result.affectedRows === 0) {
      return res
        .status(404)
        .json({ success: false, message: "Клиент не найден" });
    }

    res.json({ success: true, message: "Клиент обновлен" });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.delete("/api/customers/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const [projects] = await pool.execute(
      "SELECT project_id FROM projects WHERE customer_id = ?",
      [id],
    );
    if (projects.length > 0) {
      return res.status(400).json({
        success: false,
        error: "Нельзя удалить клиента, у которого есть проекты",
      });
    }

    const [result] = await pool.execute(
      "DELETE FROM customers WHERE customer_id = ?",
      [id],
    );

    if (result.affectedRows === 0) {
      return res
        .status(404)
        .json({ success: false, message: "Клиент не найден" });
    }

    res.json({ success: true, message: "Клиент удален" });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get("/api/employees", authenticateToken, async (req, res) => {
  try {
    const [rows] = await pool.execute(`
      SELECT employee_id, first_name, last_name, patronymic, position, department,
             email, phone, hire_date, is_active
      FROM employees
      ORDER BY last_name, first_name
    `);
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get("/api/tasks", authenticateToken, async (req, res) => {
  try {
    const { status, project_id, assigned_to } = req.query;
    let sql = `
      SELECT t.*, 
             p.project_name,
             CONCAT(e.first_name, ' ', e.last_name) as assigned_name
      FROM tasks t
      LEFT JOIN projects p ON t.project_id = p.project_id
      LEFT JOIN employees e ON t.assigned_to = e.employee_id
      WHERE 1=1
    `;
    const params = [];

    if (status) {
      sql += " AND t.status = ?";
      params.push(status);
    }

    if (project_id) {
      sql += " AND t.project_id = ?";
      params.push(project_id);
    }

    if (assigned_to) {
      sql += " AND t.assigned_to = ?";
      params.push(assigned_to);
    }

    sql += " ORDER BY t.created_date DESC";

    const [rows] = await pool.execute(sql, params);
    res.json({ success: true, data: rows });
  } catch (error) {
    console.error("Tasks error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post("/api/tasks", authenticateToken, async (req, res) => {
  try {
    const {
      project_id,
      assigned_to,
      task_name,
      description,
      priority,
      status,
      due_date,
      estimated_hours,
    } = req.body;

    const [result] = await pool.execute(
      `
      INSERT INTO tasks (
        project_id, assigned_to, task_name, description,
        priority, status, due_date, estimated_hours
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `,
      [
        project_id || null,
        assigned_to || null,
        task_name,
        description || null,
        priority || "medium",
        status || "new",
        due_date || null,
        estimated_hours || null,
      ],
    );

    res.status(201).json({
      success: true,
      message: "Задача создана",
      data: { id: result.insertId },
    });
  } catch (error) {
    console.error("Create task error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.put("/api/tasks/:id/status", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { status, actual_hours } = req.body;

    let sql = "UPDATE tasks SET status = ?";
    const params = [status];

    if (status === "completed") {
      sql += ", completed_date = NOW()";
    }

    if (actual_hours !== undefined) {
      sql += ", actual_hours = ?";
      params.push(actual_hours);
    }

    sql += " WHERE task_id = ?";
    params.push(id);

    const [result] = await pool.execute(sql, params);

    if (result.affectedRows === 0) {
      return res
        .status(404)
        .json({ success: false, message: "Задача не найдена" });
    }

    res.json({ success: true, message: "Статус задачи обновлен" });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get("/api/expenses", authenticateToken, async (req, res) => {
  try {
    const { project_id, payment_status } = req.query;
    let sql = `
      SELECT e.*, 
             p.project_name,
             CONCAT(emp.first_name, ' ', emp.last_name) as paid_by_name
      FROM expenses e
      LEFT JOIN projects p ON e.project_id = p.project_id
      LEFT JOIN employees emp ON e.paid_by = emp.employee_id
      WHERE 1=1
    `;
    const params = [];

    if (project_id && project_id !== "") {
      sql += " AND e.project_id = ?";
      params.push(project_id);
    }

    if (payment_status && payment_status !== "") {
      sql += " AND e.payment_status = ?";
      params.push(payment_status);
    }

    sql += " ORDER BY e.expense_date DESC";

    const [rows] = await pool.execute(sql, params);
    res.json({ success: true, data: rows });
  } catch (error) {
    console.error("Expenses error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post("/api/expenses", authenticateToken, async (req, res) => {
  try {
    const {
      project_id,
      expense_type,
      amount,
      expense_date,
      description,
      paid_by,
      payment_status,
      invoice_number,
    } = req.body;

    const [result] = await pool.execute(
      `
      INSERT INTO expenses (
        project_id, expense_type, amount, expense_date,
        description, paid_by, payment_status, invoice_number
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `,
      [
        project_id || null,
        expense_type,
        amount,
        expense_date || null,
        description || null,
        paid_by || null,
        payment_status || "pending",
        invoice_number || null,
      ],
    );

    res.status(201).json({
      success: true,
      message: "Расход создан",
      data: { id: result.insertId },
    });
  } catch (error) {
    console.error("Create expense error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.delete("/api/expenses/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const [result] = await pool.execute(
      "DELETE FROM expenses WHERE expense_id = ?",
      [id],
    );

    if (result.affectedRows === 0) {
      return res
        .status(404)
        .json({ success: false, message: "Расход не найден" });
    }

    res.json({ success: true, message: "Расход удален" });
  } catch (error) {
    console.error("Delete expense error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get("/api/websites", authenticateToken, async (req, res) => {
  try {
    const [rows] = await pool.execute(`
      SELECT w.*, p.project_name, c.company_name
      FROM websites w
      LEFT JOIN projects p ON w.project_id = p.project_id
      LEFT JOIN customers c ON p.customer_id = c.customer_id
      ORDER BY w.domain_name
    `);
    res.json({ success: true, data: rows });
  } catch (error) {
    console.error("Websites error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get("/api/websites/expiring-ssl", authenticateToken, async (req, res) => {
  try {
    const [rows] = await pool.execute(`
      SELECT w.*, 
             p.project_name, 
             c.company_name,
             DATEDIFF(w.ssl_expiry_date, CURDATE()) as days_until_expiry,
             CASE 
               WHEN DATEDIFF(w.ssl_expiry_date, CURDATE()) <= 7 THEN 'critical'
               WHEN DATEDIFF(w.ssl_expiry_date, CURDATE()) <= 30 THEN 'warning'
               ELSE 'normal'
             END as priority_level
      FROM websites w
      LEFT JOIN projects p ON w.project_id = p.project_id
      LEFT JOIN customers c ON p.customer_id = c.customer_id
      WHERE w.ssl_expiry_date IS NOT NULL 
        AND w.ssl_expiry_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 30 DAY)
      ORDER BY days_until_expiry
    `);
    res.json({ success: true, data: rows });
  } catch (error) {
    console.error("Expiring SSL error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get("/api/active-projects", authenticateToken, async (req, res) => {
  try {
    const [rows] = await pool.execute(`
      SELECT p.*, 
             c.company_name,
             CONCAT(e.first_name, ' ', e.last_name) as manager,
             DATEDIFF(p.end_date, CURDATE()) as days_remaining
      FROM projects p
      LEFT JOIN customers c ON p.customer_id = c.customer_id
      LEFT JOIN employees e ON p.project_manager_id = e.employee_id
      WHERE p.status IN ('in_progress', 'planned')
      ORDER BY days_remaining
    `);
    res.json({ success: true, data: rows });
  } catch (error) {
    console.error("Active projects error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get("/api/task-statistics", authenticateToken, async (req, res) => {
  try {
    const [rows] = await pool.execute(`
      SELECT 
        e.employee_id,
        CONCAT(e.first_name, ' ', e.last_name) as employee_name,
        COUNT(t.task_id) as total_tasks,
        SUM(CASE WHEN t.status = 'completed' THEN 1 ELSE 0 END) as completed_tasks,
        SUM(CASE WHEN t.status = 'in_progress' THEN 1 ELSE 0 END) as in_progress_tasks,
        AVG(CASE 
          WHEN t.completed_date IS NOT NULL 
          THEN TIMESTAMPDIFF(HOUR, t.created_date, t.completed_date) 
          ELSE NULL 
        END) as avg_completion_hours
      FROM employees e
      LEFT JOIN tasks t ON e.employee_id = t.assigned_to
      GROUP BY e.employee_id
      ORDER BY total_tasks DESC
    `);
    res.json({ success: true, data: rows });
  } catch (error) {
    console.error("Task statistics error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get("/api/health", async (req, res) => {
  try {
    const connection = await pool.getConnection();
    const [rows] = await connection.execute("SELECT VERSION() as version");
    connection.release();
    res.json({
      status: "OK",
      database: { connected: true, version: rows[0].version },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(500).json({ status: "ERROR", message: error.message });
  }
});

app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api/")) {
    return next();
  }
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

async function startServer() {
  try {
    const connection = await pool.getConnection();
    console.log("✅ Подключение к MySQL установлено!");
    console.log(`   Хост: ${process.env.DB_HOST || "cfif31.ru"}`);
    console.log(
      `   База: ${process.env.DB_NAME || "ISPr25-24_GryaznovNS_duplom"}`,
    );
    connection.release();
    await initializeDatabase();
  } catch (err) {
    console.error("❌ Ошибка подключения к MySQL:", err.message);
    console.error("   Проверьте настройки подключения");
  }

  app.listen(PORT, () => {
    console.log("=".repeat(60));
    console.log("🚀 СИСТЕМА УЧЕТА РЖД-ТЕХСЕРВИС");
    console.log("=".repeat(60));
    console.log(`🌐 ная:          http://localhost:${PORT}`);
    console.log(`📊 Дашборд:          http://localhost:${PORT}/dashboard.html`);
    console.log(`📋 Проекты:          http://localhost:${PORT}/projects.html`);
    console.log(`👥 Клиенты:          http://localhost:${PORT}/customers.html`);
    console.log(`✅ Задачи:           http://localhost:${PORT}/tasks.html`);
    console.log(`💰 Расходы:          http://localhost:${PORT}/expenses.html`);
    console.log(`🌍 Сайты:            http://localhost:${PORT}/websites.html`);
    console.log("=".repeat(60));
    console.log("🔐 ДАННЫЕ ДЛЯ ВХОДА:");
    console.log("   📧 ivanov@rzd-tech.ru / admin123");
    console.log("   📧 petrov@rzd-tech.ru / admin123");
    console.log("   📧 sidorova@rzd-tech.ru / admin123");
    console.log("=".repeat(60));
  });
}

startServer();

module.exports = { initializeDatabase };
