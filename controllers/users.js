const express = require('express')
const jwt = require('jsonwebtoken')
const { User, Blog, ReadingList } = require('../models')

const router = express.Router()

// POST /api/users - create new user
router.post('/', async (req, res, next) => {
  try {
    const { name, username, password } = req.body
    if (!password) {
      return res.status(400).json({ error: 'Password is required' })
    }
    const user = await User.create({ name, username, password })
    res.status(201).json(user)
  } catch (error) {
    next(error)
  }
})

// POST /api/login - login
router.post('/login', async (req, res, next) => {
  try {
    const { username, password } = req.body
    const user = await User.findOne({ where: { username } })
    if (!user) {
      return res.status(401).json({ error: 'invalid username or password' })
    }
    const passwordCorrect = await user.correctPassword(password)
    if (!passwordCorrect) {
      return res.status(401).json({ error: 'invalid username or password' })
    }
    const userForToken = {
      username: user.username,
      id: user.id
    }
    const token = jwt.sign(userForToken, process.env.SECRET)
    res.json({ token, username: user.username, name: user.name })
  } catch (error) {
    next(error)
  }
})

// GET /api/users - return all users with their blogs
router.get('/', async (req, res, next) => {
  try {
    const users = await User.findAll({
      attributes: {
        exclude: ['passwordHash']
      },
      include: {
        model: Blog,
        as: 'blogs',
        attributes: { exclude: ['userId'] }
      }
    })
    res.json(users)
  } catch (error) {
    next(error)
  }
})

// PUT /api/users/:username - update name of user by username
router.put('/:username', async (req, res, next) => {
  try {
    const user = await User.findOne({ where: { username: req.params.username } })
    if (!user) {
      return res.status(404).end()
    }
    user.name = req.body.name
    await user.save()
    res.json(user)
  } catch (error) {
    next(error)
  }
})

// GET /api/users/:id - get user details by ID
router.get('/:id', async (req, res, next) => {
  try {
    const user = await User.findByPk(req.params.id, {
      include: [
        {
          model: Blog,
          as: 'readingLists',
          attributes: { exclude: ['userId', 'user'] },
          through: {
            attributes: ['read']
          }
        }
      ]
    })
    if (!user) {
      return res.status(404).json({ error: 'User not found' })
    }

    // Format the response: extract readings, exclude read property
    const readings = user.readingLists.map(bl => ({
      id: bl.id,
      url: bl.url,
      title: bl.title,
      author: bl.author,
      likes: bl.likes,
      year: bl.year
    }))

    const userData = user.toJSON()
    delete userData.passwordHash

    res.json({
      ...userData,
      readings
    })
  } catch (error) {
    next(error)
  }
})

module.exports = router
