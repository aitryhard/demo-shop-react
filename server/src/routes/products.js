const express = require("express");
const { Op } = require("sequelize");
const { Product, Category } = require("../models");
const { getDiscountMap, toProductDto, DISCOUNT_PERCENT } = require("../utils/pricing");

const router = express.Router();

// GET /api/products?search=&categoryId=&sort=price_asc|price_desc
router.get("/", async (req, res) => {
  try {
    const { search, categoryId, sort } = req.query;
    const where = {};

    if (search && String(search).trim() !== "") {
      const query = `%${String(search).trim()}%`;
      where[Op.or] = [
        { name: { [Op.iLike]: query } },
        { description: { [Op.iLike]: query } },
      ];
    }

    if (categoryId !== undefined && categoryId !== "") {
      const parsedCategoryId = Number(categoryId);

      if (!Number.isInteger(parsedCategoryId)) {
        return res.status(400).json({ error: "categoryId должен быть числом" });
      }

      where.categoryId = parsedCategoryId;
    }

    let order;

    if (sort === "price_asc") {
      order = [["price", "ASC"]];
    } else if (sort === "price_desc") {
      order = [["price", "DESC"]];
    } else {
      order = [["id", "ASC"]];
    }

    const products = await Product.findAll({
      where,
      order,
      include: [{ model: Category, as: "category", attributes: ["id", "name"] }],
    });

    const discountMap = await getDiscountMap(products.map((product) => product.id));
    const data = products.map((product) =>
      toProductDto(product, discountMap.get(product.id) ?? DISCOUNT_PERCENT)
    );

    return res.json(data);
  } catch (error) {
    return res.status(500).json({ error: "Не удалось получить товары", details: error.message });
  }
});

// GET /api/products/:id
router.get("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: "Некорректный id" });
    }

    const product = await Product.findByPk(id, {
      include: [{ model: Category, as: "category", attributes: ["id", "name"] }],
    });

    if (!product) {
      return res.status(404).json({ error: "Товар не найден" });
    }

    const discountMap = await getDiscountMap([product.id]);

    return res.json(toProductDto(product, discountMap.get(product.id) ?? DISCOUNT_PERCENT));
  } catch (error) {
    return res.status(500).json({ error: "Не удалось получить товар", details: error.message });
  }
});

module.exports = router;
