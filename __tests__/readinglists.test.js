process.env.NODE_ENV = 'test'

const { app, sequelize } = require('../index')
const { User, Blog, ReadingList } = require('../models')
const { umzug } = require('../util/umzug-config')
const request = require('supertest')
const jwt = require('jsonwebtoken')

const SECRET = process.env.SECRET || 'test-secret-key'

beforeAll(async () => {
  await umzug.up()
})

afterEach(async () => {
  await ReadingList.destroy({ where: {} })
  await Blog.destroy({ where: {} })
  await User.destroy({ where: {} })
})

describe('POST /api/readinglists', () => {
  let userToken
  let user

  beforeEach(async () => {
    user = await User.create({
      name: 'Test User',
      username: 'test@example.com',
      password: 'password123'
    })
    userToken = jwt.sign({ username: user.username, id: user.id }, SECRET)
  })

  test('successfully adds a blog to a reading list', async () => {
    const blog = await Blog.create({
      title: 'Test Blog',
      author: 'Test Author',
      url: 'https://example.com/test-blog',
      year: 2023,
      userId: user.id
    })

    const response = await request(app)
      .post('/api/readinglists')
      .send({ blogId: blog.id, userId: user.id })
      .expect(201)

    expect(response.body.blogId).toBe(blog.id)
    expect(response.body.userId).toBe(user.id)
    expect(response.body.read).toBe(false)
  })

  test('returns 400 if userId is missing', async () => {
    const blog = await Blog.create({
      title: 'Test Blog',
      author: 'Test Author',
      url: 'https://example.com/test-blog',
      year: 2023,
      userId: user.id
    })

    const response = await request(app)
      .post('/api/readinglists')
      .send({ blogId: blog.id })
      .expect(400)

    expect(response.body.error).toContain('userId')
  })

  test('returns 400 if blogId is missing', async () => {
    const response = await request(app)
      .post('/api/readinglists')
      .send({ userId: user.id })
      .expect(400)

    expect(response.body.error).toContain('blogId')
  })

  test('returns 404 if user does not exist', async () => {
    const blog = await Blog.create({
      title: 'Test Blog',
      author: 'Test Author',
      url: 'https://example.com/test-blog',
      year: 2023,
      userId: user.id
    })

    const response = await request(app)
      .post('/api/readinglists')
      .send({ blogId: blog.id, userId: 9999 })
      .expect(404)

    expect(response.body.error).toContain('User not found')
  })

  test('returns 404 if blog does not exist', async () => {
    const response = await request(app)
      .post('/api/readinglists')
      .send({ blogId: 9999, userId: user.id })
      .expect(404)

    expect(response.body.error).toContain('Blog not found')
  })
})

describe('GET /api/users/:id', () => {
  let userToken

  beforeEach(async () => {
    user = await User.create({
      name: 'Test User',
      username: 'test@example.com',
      password: 'password123'
    })
    userToken = jwt.sign({ username: user.username, id: user.id }, SECRET)
  })

  test('retrieves a users reading list with blogs', async () => {
    const blog = await Blog.create({
      title: 'Clean React',
      author: 'Dan Abramov',
      url: 'https://google.com',
      year: 2020,
      userId: user.id
    })

    await ReadingList.create({
      userId: user.id,
      blogId: blog.id
    })

    const response = await request(app)
      .get(`/api/users/${user.id}`)
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200)

    expect(response.body.name).toBe('Test User')
    expect(response.body.username).toBe('test@example.com')
    expect(Array.isArray(response.body.readings)).toBe(true)
    expect(response.body.readings.length).toBe(1)
    expect(response.body.readings[0].title).toBe('Clean React')
    expect(response.body.readings[0].author).toBe('Dan Abramov')
    expect(response.body.readings[0].likes).toBe(0)
    expect(response.body.readings[0].year).toBe(2020)
    expect(response.body.readings[0]).not.toHaveProperty('read')
  })

  test('returns empty readings array when user has no reading-list entries', async () => {
    const response = await request(app)
      .get(`/api/users/${user.id}`)
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200)

    expect(response.body.name).toBe('Test User')
    expect(response.body.username).toBe('test@example.com')
    expect(Array.isArray(response.body.readings)).toBe(true)
    expect(response.body.readings.length).toBe(0)
  })

  test('user with multiple reading-list entries has correct readingList objects', async () => {
    const blog1 = await Blog.create({
      title: 'Blog 1',
      author: 'Author 1',
      url: 'https://example.com/blog1',
      year: 2020,
      userId: user.id
    })
    const blog2 = await Blog.create({
      title: 'Blog 2',
      author: 'Author 2',
      url: 'https://example.com/blog2',
      year: 2021,
      userId: user.id
    })

    // Create reading list entries with different read statuses
    await ReadingList.create({
      userId: user.id,
      blogId: blog1.id,
      read: true
    })
    await ReadingList.create({
      userId: user.id,
      blogId: blog2.id,
      read: false
    })

    const response = await request(app)
      .get(`/api/users/${user.id}`)
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200)

    expect(response.body.readings.length).toBe(2)

    // Check first reading has read: true and correct id
    expect(response.body.readings[0].readingList.read).toBe(true)
    expect(response.body.readings[0].readingList.id).toBeDefined()

    // Check second reading has read: false and correct id
    expect(response.body.readings[1].readingList.read).toBe(false)
    expect(response.body.readings[1].readingList.id).toBeDefined()

    // Ensure read is NOT directly on the blog object
    expect(response.body.readings[0]).not.toHaveProperty('read')
    expect(response.body.readings[1]).not.toHaveProperty('read')
  })

  test('returns 404 for a nonexistent user', async () => {
    const response = await request(app)
      .get('/api/users/9999')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(404)

    expect(response.body.error).toContain('User not found')
  })

