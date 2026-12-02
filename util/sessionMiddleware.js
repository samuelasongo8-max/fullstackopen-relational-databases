const jwt = require('jsonwebtoken')
const { Session, User } = require('../models')

module.exports = async (req, res, next) => {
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

    // Check that the token exists in sessions table
    const session = await Session.findOne({ where: { token } })
    if (!session) {
      return res.status(401).json({ error: 'invalid token' })
    }

    // Find the corresponding user
    const user = await User.findByPk(decoded.id)
    if (!user) {
      return res.status(401).json({ error: 'invalid token' })
    }

    // Confirm that the user is not disabled
    if (user.disabled) {
      return res.status(403).json({ error: 'Account disabled' })
    }

    // Attach the authenticated user to the request
    req.user = user
    next()
  } catch (error) {
    next(error)
  }
}
