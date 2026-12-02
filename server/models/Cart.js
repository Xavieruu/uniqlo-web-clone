import mongoose from 'mongoose'

// One saved cart per user. Only the choices are stored (product, color, size, qty).
// Prices are always read from the products collection, never saved here.
const itemSchema = new mongoose.Schema(
  {
    productId: { type: Number, required: true },
    color: { type: String, required: true },
    size: { type: String, required: true },
    qty: { type: Number, required: true, min: 1, max: 20 },
  },
  { _id: false }
)

const cartSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    items: { type: [itemSchema], default: [] },
  },
  { timestamps: true, versionKey: false }
)

export const Cart = mongoose.models.Cart || mongoose.model('Cart', cartSchema)
