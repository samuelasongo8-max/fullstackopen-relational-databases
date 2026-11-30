'use strict'

const fs = require('fs')
const path = require('path')
const { Umzug, SequelizeStorage } = require('umzug')
const { sequelize } = require('./db')

const migrationsDirectory = path.join(__dirname, '../migrations')
const migrationFiles = fs.readdirSync(migrationsDirectory)
  .filter((file) => file.endsWith('.js'))
  .sort((a, b) => {
    // The base schema must be created before numbered follow-up migrations.
    if (a === 'initial.js') return -1
    if (b === 'initial.js') return 1
    return a.localeCompare(b, undefined, { numeric: true })
  })

const migrations = migrationFiles.map((name) => {
  const migration = require(path.join(migrationsDirectory, name))

  return {
    name,
    up: async ({ context }) => migration.up({ context }),
    down: async ({ context }) => migration.down({ context })
  }
})

const umzug = new Umzug({
  migrations,
  context: sequelize.getQueryInterface(),
  storage: new SequelizeStorage({
    sequelize,
    tableName: 'migrations'
  }),
  logger: console
})

module.exports = { umzug }
