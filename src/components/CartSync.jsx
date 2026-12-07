import { useEffect, useRef } from 'react'
import { api } from '../utils/api'
import { withImage } from '../data/products'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'

const MAX_QTY = 20
const SAVE_DELAY_MS = 800

// Turns a line from GET /api/cart into the shape the cart uses in the browser
const fromServer = ({ productId, color, size, qty, product }) => {
  const p = withImage(product)
  return { key: `${productId}-${color}-${size}`, id: p.id, name: p.name, price: p.price, img: p.img, stock: p.stock, color, size, qty }
}

// Same item in both carts → keep the larger quantity (so logging in again never doubles it)
const mergeCarts = (server, local) => {
  const byKey = new Map(server.map((i) => [i.key, i]))
  for (const i of local) {
    const have = byKey.get(i.key)
    byKey.set(i.key, have ? { ...have, qty: Math.min(MAX_QTY, Math.max(have.qty, i.qty)) } : i)
  }
  return [...byKey.values()]
}

// Invisible component: keeps the logged-in user's cart saved in MongoDB.
//  1. On login → load the saved cart, merge it with the browser cart.
//  2. After that → save the cart shortly after every change.
// Guests (not logged in) keep using localStorage only.
export default function CartSync() {
  const { user } = useAuth()
  const { items, replaceItems } = useCart()
  const userId = user?.id ?? null

  const itemsRef = useRef(items)
  itemsRef.current = items
  const syncedFor = useRef(null) // id of the user whose saved cart has been loaded

  useEffect(() => {
    syncedFor.current = null
    if (!userId) return
    let cancelled = false

    api('/cart')
      .then(({ items: saved }) => {
        if (cancelled) return
        replaceItems(mergeCarts(saved.map(fromServer), itemsRef.current))
        syncedFor.current = userId
      })
      .catch(() => {
        /* server unreachable: keep working locally, nothing is lost */
      })

    return () => {
      cancelled = true
    }
  }, [userId, replaceItems])

  useEffect(() => {
    if (!userId || syncedFor.current !== userId) return
    const timer = setTimeout(() => {
      api('/cart', {
        method: 'PUT',
        body: { items: items.map((i) => ({ productId: i.id, color: i.color, size: i.size, qty: i.qty })) },
      }).catch(() => {})
    }, SAVE_DELAY_MS)
    return () => clearTimeout(timer)
  }, [items, userId])

  return null
}
