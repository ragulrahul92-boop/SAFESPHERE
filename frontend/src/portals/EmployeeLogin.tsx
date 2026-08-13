import { useState } from 'react'
import { loginUser, registerUser, ApiError } from '../lib/api'

interface Props { onLogin: () => void; onGoAdmin: () => void }

export default function EmployeeLogin({ onLogin, onGoAdmin }: Props) {
  const [mode, setMode]     = useState<'login' | 'register'>('login')
  const [name, setName]     = useState('')
  const [email, setEmail]   = useState('')
  const [pw, setPw]         = useState('')
  const [error, setError]   = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoad]  = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(''); setSuccess('')

    if (mode === 'register' && !name.trim()) { setError('Please enter your full name.'); return }
    if (!email || !pw) { setError('Please enter your credentials.'); return }

    setLoad(true)
    try {
      if (mode === 'register') {
        await registerUser(name.trim(), email.trim(), pw)
        setSuccess('Account created. You can now sign in.')
        setMode('login')
        setPw('')
      } else {
        await loginUser(email.trim(), pw)
        onLogin()
      }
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
      <div style={{ width: '100%', maxWidth: 420 }}>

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
          <div style={{ fontSize: 15.5, color: 'var(--text-3)', marginTop: 4 }}>Employee Portal</div>
        </div>

        <div className="card" style={{ padding: 28 }}>
          <h1 style={{ fontSize: 17, fontWeight: 700, color: 'var(--text)', marginBottom: 4 }}>
            {mode === 'login' ? 'Sign in to your account' : 'Create your account'}
          </h1>
          <p style={{ fontSize: 15.5, color: 'var(--text-3)', marginBottom: 24 }}>
            {mode === 'login' ? 'Access your phishing detection dashboard' : 'Register to start scanning URLs and emails'}
          </p>

          {error && (
            <div style={{ padding: '10px 14px', background: 'var(--red-light)', border: '1px solid rgba(220,38,38,0.3)', borderRadius: 8, fontSize: 15.5, color: 'var(--red)', marginBottom: 16 }}>
              {error}
            </div>
          )}
          {success && (
            <div style={{ padding: '10px 14px', background: 'var(--green-light, rgba(22,163,74,0.1))', border: '1px solid rgba(22,163,74,0.3)', borderRadius: 8, fontSize: 15.5, color: 'var(--green)', marginBottom: 16 }}>
              {success}
            </div>
          )}

          <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {mode === 'register' && (
              <div>
                <label className="field-label">Full Name</label>
                <input
                  className="field-input"
                  type="text"
                  placeholder="Alex Carter"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  autoComplete="name"
                />
              </div>
            )}
            <div>
              <label className="field-label">Email</label>
              <input
                className="field-input"
                type="email"
                placeholder="you@acme-corp.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                autoComplete="email"
              />
            </div>
            <div>
              <label className="field-label">Password</label>
              <input
                className="field-input"
                type="password"
                placeholder="••••••••••••"
                value={pw}
                onChange={e => setPw(e.target.value)}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              />
            </div>

            <button
              type="submit"
              className="btn-primary"
              disabled={loading}
              style={{ width: '100%', padding: '11px', fontSize: 16, marginTop: 4 }}
            >
              {loading ? (mode === 'login' ? 'Signing in…' : 'Creating account…') : (mode === 'login' ? 'Sign In' : 'Create Account')}
            </button>
          </form>

          <div style={{ marginTop: 20, paddingTop: 20, borderTop: '1px solid var(--border)', textAlign: 'center' }}>
            <div style={{ fontSize: 15, color: 'var(--text-3)', marginBottom: 8 }}>
              {mode === 'login' ? "Don't have an account?" : 'Already have an account?'}
            </div>
            <button
              onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); setSuccess('') }}
              className="btn-secondary"
              style={{ fontSize: 15, width: '100%' }}
              type="button"
            >
              {mode === 'login' ? 'Create an account' : '← Back to sign in'}
            </button>
          </div>
        </div>

        <div style={{ textAlign: 'center', marginTop: 20 }}>
          <button onClick={onGoAdmin} style={{ background: 'transparent', border: 'none', fontSize: 14, color: 'var(--text-3)', cursor: 'pointer' }}>
            Administrator? Sign in here
          </button>
        </div>
      </div>
    </div>
  )
}
