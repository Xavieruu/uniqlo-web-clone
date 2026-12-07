import { useEffect, useState } from 'react'
import { api } from '../utils/api'
import { CATEGORIES, GENDERS, COLORS } from '../data/products'

const toggle = (list, value) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value])

// Add (product = null) or edit (product = existing) form.
export default function ProductFormModal({ product, onClose, onSaved }) {
  const editing = !!product
  const [form, setForm] = useState({
    name: product?.name ?? '',
    category: product?.category ?? CATEGORIES[0].id,
    price: product?.price ?? '',
    genders: product?.genders ?? [],
    colors: product?.colors ?? [],
    sizes: product?.sizes?.join(', ') ?? '',
    stock: product?.stock ?? 50,
  })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (form.genders.length === 0) return setError('Pick at least one gender.')
    if (form.colors.length === 0) return setError('Pick at least one color.')

    setBusy(true)
    try {
      const body = {
        name: form.name,
        category: form.category,
        price: Number(form.price),
        stock: Number(form.stock),
        genders: form.genders,
        colors: form.colors,
        // Leave empty to use the standard sizes for the chosen genders
        sizes: form.sizes.split(',').map((s) => s.trim()).filter(Boolean),
      }
      const data = editing
        ? await api(`/products/${product.id}`, { method: 'PUT', body })
        : await api('/products', { method: 'POST', body })
      onSaved(data.product, editing)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal product-form" role="dialog" aria-modal="true" aria-label={editing ? 'Edit product' : 'Add product'}>
        <button className="icon-btn modal-close" onClick={onClose} aria-label="Close">✕</button>
        <h3>{editing ? `Edit product #${product.id}` : 'Add product'}</h3>

        <form onSubmit={submit}>
          <label>
            Name
            <input value={form.name} onChange={set('name')} required maxLength={100} autoFocus />
          </label>

          <div className="form-row">
            <label>
              Category
              <select value={form.category} onChange={set('category')}>
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
            </label>
            <label>
              Price (₱)
              <input type="number" min="0" step="1" value={form.price} onChange={set('price')} required />
            </label>
          </div>

          <label>
            Stock <small>(items available to buy)</small>
            <input type="number" min="0" step="1" value={form.stock} onChange={set('stock')} required />
          </label>

          <fieldset>
            <legend>Gender</legend>
            <div className="chips">
              {GENDERS.map((g) => (
                <label key={g} className={`chip ${form.genders.includes(g) ? 'on' : ''}`}>
                  <input
                    type="checkbox"
                    checked={form.genders.includes(g)}
                    onChange={() => setForm((f) => ({ ...f, genders: toggle(f.genders, g) }))}
                  />
                  {g}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend>Colors</legend>
            <div className="chips">
              {Object.keys(COLORS).map((c) => (
                <label key={c} className={`chip ${form.colors.includes(c) ? 'on' : ''}`}>
                  <input
                    type="checkbox"
                    checked={form.colors.includes(c)}
                    onChange={() => setForm((f) => ({ ...f, colors: toggle(f.colors, c) }))}
                  />
                  <i style={{ background: COLORS[c] }} />
                  {c}
                </label>
              ))}
            </div>
          </fieldset>

          <label>
            Sizes <small>(comma-separated, optional)</small>
            <input value={form.sizes} onChange={set('sizes')} placeholder="Leave empty for standard sizes, e.g. XS, S, M, L, XL" />
          </label>

          {error && <p className="form-error" role="alert">{error}</p>}

          <div className="confirm-actions">
            <button type="button" className="btn-outline dark" onClick={onClose}>Cancel</button>
            <button className="btn-solid" disabled={busy}>
              {busy ? 'Saving…' : editing ? 'Save changes' : 'Add product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
