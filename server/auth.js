import jwt from 'jsonwebtoken'
import { User } from './models/User.js'

const isProd = process.env.NODE_ENV === 'production'
let SECRET = process.env.JWT_SECRET
if (!SECRET) {
  if (isProd) throw new Error('JWT_SECRET must be set in production')
  SECRET = 'dev-only-secret-change-me'
  console.warn('[auth] JWT_SECRET not set — using an insecure development secret.')
}

export const signToken = (user) => jwt.sign({ sub: String(user._id) }, SECRET, { expiresIn: '7d' })

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null
  if (!token) return res.status(401).json({ error: 'Please log in first.' })
  try {
    const payload = jwt.verify(token, SECRET)
    // Tokens issued by the old Postgres/SQLite versions had numeric ids — treat them as expired.
    if (typeof payload.sub !== 'string' || !/^[a-f0-9]{24}$/i.test(payload.sub)) {
      return res.status(401).json({ error: 'Session expired. Please log in again.' })
    }
    req.userId = payload.sub
    next()
  } catch {
    res.status(401).json({ error: 'Session expired. Please log in again.' })
  }
}

// Use after requireAuth. The role is read from the database on every request,
// so promoting or demoting someone takes effect immediately.
export async function requireAdmin(req, res, next) {
  const user = await User.findById(req.userId).select('role').lean()
  if (!user || user.role !== 'admin') return res.status(403).json({ error: 'Admins only.' })
  next()
}
