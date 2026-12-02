import { Router } from 'express'
import bcrypt from 'bcryptjs'
import rateLimit from 'express-rate-limit'
import { User, toUserJSON } from '../models/User.js'
import { Cart } from '../models/Cart.js'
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

// ---------- Manage your own account ----------

// PUT /api/auth/me  { name }  → change your display name
router.put('/me', requireAuth, async (req, res) => {
  if (typeof req.body?.name !== 'string') return res.status(400).json({ error: 'Please enter your name.' })
  const name = req.body.name.trim()
  if (!name || name.length > 60) return res.status(400).json({ error: 'Please enter your name (max 60 characters).' })

  const user = await User.findOneAndUpdate({ _id: req.userId }, { name }, { new: true, runValidators: true }).lean()
  if (!user) return res.status(401).json({ error: 'Account no longer exists.' })
  res.json({ user: toUserJSON(user) })
})

// PUT /api/auth/me/password  { currentPassword, newPassword }
router.put('/me/password', limiter, requireAuth, async (req, res) => {
  const currentPassword = String(req.body?.currentPassword ?? '')
  const newPassword = String(req.body?.newPassword ?? '')

  const user = await User.findById(req.userId)
  if (!user) return res.status(401).json({ error: 'Account no longer exists.' })
  if (!bcrypt.compareSync(currentPassword, user.passwordHash)) {
    return res.status(400).json({ error: 'Your current password is incorrect.' })
  }
  if (newPassword.length < 8) return res.status(400).json({ error: 'New password must be at least 8 characters.' })
  if (newPassword.length > 72) return res.status(400).json({ error: 'New password must be 72 characters or fewer.' })
  if (newPassword === currentPassword) return res.status(400).json({ error: 'New password must be different from the current one.' })

  await User.updateOne({ _id: req.userId }, { passwordHash: bcrypt.hashSync(newPassword, 10) })
  res.json({ ok: true })
})

// DELETE /api/auth/me  { password }  → permanently delete your account, saved cart and wishlist.
// Past orders are kept as shop records.
router.delete('/me', limiter, requireAuth, async (req, res) => {
  const user = await User.findById(req.userId)
  if (!user) return res.status(401).json({ error: 'Account no longer exists.' })
  if (!bcrypt.compareSync(String(req.body?.password ?? ''), user.passwordHash)) {
    return res.status(400).json({ error: 'Password is incorrect.' })
  }

  await Cart.deleteOne({ user: req.userId })
  await User.deleteOne({ _id: req.userId }) // the wishlist is stored on the user, so it goes too
  res.json({ ok: true })
})

export default router
