import { Router } from 'express'
import bcrypt from 'bcryptjs'
import rateLimit from 'express-rate-limit'
import { User, toUserJSON } from '../models/User.js'
import { signToken, requireAuth } from '../auth.js'

const router = Router()

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 50,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many attempts. Please try again later.' },
})

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// The account registered with ADMIN_EMAIL (from .env) becomes an admin.
const isAdminEmail = (email) => {
  const admin = String(process.env.ADMIN_EMAIL ?? '').trim().toLowerCase()
  return admin !== '' && admin === email
}

// Values are forced to strings so objects like { "$gt": "" } can never reach a query (NoSQL injection).
router.post('/register', limiter, async (req, res) => {
  const name = String(req.body?.name ?? '').trim()
  const email = String(req.body?.email ?? '').trim().toLowerCase()
  const password = String(req.body?.password ?? '')

  if (!name || name.length > 60) return res.status(400).json({ error: 'Please enter your name.' })
  if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'Please enter a valid email.' })
  if (password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters.' })

  try {
    const user = await User.create({
      name,
      email,
      passwordHash: bcrypt.hashSync(password, 10),
      role: isAdminEmail(email) ? 'admin' : 'user', // never taken from the request body
    })
    res.status(201).json({ token: signToken(user), user: toUserJSON(user) })
  } catch (err) {
    // 11000 = duplicate key (email already registered)
    if (err.code === 11000) return res.status(409).json({ error: 'That email is already registered.' })
    throw err
  }
})

router.post('/login', limiter, async (req, res) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase()
  const password = String(req.body?.password ?? '')
  const user = await User.findOne({ email })
  if (!user || !bcrypt.compareSync(password, user.passwordHash)) {
    return res.status(401).json({ error: 'Incorrect email or password.' })
  }
  res.json({ token: signToken(user), user: toUserJSON(user) })
})

router.get('/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.userId)
  if (!user) return res.status(401).json({ error: 'Account no longer exists.' })
  res.json({ user: toUserJSON(user) })
})

export default router
