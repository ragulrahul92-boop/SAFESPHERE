import { useState, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import {
  getStoredUser,
  fetchProfile,
  updateProfile,
  uploadProfilePicture,
  deleteProfilePictureApi,
  UserData
} from '../../lib/api'

export default function Profile() {
  const { t } = useTranslation()
  const fileInputRef = useRef<HTMLInputElement>(null)
  
  const [currentUser, setCurrentUser] = useState<UserData | null>(() => getStoredUser())
  const [editing, setEditing] = useState(false)
  const [changingPw, setChangingPw] = useState(false)
  const [name, setName]       = useState(currentUser?.name || 'Alex Carter')
  const [email, setEmail]     = useState(currentUser?.email || 'alex.carter@acme-corp.com')
  const [dept, setDept]       = useState(currentUser?.department || 'Finance')
  const [phone, setPhone]     = useState(currentUser?.phone || '+1 (555) 842-3901')
  const [pw, setPw]           = useState({ current: '', next: '', confirm: '' })
  const [saved, setSaved]     = useState(false)
  const [error, setError]     = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)

  // Image preview state
  const [previewFile, setPreviewFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl]   = useState<string | null>(null)

  useEffect(() => {
    fetchProfile()
      .then(res => {
        setName(res.name)
        setEmail(res.email)
        if (res.department) setDept(res.department)
        if (res.phone) setPhone(res.phone)
        setCurrentUser(res)
      })
      .catch(err => console.warn('Could not fetch user profile details:', err))

    const handleUserUpdate = () => {
      const updated = getStoredUser()
      if (updated) setCurrentUser(updated)
    }
    window.addEventListener('phishguard:user_updated', handleUserUpdate)
    return () => window.removeEventListener('phishguard:user_updated', handleUserUpdate)
  }, [])

  const save = () => {
    setError(null)
    updateProfile(name, email, dept, phone)
      .then(res => {
        setSaved(true)
        setEditing(false)
        setName(res.name)
        setEmail(res.email)
        if (res.department) setDept(res.department)
        if (res.phone) setPhone(res.phone)
        setCurrentUser(res)
        setTimeout(() => setSaved(false), 2500)
      })
      .catch(err => {
        setError(err.message || 'Failed to update profile details')
      })
  }

  const getInitials = (n: string) => {
    if (!n) return '?'
    return n.split(' ').map(x => x[0]).join('').toUpperCase().substring(0, 2)
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null)
    const file = e.target.files?.[0]
    if (!file) return

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']
    if (!allowedTypes.includes(file.type.toLowerCase())) {
      setError('Invalid file type. Only JPG, PNG, and WEBP images are allowed.')
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('File size exceeds maximum limit of 5 MB.')
      return
    }

    setPreviewFile(file)
    setPreviewUrl(URL.createObjectURL(file))
  }

  const handleSavePicture = async () => {
    if (!previewFile) return
    setUploading(true)
    setError(null)
    try {
      const res = await uploadProfilePicture(previewFile)
      setSaved(true)
      if (res.user) {
        setCurrentUser(res.user)
      }
      setPreviewFile(null)
      setPreviewUrl(null)
      setTimeout(() => setSaved(false), 2500)
    } catch (err: any) {
      setError(err.message || 'Failed to upload profile picture')
    } finally {
      setUploading(false)
    }
  }

  const handleDeletePicture = async () => {
    if (!confirm('Are you sure you want to remove your profile picture?')) return
    setUploading(true)
    setError(null)
    try {
      const res = await deleteProfilePictureApi()
      if (res.user) {
        setCurrentUser(res.user)
      }
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
    } catch (err: any) {
      setError(err.message || 'Failed to remove profile picture')
    } finally {
      setUploading(false)
    }
  }

  const employeeId = currentUser ? `EMP-${20410 + (typeof currentUser.id === 'number' ? currentUser.id : 8)}` : 'EMP-20418'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 800 }}>
      <div>
        <h1 style={{ fontSize: 20, fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.02em' }}>{t('profile.title')}</h1>
        <p style={{ fontSize: 15.5, color: 'var(--text-3)', marginTop: 4 }}>{t('profile.subtitle')}</p>
      </div>

      {saved && (
        <div style={{ padding: '10px 16px', background: 'var(--green-light)', border: '1px solid rgba(22,163,74,0.3)', borderRadius: 8, fontSize: 15.5, color: 'var(--green)', fontWeight: 500 }}>
          ✓ Profile updated successfully
        </div>
      )}

      {error && (
        <div style={{ padding: '10px 16px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 8, fontSize: 15.5, color: 'var(--red)', fontWeight: 500 }}>
          ⚠ {error}
        </div>
      )}

      {/* Hidden file input */}
      <input
        type="file"
        ref={fileInputRef}
        accept="image/jpeg,image/png,image/webp"
        style={{ display: 'none' }}
        onChange={handleFileChange}
      />

      {/* Avatar + info */}
      <div className="card" style={{ padding: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 24, paddingBottom: 24, borderBottom: '1px solid var(--border)' }}>
          <div style={{ position: 'relative' }}>
            <div style={{
              width: 76, height: 76, borderRadius: '50%',
              background: 'var(--blue-light)',
              border: '2px solid var(--border)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 24, fontWeight: 800, color: 'var(--blue)', letterSpacing: '-0.02em',
              overflow: 'hidden',
              cursor: 'pointer'
            }} onClick={() => fileInputRef.current?.click()}>
              {currentUser?.profilePictureUrl ? (
                <img src={currentUser.profilePictureUrl} alt={name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                getInitials(name)
              )}
            </div>
            <button
              onClick={() => fileInputRef.current?.click()}
              title="Upload Profile Picture"
              style={{
                position: 'absolute', bottom: 0, right: 0,
                width: 26, height: 26, borderRadius: '50%',
                background: 'var(--blue)', border: '2px solid var(--bg-card)',
                cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 2px 4px rgba(0,0,0,0.3)'
              }}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2.2">
                <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/>
              </svg>
            </button>
          </div>
          <div>
            <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.01em' }}>{name}</div>
            <div style={{ fontSize: 15.5, color: 'var(--text-3)', marginTop: 2 }}>{email}</div>
            <div style={{ display: 'flex', gap: 8, marginTop: 8, alignItems: 'center' }}>
              <span className="badge badge-blue">{dept}</span>
              <span className="badge badge-gray">{currentUser?.role === 'ADMIN' ? 'Admin' : 'Employee'}</span>
              {currentUser?.profilePictureUrl && (
                <button
                  className="btn-secondary"
                  style={{ fontSize: 14, padding: '3px 8px', color: 'var(--red)', borderColor: 'rgba(239,68,68,0.3)' }}
                  onClick={handleDeletePicture}
                  disabled={uploading}>
                  Remove Picture
                </button>
              )}
            </div>
          </div>
          <div style={{ marginLeft: 'auto' }}>
            {editing
              ? <div style={{ display: 'flex', gap: 8 }}>
                  <button className="btn-secondary" style={{ fontSize: 15 }} onClick={() => setEditing(false)}>Cancel</button>
                  <button className="btn-primary" style={{ fontSize: 15 }} onClick={save}>Save Changes</button>
                </div>
              : <button className="btn-secondary" style={{ fontSize: 15 }} onClick={() => setEditing(true)}>Edit Profile</button>
            }
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          {[
            { label: 'Full Name',        val: name,   set: setName,  type: 'text' },
            { label: 'Email Address',    val: email,  set: setEmail, type: 'email' },
            { label: 'Department',       val: dept,   set: setDept,  type: 'text' },
            { label: 'Phone Number',     val: phone,  set: setPhone, type: 'tel' },
          ].map(f => (
            <div key={f.label}>
              <label className="field-label">{f.label}</label>
              {editing
                ? <input className="field-input" type={f.type} value={f.val} onChange={e => f.set(e.target.value)} />
                : <div style={{ fontSize: 15.5, color: 'var(--text)', padding: '9px 0', borderBottom: '1px solid var(--border)' }}>{f.val}</div>
              }
            </div>
          ))}
        </div>
      </div>

      {/* Image Preview Modal */}
      {previewUrl && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(2,6,23,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 24 }}>
          <div className="card" style={{ width: '100%', maxWidth: 420, padding: 28, textAlign: 'center' }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text)', marginBottom: 16 }}>Preview Profile Picture</h3>
            <div style={{ width: 140, height: 140, borderRadius: '50%', margin: '0 auto 20px', overflow: 'hidden', border: '3px solid var(--blue)' }}>
              <img src={previewUrl} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
            <div style={{ fontSize: 15, color: 'var(--text-3)', marginBottom: 20 }}>
              {previewFile?.name} ({(previewFile!.size / 1024).toFixed(1)} KB)
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
              <button className="btn-secondary" onClick={() => { setPreviewFile(null); setPreviewUrl(null); }} disabled={uploading}>
                Cancel
              </button>
              <button className="btn-primary" onClick={handleSavePicture} disabled={uploading}>
                {uploading ? 'Uploading...' : 'Save Profile Picture'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Account info */}
      <div className="card" style={{ padding: 20 }}>
        <div className="section-title" style={{ marginBottom: 16 }}>Account Information</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
          {[
            { label: 'Employee ID',    value: employeeId },
            { label: 'Role',           value: currentUser?.role === 'ADMIN' ? 'Administrator' : 'Standard Employee' },
            { label: 'Account Status', value: 'Active' },
            { label: 'Member Since',   value: 'January 14, 2023' },
            { label: 'Last Login',     value: 'Today, 8:42 AM' },
            { label: 'MFA Status',     value: 'Enabled (Authenticator App)' },
          ].map(item => (
            <div key={item.label} style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 8, padding: '12px 14px' }}>
              <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>{item.label}</div>
              <div style={{ fontSize: 15.5, fontWeight: 500, color: item.value === 'Active' ? 'var(--green)' : 'var(--text)' }}>{item.value}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Change password */}
      <div className="card" style={{ padding: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: changingPw ? 16 : 0 }}>
          <div>
            <div className="section-title">Change Password</div>
            <div className="section-sub">Use a strong, unique password for this account</div>
          </div>
          <button className="btn-secondary" style={{ fontSize: 15 }} onClick={() => setChangingPw(p => !p)}>
            {changingPw ? 'Cancel' : 'Change Password'}
          </button>
        </div>
        {changingPw && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {[
              { label: 'Current Password', key: 'current' as const },
              { label: 'New Password',     key: 'next' as const },
              { label: 'Confirm New Password', key: 'confirm' as const },
            ].map(f => (
              <div key={f.key}>
                <label className="field-label">{f.label}</label>
                <input className="field-input" type="password" value={pw[f.key]} onChange={e => setPw(p => ({ ...p, [f.key]: e.target.value }))} />
              </div>
            ))}
            <div>
              <button className="btn-primary" style={{ fontSize: 15 }}>Update Password</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
