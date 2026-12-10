const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const Product = sequelize.define(
  "Product",
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING(200), allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    price: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      validate: { min: 0 },
    },
    stock: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      validate: { min: 0 },
    },
    image: { type: DataTypes.STRING(255), allowNull: true },
    manufacturer: { type: DataTypes.STRING(120), allowNull: true },
    composition: { type: DataTypes.STRING(255), allowNull: true },
    sizes: { type: DataTypes.JSONB, allowNull: true, defaultValue: [] },
    categoryId: { type: DataTypes.INTEGER, allowNull: false },
  },
  { tableName: "products", underscored: true }
);

module.exports = Product;
