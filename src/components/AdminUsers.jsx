import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from '../utils/api'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import ConfirmDialog from './ConfirmDialog'

// Admin-only list of accounts. Customer accounts can be deleted; admins are protected.
export default function AdminUsers() {
  const { user: me } = useAuth()
  const { showToast } = useCart()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [deleting, setDeleting] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { users } = await api('/users')
      setUsers(users)
      setError('')
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? users.filter((u) => u.name.toLowerCase().includes(q) || u.email.includes(q)) : users
  }, [users, query])

  const confirmDelete = async () => {
    const target = deleting
    setDeleting(null)
    try {
      await api(`/users/${target.id}`, { method: 'DELETE' })
      showToast(`Deleted ${target.name}`)
      load()
    } catch (e) {
      showToast(e.message)
    }
  }

  return (
    <>
      <div className="admin-head">
        <div>
          <h1>Users</h1>
          <span className="muted">{loading ? 'Loading…' : `${visible.length} of ${users.length} accounts`}</span>
        </div>
        <div className="controls">
          <input type="search" placeholder="Search name or email…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search users" />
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
              <tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th><th></th></tr>
            </thead>
            <tbody>
              {visible.map((u) => {
                const protectedAccount = u.role === 'admin' || u.id === me?.id
                return (
                  <tr key={u.id}>
                    <td className="name">{u.name}{u.id === me?.id && <span className="muted"> (you)</span>}</td>
                    <td>{u.email}</td>
                    <td>{u.role}</td>
                    <td>{u.createdAt ? new Date(u.createdAt).toLocaleDateString('en-PH') : '—'}</td>
                    <td className="actions">
                      {protectedAccount ? (
                        <span className="muted">Protected</span>
                      ) : (
                        <button className="link-btn danger" onClick={() => setDeleting(u)}>Delete</button>
                      )}
                    </td>
                  </tr>
                )
              })}
              {!loading && visible.length === 0 && (
                <tr><td colSpan={5} className="empty">No users found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={!!deleting}
        title="Delete this user?"
        message={deleting ? `${deleting.name} (${deleting.email}) will be removed along with their saved cart and wishlist. Their past orders are kept. This can’t be undone.` : ''}
        confirmLabel="Delete"
        onCancel={() => setDeleting(null)}
        onConfirm={confirmDelete}
      />
    </>
  )
}
