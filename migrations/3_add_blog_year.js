'use strict';

const { Sequelize, DataTypes } = require('sequelize');

module.exports = {
  up: async ({ context }) => {
    const currentYear = new Date().getFullYear();

    await context.addColumn('blogs', 'year', {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: currentYear,
      validate: {
        isInt: true,
        min: 1991,
        max: currentYear
      }
    });
  },

  down: async ({ context }) => {
    await context.removeColumn('blogs', 'year');
  }
};