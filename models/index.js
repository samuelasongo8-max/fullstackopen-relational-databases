const Blog = require('./blog')
const User = require('./user')
const ReadingList = require('./readingList')

// Set up associations
Blog.belongsTo(User, {
  foreignKey: 'userId',
  as: 'user'
})

User.hasMany(Blog, {
  foreignKey: 'userId',
  as: 'blogs'
})

// Many-to-many: users and blogs through reading lists
User.belongsToMany(Blog, {
  through: ReadingList,
  foreignKey: 'userId',
  otherKey: 'blogId',
  as: 'readingLists'
})

Blog.belongsToMany(User, {
  through: ReadingList,
  foreignKey: 'blogId',
  otherKey: 'userId',
  as: 'readers'
})

module.exports = { Blog, User, ReadingList }
