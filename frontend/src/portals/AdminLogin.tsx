import { useState } from 'react'
import { loginUser, ApiError } from '../lib/api'

interface Props { onLogin: () => void; onBack: () => void }

export default function AdminLogin({ onLogin, onBack }: Props) {
  const [email, setEmail]   = useState('')
  const [pw, setPw]         = useState('')
  const [error, setError]   = useState('')
  const [loading, setLoad]  = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !pw) { setError('Please enter your credentials.'); return }
    setLoad(true); setError('')
    try {
      // Admins authenticate through the same auth-service /api/auth/login
      // endpoint as employees. The auth-service default-assigns the
      // EMPLOYEE role at registration; promote an account to ADMIN
      // directly in the phishguard_auth.users table to grant it access
      // to this portal (see README > Authentication flow).
      await loginUser(email.trim(), pw)
      onLogin()
    } catch (err) {
      if (err instanceof ApiError && (err.status === 403 || err.message?.toLowerCase().includes('suspended'))) {
        setError('Your account has been suspended. Please contact your administrator.')
      } else {
        setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.')
      }
    } finally {
      setLoad(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh', background: 'var(--bg)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 24,
    }}>
      {/* Card */}
      <div style={{ width: '100%', maxWidth: 420 }}>

        {/* Brand */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{
            width: 48, height: 48, background: 'var(--blue)', borderRadius: 12,
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: 14,
          }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M12 2L4 6v6c0 5.5 3.8 10.7 8 12 4.2-1.3 8-6.5 8-12V6L12 2z" fill="white"/>
              <path d="M9 12l2 2 4-4" stroke="#2563EB" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <div style={{ fontSize: 22, fontWeight: 900, color: 'var(--text)', letterSpacing: '-0.03em' }}>SAFESPHERE</div>
          <div style={{ fontSize: 15.5, color: 'var(--text-3)', marginTop: 4 }}>Administrator Portal</div>
        </div>

        <div className="card" style={{ padding: 28 }}>
          <h1 style={{ fontSize: 17, fontWeight: 700, color: 'var(--text)', marginBottom: 4 }}>Sign in to Admin Portal</h1>
          <p style={{ fontSize: 15.5, color: 'var(--text-3)', marginBottom: 24 }}>Restricted access — authorized administrators only</p>

          {error && (
            <div style={{ padding: '10px 14px', background: 'var(--red-light)', border: '1px solid rgba(220,38,38,0.3)', borderRadius: 8, fontSize: 15.5, color: 'var(--red)', marginBottom: 16 }}>
              {error}
            </div>
          )}

          <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label className="field-label">Admin Email</label>
              <input
                className="field-input"
                type="email"
                placeholder="admin@acme-corp.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                autoComplete="email"
              />
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <label className="field-label" style={{ margin: 0 }}>Password</label>
                <span style={{ fontSize: 15, color: 'var(--blue)', cursor: 'pointer' }}>Forgot password?</span>
              </div>
              <input
                className="field-input"
                type="password"
                placeholder="••••••••••••"
                value={pw}
                onChange={e => setPw(e.target.value)}
                autoComplete="current-password"
              />
            </div>

            <button
              type="submit"
              className="btn-primary"
              disabled={loading}
              style={{ width: '100%', padding: '11px', fontSize: 16, marginTop: 4 }}
            >
              {loading ? 'Authenticating…' : 'Sign In'}
            </button>
          </form>

          <div style={{ marginTop: 20, paddingTop: 20, borderTop: '1px solid var(--border)', textAlign: 'center' }}>
            <div style={{ fontSize: 15, color: 'var(--text-3)', marginBottom: 8 }}>Not an administrator?</div>
            <button onClick={onBack} className="btn-secondary" style={{ fontSize: 15, width: '100%' }}>
              ← Return to Employee Portal
            </button>
          </div>
        </div>

        <div style={{ textAlign: 'center', marginTop: 20, fontSize: 14, color: 'var(--text-3)' }}>
          All access attempts are logged and monitored · SAFESPHERE v2.4.1
        </div>
      </div>
    </div>
  )
}
