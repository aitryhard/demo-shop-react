const { Op } = require("sequelize");
const { Order } = require("../models");

const DISCOUNT_PERCENT = 25;
const DISCOUNT_MONTHS = 1;

// Товар без неотменённых заказов за последний месяц получает скидку 25%.
function getDiscountWindowStart() {
  const start = new Date();
  start.setMonth(start.getMonth() - DISCOUNT_MONTHS);
  return start;
}

// Один запрос на весь список товаров, чтобы не дёргать БД в цикле.
async function getDiscountMap(productIds) {
  if (productIds.length === 0) {
    return new Map();
  }

  const rows = await Order.findAll({
    attributes: ["productId"],
    where: {
      productId: { [Op.in]: productIds },
      status: { [Op.ne]: "cancelled" },
      createdAt: { [Op.gte]: getDiscountWindowStart() },
    },
    group: ["productId"],
    raw: true,
  });

  const withOrders = new Set(rows.map((row) => row.productId));
  const map = new Map();
  productIds.forEach((id) => map.set(id, withOrders.has(id) ? 0 : DISCOUNT_PERCENT));
  return map;
}

function toProductDto(product, discountPercent) {
  const plain = product.get ? product.get({ plain: true }) : product;
  const price = Number(plain.price);
  const finalPrice = Math.round((price * (100 - discountPercent)) / 100);

  return {
    id: plain.id,
    name: plain.name,
    description: plain.description,
    price,
    stock: plain.stock,
    image: plain.image,
    manufacturer: plain.manufacturer,
    composition: plain.composition,
    sizes: plain.sizes,
    categoryId: plain.categoryId,
    category: plain.category ? { id: plain.category.id, name: plain.category.name } : null,
    discountPercent,
    finalPrice,
  };
}

module.exports = {
  DISCOUNT_PERCENT,
  getDiscountMap,
  getDiscountWindowStart,
  toProductDto,
};
