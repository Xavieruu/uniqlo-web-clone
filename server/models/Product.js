import mongoose from 'mongoose'

export const DEFAULT_STOCK = 50

// `id` is a small numeric id (1, 2, 3...) that the frontend uses in the cart and wishlist.
const productSchema = new mongoose.Schema(
  {
    id: { type: Number, required: true, unique: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, required: true, index: true },
    price: { type: Number, required: true, min: 0 },
    genders: { type: [String], required: true },
    colors: { type: [String], required: true },
    sizes: { type: [String], required: true },
    stock: { type: Number, default: DEFAULT_STOCK, min: 0 },
  },
  { versionKey: false }
)

export const Product = mongoose.models.Product || mongoose.model('Product', productSchema)

export const toProductJSON = (p) => ({
  id: p.id,
  name: p.name,
  category: p.category,
  price: p.price,
  genders: p.genders,
  colors: p.colors,
  sizes: p.sizes,
  stock: p.stock ?? 0,
})
