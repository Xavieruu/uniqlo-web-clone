import { Router } from 'express'
import { Product, toProductJSON } from '../models/Product.js'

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

router.get('/', async (req, res) => {
  const { filter, sort } = buildProductQuery(req.query)
  const products = await Product.find(filter).sort(sort).collation({ locale: 'en' }).lean()
  res.json({ products: products.map(toProductJSON) })
})

router.get('/:id', async (req, res) => {
  const id = Number(req.params.id)
  const product = Number.isInteger(id) ? await Product.findOne({ id }).lean() : null
  if (!product) return res.status(404).json({ error: 'Product not found.' })
  res.json({ product: toProductJSON(product) })
})

export default router