// Exercise 23: PUT /api/readinglists/:id

  test('authenticated user successfully marks their own reading-list entry as read', async () => {
    const blog = await Blog.create({
      title: 'Test Blog',
      author: 'Test Author',
      url: 'https://example.com/test-blog',
      year: 2020,
      userId: user.id
    })

    const readingList = await ReadingList.create({
      userId: user.id,
      blogId: blog.id,
      read: false
    })

    const response = await request(app)
      .put(`/api/readinglists/${readingList.id}`)
      .send({ read: true })
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200)

    expect(response.body.read).toBe(true)

    const updatedReadingList = await ReadingList.findByPk(readingList.id)
    expect(updatedReadingList.read).toBe(true)
  })

  test('database actually stores read = true', async () => {
    const blog = await Blog.create({
      title: 'Test Blog',
      author: 'Test Author',
      url: 'https://example.com/test-blog',
      year: 2020,
      userId: user.id
    })

    const readingList = await ReadingList.create({
      userId: user.id,
      blogId: blog.id,
      read: false
    })

    await request(app)
      .put(`/api/readinglists/${readingList.id}`)
      .send({ read: true })
      .set('Authorization', `Bearer ${userToken}`)

    const updatedReadingList = await ReadingList.findByPk(readingList.id)
    expect(updatedReadingList.read).toBe(true)
  })

  test('authenticated user cannot update another user reading-list entry', async () => {
    const blog = await Blog.create({
      title: 'Test Blog',
      author: 'Test Author',
      url: 'https://example.com/test-blog',
      year: 2020,
      userId: user.id
    })

    const otherUser = await User.create({
      name: 'Other User',
      username: 'other@example.com',
      password: 'password123'
    })
    const otherUserToken = jwt.sign({ username: otherUser.username, id: otherUser.id }, SECRET)

    const readingList = await ReadingList.create({
      userId: user.id,
      blogId: blog.id,
      read: false
    })

    const response = await request(app)
      .put(`/api/readinglists/${readingList.id}`)
      .send({ read: true })
      .set('Authorization', `Bearer ${otherUserToken}`)
      .expect(403)

    expect(response.body.error).toContain('Forbidden')
  })

  test('unauthenticated user cannot update an entry', async () => {
    const blog = await Blog.create({
      title: 'Test Blog',
      author: 'Test Author',
      url: 'https://example.com/test-blog',
      year: 2020,
      userId: user.id
    })

    const readingList = await ReadingList.create({
      userId: user.id,
      blogId: blog.id,
      read: false
    })

    const response = await request(app)
      .put(`/api/readinglists/${readingList.id}`)
      .send({ read: true })
      .expect(401)

    expect(response.body.error).toContain('missing token')
  })

  test('nonexistent reading-list ID returns 404', async () => {
    const response = await request(app)
      .put('/api/readinglists/999999')
      .send({ read: true })
      .set('Authorization', `Bearer ${userToken}`)
      .expect(404)

    expect(response.body.error).toContain('ReadingList not found')
  })

  test('missing read property returns 400', async () => {
    const blog = await Blog.create({
      title: 'Test Blog',
      author: 'Test Author',
      url: 'https://example.com/test-blog',
      year: 2020,
      userId: user.id
    })

    const readingList = await ReadingList.create({
      userId: user.id,
      blogId: blog.id,
      read: false
    })

    const response = await request(app)
      .put(`/api/readinglists/${readingList.id}`)
      .set('Authorization', `Bearer ${userToken}`)
      .expect(400)

    expect(response.body.error).toContain('read must be a boolean')
  })

  test('invalid read value (string) returns 400', async () => {
    const blog = await Blog.create({
      title: 'Test Blog',
      author: 'Test Author',
      url: 'https://example.com/test-blog',
      year: 2020,
      userId: user.id
    })

    const readingList = await ReadingList.create({
      userId: user.id,
      blogId: blog.id,
      read: false
    })

    const response = await request(app)
      .put(`/api/readinglists/${readingList.id}`)
      .send({ read: 'true' })
      .set('Authorization', `Bearer ${userToken}`)
      .expect(400)

    expect(response.body.error).toContain('read must be a boolean')
  })

  test('authenticated user can update their own entry from read = true to read = false', async () => {
    const blog = await Blog.create({
      title: 'Test Blog',
      author: 'Test Author',
      url: 'https://example.com/test-blog',
      year: 2020,
      userId: user.id
    })

    const readingList = await ReadingList.create({
      userId: user.id,
      blogId: blog.id,
      read: true
    })

    const response = await request(app)
      .put(`/api/readinglists/${readingList.id}`)
      .send({ read: false })
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200)

    expect(response.body.read).toBe(false)

    const updatedReadingList = await ReadingList.findByPk(readingList.id)
    expect(updatedReadingList.read).toBe(false)
  })
})
