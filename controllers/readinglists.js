const express = require('express')
const { User, Blog, ReadingList } = require('../models')

const router = express.Router()

// POST /api/readinglists - add a blog to a user's reading list
router.post('/', async (req, res, next) => {
  try {
    const { blogId, userId } = req.body

    // Validate that blogId and userId are provided
    if (!blogId || !userId) {
      return res.status(400).json({ error: 'Both blogId and userId are required' })
    }

    // Confirm that the user exists
    const user = await User.findByPk(userId)
    if (!user) {
      return res.status(404).json({ error: 'User not found' })
    }

    // Confirm that the blog exists
    const blog = await Blog.findByPk(blogId)
    if (!blog) {
      return res.status(404).json({ error: 'Blog not found' })
    }

    // Create a ReadingList record connecting the user and blog
    // read defaults to false per the model definition
    const readingList = await ReadingList.create({
      userId,
      blogId
    })

    res.status(201).json(readingList)
  } catch (error) {
    next(error)
  }
})

module.exports = router