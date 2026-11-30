'use strict';

const { DataTypes } = require('sequelize');

module.exports = {
  up: async ({ context }) => {
    // The initial migration already creates the userId column, so only
    // enforce the existing password_hash constraint here.
    await context.changeColumn('users', 'password_hash', {
      type: DataTypes.STRING,
      allowNull: false
    });
  },

  down: async ({ context }) => {
    // Revert password_hash to allow NULL
    await context.changeColumn('users', 'password_hash', {
      type: DataTypes.STRING,
      allowNull: true
    });
  }
};
