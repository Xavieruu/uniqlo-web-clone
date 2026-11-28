import mongoose from 'mongoose'

// Order items are embedded inside the order document (a snapshot of what was bought).
const itemSchema = new mongoose.Schema({
  productId: { type: Number, required: true },
  name: { type: String, required: true },
  category: { type: String, required: true },
  color: { type: String, required: true },
  size: { type: String, required: true },
  price: { type: Number, required: true },
  qty: { type: Number, required: true, min: 1 },
})

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: Number, required: true, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    subtotal: { type: Number, required: true },
    shipping: { type: Number, required: true },
    total: { type: Number, required: true },
    status: { type: String, default: 'placed' },
    items: { type: [itemSchema], required: true },
  },
  { timestamps: true, versionKey: false }
)

export const Order = mongoose.models.Order || mongoose.model('Order', orderSchema)

// Keeps the same response shape the frontend already uses.
export const toOrderJSON = (o) => ({
  id: o.orderNumber,
  subtotal: o.subtotal,
  shipping: o.shipping,
  total: o.total,
  status: o.status,
  created_at: o.createdAt,
  items: o.items.map((i) => ({
    id: String(i._id),
    product_id: i.productId,
    name: i.name,
    category: i.category,
    color: i.color,
    size: i.size,
    price: i.price,
    qty: i.qty,
  })),
})
