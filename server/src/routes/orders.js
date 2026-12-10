const express = require("express");
const { sequelize, Order, Product, User } = require("../models");
const requireUser = require("../middleware/auth");
const { DISCOUNT_PERCENT, getDiscountMap } = require("../utils/pricing");

const router = express.Router();
const STAFF_ROLES = ["manager", "admin"];
const ALLOWED_STATUSES = ["new", "completed", "cancelled"];

const ORDER_INCLUDE = [
  {
    model: Product,
    as: "product",
    attributes: ["id", "name", "price", "stock", "image", "manufacturer", "categoryId"],
  },
  { model: User, as: "user", attributes: ["id", "login", "fullName", "role"] },
];

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function orderToJson(order) {
  const plain = order.get({ plain: true });

  return {
    id: plain.id,
    userId: plain.userId,
    productId: plain.productId,
    quantity: plain.quantity,
    totalPrice: Number(plain.totalPrice),
    status: plain.status,
    createdAt: plain.createdAt,
    product: plain.product
      ? { ...plain.product, price: Number(plain.product.price) }
      : null,
    user: plain.user ?? null,
  };
}

async function findOrderWithDetails(id, transaction) {
  return Order.findByPk(id, { include: ORDER_INCLUDE, transaction });
}

// Все заказы доступны только после проверки заголовка x-user-id
router.use(requireUser);

// GET /api/orders — менеджер и админ видят все, клиент только свои
router.get("/", async (req, res) => {
  try {
    const isStaff = STAFF_ROLES.includes(req.user.role);
    const where = isStaff ? {} : { userId: req.user.id };

    const orders = await Order.findAll({
      where,
      include: ORDER_INCLUDE,
      order: [
        ["createdAt", "DESC"],
        ["id", "DESC"],
      ],
    });

    return res.json(orders.map(orderToJson));
  } catch (error) {
    return res.status(500).json({ error: "Не удалось получить заказы", details: error.message });
  }
});

// POST /api/orders { productId, quantity }
router.post("/", async (req, res) => {
  const productId = Number(req.body?.productId);
  const quantity = Number(req.body?.quantity);

  try {
    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({ error: "productId должен быть целым положительным числом" });
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
      return res.status(400).json({ error: "quantity должно быть целым числом не меньше 1" });
    }

    const createdId = await sequelize.transaction(async (transaction) => {
      const product = await Product.findByPk(productId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!product) {
        throw httpError(404, "Товар не найден");
      }

      if (product.stock < quantity) {
        throw httpError(400, `Недостаточно товара на складе: доступно ${product.stock}`);
      }

      const discountMap = await getDiscountMap([product.id]);
      const discountPercent = discountMap.get(product.id) ?? DISCOUNT_PERCENT;
      const unitPrice = Math.round((Number(product.price) * (100 - discountPercent)) / 100);
      const totalPrice = unitPrice * quantity;

      product.stock -= quantity;
      await product.save({ transaction });

      const order = await Order.create(
        {
          userId: req.user.id,
          productId: product.id,
          quantity,
          totalPrice,
          status: "new",
        },
        { transaction }
      );

      return order.id;
    });

    const order = await findOrderWithDetails(createdId);
    return res.status(201).json(orderToJson(order));
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ error: error.message });
    }
    return res.status(500).json({ error: "Не удалось создать заказ", details: error.message });
  }
});

// PATCH /api/orders/:id { status }
router.patch("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const nextStatus = req.body?.status;

  try {
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: "Некорректный id заказа" });
    }

    if (!ALLOWED_STATUSES.includes(nextStatus)) {
      return res.status(400).json({
        error: `status должен быть одним из: ${ALLOWED_STATUSES.join(", ")}`,
      });
    }

    await sequelize.transaction(async (transaction) => {
      const order = await Order.findByPk(id, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!order) {
        throw httpError(404, "Заказ не найден");
      }

      const isOwner = order.userId === req.user.id;
      const isStaff = STAFF_ROLES.includes(req.user.role);

      if (!isOwner && !isStaff) {
        throw httpError(403, "Нет прав на изменение чужого заказа");
      }

      if (nextStatus === "cancelled" && order.status === "cancelled") {
        throw httpError(400, "Заказ уже отменён, остаток повторно не возвращается");
      }

      if (nextStatus === "cancelled" && order.status !== "cancelled") {
        const product = await Product.findByPk(order.productId, {
          transaction,
          lock: transaction.LOCK.UPDATE,
        });

        if (product) {
          product.stock += order.quantity;
          await product.save({ transaction });
        }
      }

      order.status = nextStatus;
      await order.save({ transaction });
    });

    const order = await findOrderWithDetails(id);
    return res.json(orderToJson(order));
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ error: error.message });
    }
    return res.status(500).json({ error: "Не удалось обновить заказ", details: error.message });
  }
});

// DELETE /api/orders/:id — только администратор
router.delete("/:id", async (req, res) => {
  const id = Number(req.params.id);

  try {
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: "Некорректный id заказа" });
    }

    if (req.user.role !== "admin") {
      return res.status(403).json({ error: "Удаление заказа доступно только администратору" });
    }

    await sequelize.transaction(async (transaction) => {
      const order = await Order.findByPk(id, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!order) {
        throw httpError(404, "Заказ не найден");
      }

      if (order.status !== "cancelled") {
        const product = await Product.findByPk(order.productId, {
          transaction,
          lock: transaction.LOCK.UPDATE,
        });

        if (product) {
          product.stock += order.quantity;
          await product.save({ transaction });
        }
      }

      await order.destroy({ transaction });
    });

    return res.json({ message: "Заказ удалён", id });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ error: error.message });
    }
    return res.status(500).json({ error: "Не удалось удалить заказ", details: error.message });
  }
});

module.exports = router;
