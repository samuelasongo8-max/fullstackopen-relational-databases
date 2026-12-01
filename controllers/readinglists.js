const express = require('express')
const jwt = require('jsonwebtoken')
const { User, Blog, ReadingList } = require('../models')

const router = express.Router()

// POST /api/readinglists - add a blog to a user's reading list
router.post('/', async (req, res) => {
  try {
    const { blogId, userId } = req.body

    if (!blogId || !userId) {
      return res.status(400).json({ error: 'Both blogId and userId are required' })
    }

    const user = await User.findByPk(userId)
    if (!user) {
      return res.status(404).json({ error: 'User not found' })
    }

    const blog = await Blog.findByPk(blogId)
    if (!blog) {
      return res.status(404).json({ error: 'Blog not found' })
    }

    const readingList = await ReadingList.create({ userId, blogId })
    res.status(201).json(readingList)
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

// PUT /api/readinglists/:id - mark a reading-list entry as read/unread
router.put('/:id', async (req, res) => {
  if (!req.body) {
    return res.status(400).json({ error: 'read must be a boolean' })
  }

  const { read } = req.body

  if (read === undefined || typeof read !== 'boolean') {
    return res.status(400).json({ error: 'read must be a boolean' })
  }

  try {
    const authorization = req.get('authorization')
    if (!authorization || !authorization.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'missing token' })
    }

    const token = authorization.replace('Bearer ', '')
    let decoded
    try {
      decoded = jwt.verify(token, process.env.SECRET)
    } catch (e) {
      return res.status(401).json({ error: 'invalid token' })
    }

    const user = await User.findByPk(decoded.id)
    if (!user) {
      return res.status(401).json({ error: 'invalid token' })
    }

    const readingList = await ReadingList.findByPk(req.params.id)
    if (!readingList) {
      return res.status(404).json({ error: 'ReadingList not found' })
    }

    if (readingList.userId !== user.id) {
      return res.status(403).json({ error: 'Forbidden: You are not the owner of this reading list entry' })
    }

    readingList.read = read
    await readingList.save()
    res.json(readingList)
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

module.exports = router
