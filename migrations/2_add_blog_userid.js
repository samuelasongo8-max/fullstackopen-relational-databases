'use strict';

const { Sequelize, DataTypes } = require('sequelize');

module.exports = {
  up: async ({ context }) => {
    // Add userId column to blogs (nullable, references users.id)
    await context.addColumn('blogs', 'userId', {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'users',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL'
    });

    // Enforce NOT NULL on users.password_hash (model requires allowNull: false)
    await context.changeColumn('users', 'password_hash', {
      type: DataTypes.STRING,
      allowNull: false
    });
  },

  down: async ({ context }) => {
    // Revert: allow NULL on password_hash
    await context.changeColumn('users', 'password_hash', {
      type: DataTypes.STRING,
      allowNull: true
    });

    // Remove userId column from blogs
    await context.removeColumn('blogs', 'userId');
  }
};