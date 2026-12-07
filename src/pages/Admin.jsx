import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from '../utils/api'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { CATEGORIES, COLORS, formatPrice, withImage } from '../data/products'
import ProductFormModal from '../components/ProductFormModal'
import ConfirmDialog from '../components/ConfirmDialog'
import AdminCarts from '../components/AdminCarts'
import AdminUsers from '../components/AdminUsers'
import StockCell from '../components/StockCell'

const categoryLabel = (id) => CATEGORIES.find((c) => c.id === id)?.label ?? id

export default function Admin() {
  const { user, ready, openAuth } = useAuth()
  const { showToast } = useCart()
  const isAdmin = user?.role === 'admin'

  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState(undefined) // undefined = closed, null = new, object = edit
  const [deleting, setDeleting] = useState(null)
  const [tab, setTab] = useState('products')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { products } = await api('/products')
      setProducts(products.map(withImage))
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (isAdmin) load()
  }, [isAdmin, load])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? products.filter((p) => p.name.toLowerCase().includes(q) || String(p.id) === q) : products
  }, [products, query])

  const onSaved = (product, wasEdit) => {
    setEditing(undefined)
    showToast(wasEdit ? `Updated “${product.name}”` : `Added “${product.name}”`)
    load()
  }

  const confirmDelete = async () => {
    const target = deleting
    setDeleting(null)
    try {
      await api(`/products/${target.id}`, { method: 'DELETE' })
      showToast(`Deleted “${target.name}”`)
      load()
    } catch (e) {
      showToast(e.message)
    }
  }

  if (!ready) return <section className="admin"><p className="no-results">Loading…</p></section>

  if (!user) {
    return (
      <section className="admin">
        <h1>Admin</h1>
        <p className="no-results">Please log in with an admin account.</p>
        <button className="btn-outline dark" onClick={openAuth}>Log in</button>
      </section>
    )
  }

  if (!isAdmin) {
    return (
      <section className="admin">
        <h1>Admin</h1>
        <p className="no-results">This page is for admins only. Your account doesn’t have admin access.</p>
      </section>
    )
  }

  return (
    <section className="admin">
      <div className="admin-tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'products'} className={tab === 'products' ? 'on' : ''} onClick={() => setTab('products')}>Products</button>
        <button role="tab" aria-selected={tab === 'carts'} className={tab === 'carts' ? 'on' : ''} onClick={() => setTab('carts')}>Carts</button>
        <button role="tab" aria-selected={tab === 'users'} className={tab === 'users' ? 'on' : ''} onClick={() => setTab('users')}>Users</button>
      </div>

      {tab === 'carts' ? <AdminCarts /> : tab === 'users' ? <AdminUsers /> : (
      <>
      <div className="admin-head">
        <div>
          <h1>Manage Products</h1>
          <span className="muted">{loading ? 'Loading…' : `${visible.length} of ${products.length} products`}</span>
        </div>
        <div className="controls">
          <input
            type="search"
            placeholder="Search name or ID…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search products"
          />
          <button className="btn-solid add-btn" onClick={() => setEditing(null)}>+ Add product</button>
        </div>
      </div>

      {error && (
        <div className="no-results">
          <p>{error}</p>
          <button className="btn-outline dark" onClick={load}>Try again</button>
        </div>
      )}

      {!error && (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th></th>
                <th>ID</th>
                <th>Name</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>For</th>
                <th>Colors</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {visible.map((p) => (
                <tr key={p.id}>
                  <td><img src={p.img} alt="" /></td>
                  <td>{p.id}</td>
                  <td className="name">{p.name}</td>
                  <td>{categoryLabel(p.category)}</td>
                  <td>{formatPrice(p.price)}</td>
                  <td>
                    <StockCell
                      product={p}
                      onChanged={(u) => setProducts((list) => list.map((x) => (x.id === u.id ? { ...x, stock: u.stock } : x)))}
                    />
                  </td>
                  <td>{p.genders.join(', ')}</td>
                  <td>
                    <span className="dots">
                      {p.colors.map((c) => <i key={c} title={c} style={{ background: COLORS[c] }} />)}
                    </span>
                  </td>
                  <td className="actions">
                    <button className="link-btn" onClick={() => setEditing(p)}>Edit</button>
                    <button className="link-btn danger" onClick={() => setDeleting(p)}>Delete</button>
                  </td>
                </tr>
              ))}
              {!loading && visible.length === 0 && (
                <tr><td colSpan={9} className="empty">No products found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {editing !== undefined && (
        <ProductFormModal product={editing} onClose={() => setEditing(undefined)} onSaved={onSaved} />
      )}

      <ConfirmDialog
        open={!!deleting}
        title="Delete this product?"
        message={deleting ? `“${deleting.name}” will be removed from the store and from everyone’s wishlist. Past orders are not affected.` : ''}
        confirmLabel="Delete"
        onCancel={() => setDeleting(null)}
        onConfirm={confirmDelete}
      />
      </>
      )}
    </section>
  )
}
