const bcrypt = require("bcrypt");

async function generateHash() {
  try {
    const password = "admin123";
    const hash = await bcrypt.hash(password, 10);

    console.log("=".repeat(60));
    console.log("🔐 Генерация пароля для администратора");
    console.log("=".repeat(60));
    console.log("📝 Пароль:", password);
    console.log("🔑 Хеш:", hash);
    console.log("=".repeat(60));
    console.log("\n📌 Для входа используйте:");
    console.log("   Email: admin@rzd-tech.ru");
    console.log("   Пароль: admin123");
    console.log("=".repeat(60));
  } catch (error) {
    console.error("Ошибка:", error);
  }
}

generateHash();
