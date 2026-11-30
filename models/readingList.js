const { DataTypes } = require('sequelize')
const { sequelize } = require('../util/db')

const ReadingList = sequelize.define('reading_list', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  userId: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  blogId: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  read: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false
  }
}, {
  tableName: 'reading_lists',
  timestamps: false,
  underscored: true
})

module.exports = ReadingList