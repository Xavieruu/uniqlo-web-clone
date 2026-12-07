import { useEffect, useState } from 'react'
import { api } from '../utils/api'
import { useCart } from '../context/CartContext'

// Inline stock editor for one product row. Saves on Enter or when you click away.
export default function StockCell({ product, onChanged }) {
  const { showToast } = useCart()
  const [value, setValue] = useState(String(product.stock ?? 0))
  const [busy, setBusy] = useState(false)

  // Follow outside changes (for example after the list reloads)
  useEffect(() => {
    setValue(String(product.stock ?? 0))
  }, [product.stock])

  const save = async () => {
    const next = value.trim()
    if (next === String(product.stock)) return
    if (!/^\d+$/.test(next)) {
      setValue(String(product.stock))
      showToast('Stock must be a whole number, 0 or more')
      return
    }
    setBusy(true)
    try {
      const { product: updated } = await api(`/products/${product.id}/stock`, { method: 'PATCH', body: { stock: Number(next) } })
      onChanged(updated)
      showToast(`${product.name}: stock is now ${updated.stock}`)
    } catch (e) {
      setValue(String(product.stock))
      showToast(e.message)
    } finally {
      setBusy(false)
    }
  }

  const n = Number(product.stock ?? 0)
  return (
    <input
      className={`stock-input ${n === 0 ? 'out' : n <= 5 ? 'low' : ''}`}
      type="number"
      min="0"
      step="1"
      value={value}
      disabled={busy}
      aria-label={`Stock for ${product.name}`}
      onChange={(e) => setValue(e.target.value)}
      onBlur={save}
      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
    />
  )
}
