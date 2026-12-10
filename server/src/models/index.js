const sequelize = require("../config/db");
const Category = require("./category");
const User = require("./user");
const Product = require("./product");
const Order = require("./order");

// Один-ко-многим: Category -> Product
Category.hasMany(Product, { foreignKey: "categoryId", as: "products" });
Product.belongsTo(Category, { foreignKey: "categoryId", as: "category" });

// Один-ко-многим: User -> Order, Product -> Order
User.hasMany(Order, { foreignKey: "userId", as: "orders" });
Order.belongsTo(User, { foreignKey: "userId", as: "user" });

Product.hasMany(Order, { foreignKey: "productId", as: "orders" });
Order.belongsTo(Product, { foreignKey: "productId", as: "product" });

module.exports = { sequelize, Category, User, Product, Order };
