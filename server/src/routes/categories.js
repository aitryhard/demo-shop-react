const express = require("express");
const { Category } = require("../models");

const router = express.Router();

// GET /api/categories
router.get("/", async (req, res) => {
  try {
    const categories = await Category.findAll({ order: [["id", "ASC"]] });
    return res.json(categories);
  } catch (error) {
    return res.status(500).json({ error: "Не удалось получить категории", details: error.message });
  }
});

module.exports = router;
