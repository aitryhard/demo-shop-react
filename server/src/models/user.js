const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const User = sequelize.define(
  "User",
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    login: { type: DataTypes.STRING(60), allowNull: false, unique: true },
    fullName: { type: DataTypes.STRING(160), allowNull: false },
    role: {
      type: DataTypes.ENUM("client", "manager", "admin"),
      allowNull: false,
      defaultValue: "client",
    },
  },
  { tableName: "users", underscored: true }
);

module.exports = User;
