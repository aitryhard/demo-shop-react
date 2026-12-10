const express = require("express");
const { User } = require("../models");

const router = express.Router();

// POST /api/auth/login  { login }
router.post("/login", async (req, res) => {
  try {
    const login = typeof req.body?.login === "string" ? req.body.login.trim() : "";

    if (!login) {
      return res.status(400).json({ error: "Поле login обязательно" });
    }

    const user = await User.findOne({ where: { login } });

    if (!user) {
      return res.status(404).json({ error: "Пользователь с таким логином не найден" });
    }

    return res.json({
      id: user.id,
      login: user.login,
      fullName: user.fullName,
      role: user.role,
    });
  } catch (error) {
    return res.status(500).json({ error: "Не удалось выполнить вход", details: error.message });
  }
});

module.exports = router;
