import { Router } from 'express'
import { Order, toOrderJSON } from '../models/Order.js'
import { Product } from '../models/Product.js'
import { Cart } from '../models/Cart.js'
import { nextSeq } from '../models/Counter.js'
import { FREE_SHIPPING_THRESHOLD, SHIPPING_FEE } from '../db.js'
import { requireAuth } from '../auth.js'

const router = Router()
router.use(requireAuth)

// Prices are always read from the database — never trusted from the client.
// Returns { error } or { lines, subtotal, shipping, total }.
export function priceOrder(items, productsById) {
  if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
    return { error: 'Your cart is empty.' }
  }

  const lines = []
  for (const it of items) {
    const product = productsById.get(Number(it?.productId))
    if (!product) return { error: 'A product in your cart no longer exists.' }

    const qty = Number(it.qty)
    if (!Number.isInteger(qty) || qty < 1 || qty > 20) {
      return { error: `Invalid quantity for ${product.name}.` }
    }
    if (!product.colors.includes(it.color) || !product.sizes.includes(it.size)) {
      return { error: `Invalid color or size for ${product.name}.` }
    }
    lines.push({ product, color: it.color, size: it.size, qty })
  }

  const subtotal = lines.reduce((n, l) => n + l.product.price * l.qty, 0)
  const shipping = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE
  return { lines, subtotal, shipping, total: subtotal + shipping }
}

router.post('/', async (req, res) => {
  const items = req.body?.items
  const ids = Array.isArray(items)
    ? [...new Set(items.map((i) => Number(i?.productId)).filter(Number.isInteger))]
    : []
  const products = ids.length ? await Product.find({ id: { $in: ids } }).lean() : []

  const priced = priceOrder(items, new Map(products.map((p) => [p.id, p])))
  if (priced.error) return res.status(400).json({ error: priced.error })

  // Reserve stock. Each product is deducted with a single conditional update
  // ("only if enough is left"), so two people can't both buy the last item.
  const needed = new Map()
  for (const l of priced.lines) needed.set(l.product.id, (needed.get(l.product.id) ?? 0) + l.qty)
  const nameOf = new Map(priced.lines.map((l) => [l.product.id, l.product.name]))

  const reserved = []
  const release = () => Promise.all(reserved.map(([id, qty]) => Product.updateOne({ id }, { $inc: { stock: qty } })))
  for (const [id, qty] of needed) {
    const { matchedCount } = await Product.updateOne({ id, stock: { $gte: qty } }, { $inc: { stock: -qty } })
    if (matchedCount !== 1) {
      await release()
      const fresh = await Product.findOne({ id }).select('stock').lean()
      const left = fresh?.stock ?? 0
      return res.status(409).json({
        error: left > 0
          ? `Only ${left} of ${nameOf.get(id)} left. Please lower the quantity.`
          : `${nameOf.get(id)} is out of stock. Please remove it from your cart.`,
      })
    }
    reserved.push([id, qty])
  }

  let order
  try {
    order = await Order.create({
      orderNumber: await nextSeq('order'),
      user: req.userId,
      subtotal: priced.subtotal,
      shipping: priced.shipping,
      total: priced.total,
      items: priced.lines.map((l) => ({
        productId: l.product.id,
        name: l.product.name,
        category: l.product.category,
        color: l.color,
        size: l.size,
        price: l.product.price,
        qty: l.qty,
      })),
    })
  } catch (err) {
    await release() // the order failed, so give the stock back
    throw err
  }

  // The order is placed, so the saved cart is no longer needed
  await Cart.deleteOne({ user: req.userId })

  res.status(201).json({
    order: { id: order.orderNumber, subtotal: order.subtotal, shipping: order.shipping, total: order.total },
  })
})

router.get('/', async (req, res) => {
  const orders = await Order.find({ user: req.userId }).sort({ orderNumber: -1 }).lean()
  res.json({ orders: orders.map(toOrderJSON) })
})

export default router
