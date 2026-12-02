import { useCallback, useEffect, useState } from 'react'
import { api } from '../utils/api'
import { formatPrice } from '../data/products'

const REFRESH_MS = 5000

// Admin-only, read-only view of every user's saved cart. Refreshes itself every few seconds.
export default function AdminCarts() {
  const [carts, setCarts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updated, setUpdated] = useState(null)

  const load = useCallback(async () => {
    try {
      const { carts } = await api('/cart/all')
      setCarts(carts)
      setError('')
      setUpdated(new Date())
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
    const timer = setInterval(load, REFRESH_MS)
    return () => clearInterval(timer)
  }, [load])

  return (
    <>
      <div className="admin-head">
        <div>
          <h1>Saved Carts</h1>
          <span className="muted">
            {loading ? 'Loading…' : `${carts.length} active cart${carts.length === 1 ? '' : 's'}`}
            {updated && ` · auto-refreshing, last checked ${updated.toLocaleTimeString('en-PH')}`}
          </span>
        </div>
        <button className="btn-outline dark" onClick={load}>Refresh now</button>
      </div>

      {error && <p className="no-results">{error}</p>}

      {!error && (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Items</th>
                <th>Qty</th>
                <th>Total</th>
                <th>Last change</th>
              </tr>
            </thead>
            <tbody>
              {carts.map((c) => (
                <tr key={c.userId}>
                  <td>
                    <div className="name">{c.name}</div>
                    <div className="muted">{c.email}</div>
                  </td>
                  <td>
                    <ul className="cart-lines">
                      {c.items.map((i) => (
                        <li key={`${i.productId}-${i.color}-${i.size}`}>
                          {i.qty}× {i.name} <span className="muted">({i.color}, {i.size})</span>
                        </li>
                      ))}
                    </ul>
                  </td>
                  <td>{c.itemCount}</td>
                  <td>{formatPrice(c.total)}</td>
                  <td>{new Date(c.updatedAt).toLocaleString('en-PH')}</td>
                </tr>
              ))}
              {!loading && carts.length === 0 && (
                <tr><td colSpan={5} className="empty">No one has items in their cart right now.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
