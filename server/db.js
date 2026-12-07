import mongoose from 'mongoose'
import { PRODUCTS } from './seedData.js'
import { Product, DEFAULT_STOCK } from './models/Product.js'
import { User } from './models/User.js'
import { Order } from './models/Order.js'
import { Counter } from './models/Counter.js'
import { Cart } from './models/Cart.js'

export const FREE_SHIPPING_THRESHOLD = 3000
export const SHIPPING_FEE = 150

mongoose.set('strictQuery', true)

// Connects to MongoDB (Atlas or local) and seeds the catalog on first run.
export async function initDb() {
  const uri = process.env.MONGODB_URI
  if (!uri) {
    console.error(
      '\n[db] MONGODB_URI is not set.\n' +
        '     Copy .env.example to .env and paste your MongoDB Atlas connection string.\n'
    )
    process.exit(1)
  }

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 })
  console.log(`[db] Connected to MongoDB (database: ${mongoose.connection.name})`)

  // Make sure unique indexes (like email) exist before accepting requests
  await Promise.all([Product.init(), User.init(), Order.init(), Cart.init()])

  if ((await Product.countDocuments()) === 0) {
    await Product.insertMany(PRODUCTS)
    console.log(`[db] Seeded ${PRODUCTS.length} products`)
  }

  // Products created before stock tracking existed get a starting stock
  const { modifiedCount } = await Product.updateMany({ stock: { $exists: false } }, { $set: { stock: DEFAULT_STOCK } })
  if (modifiedCount) console.log(`[db] Added stock (${DEFAULT_STOCK}) to ${modifiedCount} existing products`)

  // New products get ids after the highest existing one
  const top = await Product.findOne().sort({ id: -1 }).select('id').lean()
  await Counter.updateOne({ _id: 'product' }, { $max: { seq: top?.id ?? 0 } }, { upsert: true })

  // If ADMIN_EMAIL is set and that account already exists, make sure it is an admin
  const adminEmail = String(process.env.ADMIN_EMAIL ?? '').trim().toLowerCase()
  if (adminEmail) {
    const { matchedCount } = await User.updateOne({ email: adminEmail }, { role: 'admin' })
    console.log(
      matchedCount
        ? `[db] Admin: ${adminEmail}`
        : `[db] ADMIN_EMAIL is ${adminEmail} — register that account to become admin`
    )
  }
}
