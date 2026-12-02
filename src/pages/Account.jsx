import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Account() {
  const { user, ready, openAuth, updateName, changePassword, deleteAccount } = useAuth()
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [nameMsg, setNameMsg] = useState({ type: '', text: '' })
  const [pw, setPw] = useState({ current: '', next: '' })
  const [pwMsg, setPwMsg] = useState({ type: '', text: '' })
  const [busy, setBusy] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [delPassword, setDelPassword] = useState('')
  const [delError, setDelError] = useState('')

  useEffect(() => {
    if (user) setName(user.name)
  }, [user])

  if (!ready) return <section className="account-page"><p className="no-results">Loading…</p></section>

  if (!user) {
    return (
      <section className="account-page">
        <h1>My Account</h1>
        <p className="no-results">Please log in to manage your account.</p>
        <button className="btn-outline dark center-btn" onClick={openAuth}>Log in</button>
      </section>
    )
  }

  const saveName = async (e) => {
    e.preventDefault()
    setNameMsg({ type: '', text: '' })
    setBusy('name')
    try {
      await updateName(name)
      setNameMsg({ type: 'ok', text: 'Saved.' })
    } catch (err) {
      setNameMsg({ type: 'error', text: err.message })
    } finally {
      setBusy('')
    }
  }

  const savePassword = async (e) => {
    e.preventDefault()
    setPwMsg({ type: '', text: '' })
    setBusy('pw')
    try {
      await changePassword(pw.current, pw.next)
      setPw({ current: '', next: '' })
      setPwMsg({ type: 'ok', text: 'Password changed.' })
    } catch (err) {
      setPwMsg({ type: 'error', text: err.message })
    } finally {
      setBusy('')
    }
  }

  const remove = async () => {
    setDelError('')
    setBusy('delete')
    try {
      await deleteAccount(delPassword)
      setConfirmOpen(false)
      navigate('/')
    } catch (err) {
      setDelError(err.message)
    } finally {
      setBusy('')
    }
  }

  return (
    <section className="account-page">
      <h1>My Account</h1>
      <p className="muted">{user.email}{user.role === 'admin' && ' · Admin'}</p>

      <form className="account-card" onSubmit={saveName}>
        <h2>Profile</h2>
        <label>
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} />
        </label>
        {nameMsg.text && <p className={nameMsg.type === 'ok' ? 'form-ok' : 'form-error'} role="status">{nameMsg.text}</p>}
        <button className="btn-solid" disabled={busy === 'name' || name.trim() === user.name}>
          {busy === 'name' ? 'Saving…' : 'Save name'}
        </button>
      </form>

      <form className="account-card" onSubmit={savePassword}>
        <h2>Change password</h2>
        <label>
          Current password
          <input type="password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} required autoComplete="current-password" />
        </label>
        <label>
          New password <small>(at least 8 characters)</small>
          <input type="password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} required minLength={8} autoComplete="new-password" />
        </label>
        {pwMsg.text && <p className={pwMsg.type === 'ok' ? 'form-ok' : 'form-error'} role="status">{pwMsg.text}</p>}
        <button className="btn-solid" disabled={busy === 'pw'}>{busy === 'pw' ? 'Saving…' : 'Change password'}</button>
      </form>

      <div className="account-card danger-zone">
        <h2>Delete account</h2>
        <p>This permanently deletes your account, saved cart and wishlist. Your past orders are kept as shop records. This can’t be undone.</p>
        <button className="btn-outline dark" onClick={() => { setDelPassword(''); setDelError(''); setConfirmOpen(true) }}>Delete my account</button>
      </div>

      {confirmOpen && (
        <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setConfirmOpen(false)}>
          <div className="modal confirm" role="alertdialog" aria-modal="true" aria-labelledby="del-title">
            <h3 id="del-title">Delete your account?</h3>
            <p>Enter your password to confirm.</p>
            <form onSubmit={(e) => { e.preventDefault(); remove() }}>
              <input type="password" value={delPassword} onChange={(e) => setDelPassword(e.target.value)} placeholder="Password" required autoFocus autoComplete="current-password" />
              {delError && <p className="form-error" role="alert">{delError}</p>}
              <div className="confirm-actions">
                <button type="button" className="btn-outline dark" onClick={() => setConfirmOpen(false)}>Cancel</button>
                <button className="btn-solid danger-btn" disabled={busy === 'delete'}>{busy === 'delete' ? 'Deleting…' : 'Delete account'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  )
}
