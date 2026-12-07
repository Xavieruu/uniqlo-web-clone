import { Router } from 'express'
import { Product, toProductJSON } from '../models/Product.js'
import { User } from '../models/User.js'
import { nextSeq } from '../models/Counter.js'
import { requireAuth, requireAdmin } from '../auth.js'
import { validateProduct, parseStock, MAX_STOCK } from '../productRules.js'

const router = Router()

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const SORTS = {
  low: { price: 1, id: 1 },
  high: { price: -1, id: 1 },
  name: { name: 1 },
}

// GET /api/products?gender=Women&category=down&q=jacket&sort=low|high|name
export function buildProductQuery({ gender, category, q, sort }) {
  const filter = {}
  if (gender) filter.genders = String(gender) // matches if the array contains this value
  if (category) filter.category = String(category)
  if (q && String(q).trim()) filter.name = new RegExp(escapeRegex(String(q).trim()), 'i')
  return { filter, sort: SORTS[sort] || { id: 1 } }
}

const parseId = (raw) => {
  const id = Number(raw)
  return Number.isInteger(id) ? id : null
}

// ---------- Read (public) ----------

router.get('/', async (req, res) => {
  const { filter, sort } = buildProductQuery(req.query)
  const products = await Product.find(filter).sort(sort).collation({ locale: 'en' }).lean()
  res.json({ products: products.map(toProductJSON) })
})

router.get('/:id', async (req, res) => {
  const id = parseId(req.params.id)
  const product = id === null ? null : await Product.findOne({ id }).lean()
  if (!product) return res.status(404).json({ error: 'Product not found.' })
  res.json({ product: toProductJSON(product) })
})

// ---------- Create / Update / Delete (admin only) ----------

// POST /api/products  { name, category, price, genders[], colors[], sizes[]? }
router.post('/', requireAuth, requireAdmin, async (req, res) => {
  const { error, value } = validateProduct(req.body)
  if (error) return res.status(400).json({ error })

  try {
    const product = await Product.create({ id: await nextSeq('product'), ...value })
    res.status(201).json({ product: toProductJSON(product) })
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: 'Product id conflict. Please try again.' })
    throw err
  }
})

// PUT /api/products/:id  (send the full product, same fields as POST)
router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = parseId(req.params.id)
  if (id === null) return res.status(404).json({ error: 'Product not found.' })

  const { error, value } = validateProduct(req.body)
  if (error) return res.status(400).json({ error })

  const product = await Product.findOneAndUpdate({ id }, value, { new: true, runValidators: true }).lean()
  if (!product) return res.status(404).json({ error: 'Product not found.' })
  res.json({ product: toProductJSON(product) })
})

// PATCH /api/products/:id/stock  { stock }  → set the number of items in stock
router.patch('/:id/stock', requireAuth, requireAdmin, async (req, res) => {
  const id = parseId(req.params.id)
  if (id === null) return res.status(404).json({ error: 'Product not found.' })

  const stock = parseStock(req.body?.stock)
  if (stock === null) return res.status(400).json({ error: `Stock must be a whole number from 0 to ${MAX_STOCK.toLocaleString('en-US')}.` })

  const product = await Product.findOneAndUpdate({ id }, { stock }, { new: true }).lean()
  if (!product) return res.status(404).json({ error: 'Product not found.' })
  res.json({ product: toProductJSON(product) })
})

// DELETE /api/products/:id
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = parseId(req.params.id)
  const product = id === null ? null : await Product.findOneAndDelete({ id }).lean()
  if (!product) return res.status(404).json({ error: 'Product not found.' })

  // Remove it from everyone's wishlist. Past orders keep their own snapshot of the item.
  await User.updateMany({ wishlist: id }, { $pull: { wishlist: id } })
  res.json({ ok: true, id })
})

export default router
