import { Router } from 'express'
import { Cart } from '../models/Cart.js'
import { Product, toProductJSON } from '../models/Product.js'
import { User } from '../models/User.js'
import { requireAuth, requireAdmin } from '../auth.js'

const router = Router()
router.use(requireAuth)

const MAX_LINES = 50
const MAX_QTY = 20

// Keeps only valid lines (known product, valid color/size, whole qty), merges duplicates
// and caps quantities. Stale or invalid lines are dropped instead of failing the whole save.
export function cleanCart(items, productsById) {
  const merged = new Map()
  for (const it of items) {
    const product = productsById.get(Number(it?.productId))
    const qty = Number(it?.qty)
    const color = String(it?.color ?? '')
    const size = String(it?.size ?? '')
    if (!product || !Number.isInteger(qty) || qty < 1) continue
    if (!product.colors.includes(color) || !product.sizes.includes(size)) continue

    const key = `${product.id}|${color}|${size}`
    const prev = merged.get(key)
    merged.set(key, { productId: product.id, color, size, qty: Math.min(MAX_QTY, (prev?.qty ?? 0) + qty) })
  }
  return [...merged.values()].slice(0, MAX_LINES)
}

const productMap = async (ids) => {
  const products = ids.length ? await Product.find({ id: { $in: ids } }).lean() : []
  return new Map(products.map((p) => [p.id, p]))
}

// ---------- Admin: every user's saved cart ----------
// GET /api/cart/all   (declared first so "all" is never treated as an id)
router.get('/all', requireAdmin, async (_req, res) => {
  const carts = (await Cart.find().sort({ updatedAt: -1 }).limit(200).lean()).filter((c) => c.items.length > 0)

  const users = carts.length ? await User.find({ _id: { $in: carts.map((c) => c.user) } }).select('name email').lean() : []
  const userById = new Map(users.map((u) => [String(u._id), u]))
  const ids = [...new Set(carts.flatMap((c) => c.items.map((i) => i.productId)))]
  const products = await productMap(ids)

  res.json({
    carts: carts.map((c) => {
      const owner = userById.get(String(c.user))
      const items = c.items.map((i) => {
        const p = products.get(i.productId)
        return { productId: i.productId, name: p?.name ?? 'Deleted product', color: i.color, size: i.size, qty: i.qty, price: p?.price ?? 0 }
      })
      return {
        userId: String(c.user),
        name: owner?.name ?? 'Unknown user',
        email: owner?.email ?? '',
        updatedAt: c.updatedAt,
        itemCount: items.reduce((n, i) => n + i.qty, 0),
        total: items.reduce((n, i) => n + i.qty * i.price, 0),
        items,
      }
    }),
  })
})

// ---------- Your own cart ----------

// GET /api/cart → your saved cart, with current product details
router.get('/', async (req, res) => {
  const cart = await Cart.findOne({ user: req.userId }).lean()
  const lines = cart?.items ?? []
  const products = await productMap([...new Set(lines.map((i) => i.productId))])

  const items = lines
    .filter((i) => products.has(i.productId))
    .map((i) => ({ productId: i.productId, color: i.color, size: i.size, qty: i.qty, product: toProductJSON(products.get(i.productId)) }))
  res.json({ items, updatedAt: cart?.updatedAt ?? null })
})

// PUT /api/cart  { items: [{ productId, color, size, qty }] }  → replaces your saved cart
router.put('/', async (req, res) => {
  const items = req.body?.items
  if (!Array.isArray(items) || items.length > 100) {
    return res.status(400).json({ error: 'items must be an array (max 100 lines).' })
  }

  const ids = [...new Set(items.map((i) => Number(i?.productId)).filter(Number.isInteger))]
  const clean = cleanCart(items, await productMap(ids))

  const cart = await Cart.findOneAndUpdate(
    { user: req.userId },
    { items: clean },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  ).lean()
  res.json({ items: cart.items, updatedAt: cart.updatedAt })
})

// Finds one line of your saved cart from { productId, color, size }
const findLine = (cart, { productId, color, size }) =>
  cart?.items.findIndex((i) => i.productId === Number(productId) && i.color === String(color ?? '') && i.size === String(size ?? '')) ?? -1

// PATCH /api/cart/items  { productId, color, size, qty }  → change the quantity of one line (1–20)
router.patch('/items', async (req, res) => {
  const qty = Number(req.body?.qty)
  if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) {
    return res.status(400).json({ error: `Quantity must be a whole number from 1 to ${MAX_QTY}.` })
  }
  const cart = await Cart.findOne({ user: req.userId }).lean()
  const at = findLine(cart, req.body ?? {})
  if (at < 0) return res.status(404).json({ error: 'That item is not in your cart.' })

  const items = cart.items.map((i, n) => (n === at ? { ...i, qty } : i))
  const saved = await Cart.findOneAndUpdate({ user: req.userId }, { items }, { new: true }).lean()
  res.json({ items: saved.items, updatedAt: saved.updatedAt })
})

// DELETE /api/cart/items?productId=1&color=Black&size=M  → remove one line from your cart
router.delete('/items', async (req, res) => {
  const cart = await Cart.findOne({ user: req.userId }).lean()
  const at = findLine(cart, req.query)
  if (at < 0) return res.status(404).json({ error: 'That item is not in your cart.' })

  const items = cart.items.filter((_, n) => n !== at)
  const saved = await Cart.findOneAndUpdate({ user: req.userId }, { items }, { new: true }).lean()
  res.json({ items: saved.items, updatedAt: saved.updatedAt })
})

// DELETE /api/cart → empties your saved cart
router.delete('/', async (req, res) => {
  await Cart.deleteOne({ user: req.userId })
  res.json({ ok: true })
})

export default router
