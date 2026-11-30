
const { DataTypes } = require('sequelize')
const { sequelize } = require('../util/db')

const Blog = sequelize.define('blog', {
  title: {
    type: DataTypes.STRING,
    allowNull: false
  },
  year: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: new Date().getFullYear(),
    validate: {
      isInt: {
        msg: 'Year must be an integer'
      },
      min: {
        args: [1991],
        msg: 'Year must be at least 1991'
      },
      max: {
        args: [new Date().getFullYear()],
        msg: 'Year cannot be greater than the current year'
      }
    }
  },
  userId: {
    type: DataTypes.INTEGER
  },
  author: {
    type: DataTypes.STRING
  },
  url: {
    type: DataTypes.STRING,
    allowNull: false
  },
  likes: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  }
}, {
  timestamps: false
})

module.exports = Blog

