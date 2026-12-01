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
  await ReadingList.destroy({ where: {}, truncate: true })
  await Blog.destroy({ where: {}, truncate: true })
  await User.destroy({ where: {}, truncate: true })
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

  test('returns 404 for a nonexistent user', async () => {
    const response = await request(app)
      .get('/api/users/9999')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(404)

    expect(response.body.error).toContain('User not found')
  })
})
