require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { sequelize, Category, User, Product, Order } = require("./src/models");

const mockData = JSON.parse(
  fs.readFileSync(path.join(__dirname, "data", "mockData.json"), "utf8")
);

// Вариант А — обувь, вариант Б — спортинвентарь.
const VARIANT = process.env.VARIANT || "variantA";
const dataset = mockData[VARIANT];

const ROLE_MAP = {
  client: "client",
  manager: "manager",
  admin: "admin",
};

function productStock(product) {
  return product.variants.reduce((sum, variant) => sum + variant.quantity, 0);
}

async function seed() {
  if (!dataset) {
    throw new Error(`В mockData.json нет варианта ${VARIANT}`);
  }

  // force: true удаляет таблицы и создаёт заново — повторный запуск не даёт дублей.
  await sequelize.sync({ force: true });
  console.log("[seed] таблицы пересозданы");

  const categories = await Category.bulkCreate(
    dataset.categories.map((category) => ({ id: category.id, name: category.name }))
  );

  const users = await User.bulkCreate(
    dataset.users.map((user) => ({
      id: user.id,
      login: user.login,
      fullName: user.full_name,
      role: ROLE_MAP[user.role_code] || "client",
    }))
  );

  const products = await Product.bulkCreate(
    dataset.products.map((product) => ({
      id: product.id,
      name: product.name,
      description: product.description,
      price: product.base_price,
      stock: productStock(product),
      image: product.image && product.image.trim() !== "" ? product.image : null,
      manufacturer: product.manufacturer_name,
      composition: product.composition,
      sizes: product.variants.map((variant) => ({ size: variant.size, quantity: variant.quantity })),
      categoryId: product.category_id,
    }))
  );

  // В mockData заказ содержит несколько позиций, а модель Order — одна позиция на заказ.
  // Поэтому каждая позиция стартового заказа становится отдельным заказом.
  const orders = [];
  dataset.orders.forEach((order) => {
    order.items.forEach((item) => {
      orders.push({
        userId: order.user_id,
        productId: item.product_id,
        quantity: item.quantity,
        totalPrice: item.unit_price * item.quantity,
        status: "completed",
        createdAt: new Date(order.order_date),
        updatedAt: new Date(order.order_date),
      });
    });
  });

  await Order.bulkCreate(orders);

  console.log(
    `[seed] категорий: ${categories.length}, пользователей: ${users.length}, ` +
      `товаров: ${products.length}, заказов: ${orders.length}`
  );
}

seed()
  .then(async () => {
    await sequelize.close();
    console.log("[seed] готово");
    process.exit(0);
  })
  .catch(async (error) => {
    console.error("[seed] ошибка:", error.message);
    await sequelize.close();
    process.exit(1);
  });
