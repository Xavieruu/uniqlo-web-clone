import mongoose from 'mongoose'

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
})
