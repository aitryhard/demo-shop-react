require("dotenv").config();
const app = require("./app");
const sequelize = require("./config/db");

const PORT = Number(process.env.PORT || 4000);

async function start() {
  try {
    await sequelize.authenticate();
    console.log("[db] подключение установлено");

    app.listen(PORT, () => {
      console.log(`[api] http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("[db] не удалось подключиться:", error.message);
    process.exit(1);
  }
}

start();
