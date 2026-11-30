
const path = require('path')
const { Umzug, SequelizeStorage } = require('umzug')
const { sequelize } = require('./db')

const umzug = new Umzug({
  migrations: {
    glob: path.join(__dirname, '../migrations/*.js'),
  },
  context: sequelize.getQueryInterface(),
  storage: new SequelizeStorage({
    sequelize,
    tableName: 'migrations',
  }),
  logger: console,
})

module.exports = { umzug }
