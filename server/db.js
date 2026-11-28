import mongoose from 'mongoose'
import { PRODUCTS } from './seedData.js'
import { Product } from './models/Product.js'
import { User } from './models/User.js'
import { Order } from './models/Order.js'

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
  await Promise.all([Product.init(), User.init(), Order.init()])

  if ((await Product.countDocuments()) === 0) {
    await Product.insertMany(PRODUCTS)
    console.log(`[db] Seeded ${PRODUCTS.length} products`)
  }
}
