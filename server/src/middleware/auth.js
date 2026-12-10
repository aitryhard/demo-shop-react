const { User } = require("../models");

// Авторизация по заголовку x-user-id: сервер сам находит пользователя и его роль.
async function requireUser(req, res, next) {
  const rawId = req.header("x-user-id");

  if (!rawId) {
    return res.status(401).json({ error: "Заголовок x-user-id обязателен" });
  }

  const userId = Number(rawId);

  if (!Number.isInteger(userId) || userId <= 0) {
    return res.status(401).json({ error: "Некорректный x-user-id" });
  }

  const user = await User.findByPk(userId);

  if (!user) {
    return res.status(401).json({ error: "Пользователь не найден" });
  }

  req.user = user;
  return next();
}

module.exports = requireUser;
