import { Router } from 'express'
import { User, toUserJSON } from '../models/User.js'
import { Cart } from '../models/Cart.js'
import { requireAuth, requireAdmin } from '../auth.js'

const router = Router()
router.use(requireAuth, requireAdmin)

const OBJECT_ID = /^[a-f0-9]{24}$/i

// GET /api/users → every account (never includes password hashes)
router.get('/', async (_req, res) => {
  const users = await User.find().select('name email role createdAt').sort({ createdAt: -1 }).limit(500).lean()
  res.json({ users: users.map((u) => ({ ...toUserJSON(u), createdAt: u.createdAt })) })
})

// DELETE /api/users/:id → remove a customer account.
// Their saved cart and wishlist go with it; past orders are kept as shop records.
// Admins can't be removed here (and nobody can delete themselves from this endpoint —
// use DELETE /api/auth/me for that), so the shop can never be left without an admin.
router.delete('/:id', async (req, res) => {
  const id = String(req.params.id)
  if (!OBJECT_ID.test(id)) return res.status(404).json({ error: 'User not found.' })
  if (id === req.userId) {
    return res.status(400).json({ error: 'You cannot delete your own account here. Use your Account page instead.' })
  }

  const target = await User.findById(id).select('role email').lean()
  if (!target) return res.status(404).json({ error: 'User not found.' })
  if (target.role === 'admin') {
    return res.status(403).json({ error: 'Admin accounts cannot be deleted here.' })
  }

  await Cart.deleteOne({ user: id })
  await User.deleteOne({ _id: id })
  res.json({ ok: true, id })
})

export default router
