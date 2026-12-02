const { DataTypes } = require('sequelize')
const { sequelize } = require('../util/db')

const Session = sequelize.define('session', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  token: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  user_id: {
    type: DataTypes.INTEGER,
    allowNull: false
  }
}, {
  tableName: 'sessions',
  timestamps: false
})

Session.associate = function(models) {
  Session.belongsTo(models.User, {
    foreignKey: 'user_id'
  })
}

module.exports = Session
