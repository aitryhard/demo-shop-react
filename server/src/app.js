const express = require("express");
const cors = require("cors");
const authRoutes = require("./routes/auth");
const categoriesRoutes = require("./routes/categories");
const productsRoutes = require("./routes/products");
const ordersRoutes = require("./routes/orders");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/categories", categoriesRoutes);
app.use("/api/products", productsRoutes);
app.use("/api/orders", ordersRoutes);

// Неизвестный маршрут
app.use((req, res) => {
  res.status(404).json({ error: "Маршрут не найден" });
});

// Единый обработчик ошибок: сервер всегда отвечает JSON и не падает
app.use((error, req, res, next) => {
  console.error("[API error]", error);
  const status = error.status || 500;
  res.status(status).json({ error: error.message || "Внутренняя ошибка сервера" });
});

module.exports = app;
