import { useState, useEffect } from 'react'
import {
  fetchUsers,
  createUser,
  updateUser,
  updateUserStatus,
  UserData,
} from '../../lib/api'

export default function UserManagement() {
  const [users, setUsers] = useState<UserData[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [search, setSearch] = useState('')
  const [deptFilter, setDeptFilter] = useState('All')

  // Modal States
  const [showAdd, setShowAdd] = useState(false)
  const [editingUser, setEditingUser] = useState<UserData | null>(null)

  // Form State
  const [formData, setFormData] = useState<{
    name: string
    email: string
    department: string
    role: string
    riskLevel: string
    mfaEnabled: boolean
    status: string
  }>({
    name: '',
    email: '',
    department: 'IT Security',
    role: 'Employee',
    riskLevel: 'Low',
    mfaEnabled: true,
    status: 'Active',
  })

  const loadUsers = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchUsers()
      setUsers(data || [])
    } catch (err: any) {
      console.error('Failed to load users:', err)
      setError('Unable to load users')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadUsers()
  }, [])

  const depts = ['All', ...Array.from(new Set(users.map(u => u.department || 'General').filter(Boolean)))]

  const filtered = users.filter(u => {
    const nameStr = (u.name || '').toLowerCase()
    const emailStr = (u.email || '').toLowerCase()
    const matchSearch = nameStr.includes(search.toLowerCase()) || emailStr.includes(search.toLowerCase())
    const matchDept = deptFilter === 'All' || (u.department || 'General') === deptFilter
    return matchSearch && matchDept
  })

  const handleAddUser = async () => {
    if (!formData.name || !formData.email) return
    try {
      await createUser({
        name: formData.name,
        email: formData.email,
        department: formData.department,
        role: formData.role.toUpperCase(),
        riskLevel: formData.riskLevel,
        mfaEnabled: formData.mfaEnabled,
        status: formData.status,
      })
      setShowAdd(false)
      setFormData({
        name: '',
        email: '',
        department: 'IT Security',
        role: 'Employee',
        riskLevel: 'Low',
        mfaEnabled: true,
        status: 'Active',
      })
      await loadUsers()
    } catch (err: any) {
      alert(err.message || 'Failed to create user')
    }
  }

  const handleEditUser = async () => {
    if (!editingUser || !editingUser.id) return
    try {
      await updateUser(editingUser.id, {
        name: formData.name,
        email: formData.email,
        department: formData.department,
        role: formData.role.toUpperCase(),
        riskLevel: formData.riskLevel,
        mfaEnabled: formData.mfaEnabled,
        status: formData.status,
      })
      setEditingUser(null)
      await loadUsers()
    } catch (err: any) {
      alert(err.message || 'Failed to update user')
    }
  }

  const handleToggleStatus = async (user: UserData) => {
    if (!user.id) return
    const newStatus = (user.status === 'Active' || user.status === 'ACTIVE') ? 'Suspended' : 'Active'
    try {
      await updateUserStatus(user.id, newStatus)
      await loadUsers()
    } catch (err: any) {
      alert(err.message || 'Failed to update user status')
    }
  }

  const openEditModal = (user: UserData) => {
    setEditingUser(user)
    setFormData({
      name: user.name || '',
      email: user.email || '',
      department: user.department || 'Finance',
      role: (user.role || 'Employee').replace('ROLE_', ''),
      riskLevel: user.riskLevel || 'Low',
      mfaEnabled: !!user.mfaEnabled,
      status: user.status || 'Active',
    })
  }

  // Dynamic Statistics computed directly from MongoDB data
  const totalUsersCount = users.length
  const activeCount = users.filter(u => u.status === 'Active' || u.status === 'ACTIVE').length
  const mfaOffCount = users.filter(u => !u.mfaEnabled).length
  const highRiskCount = users.filter(u => u.riskLevel === 'High' || u.riskLevel === 'HIGH').length
  const suspendedCount = users.filter(u => u.status === 'Suspended' || u.status === 'SUSPENDED').length

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.02em' }}>User Management</h1>
          <p style={{ fontSize: 15.5, color: 'var(--text-3)', marginTop: 4 }}>
            {totalUsersCount} users · {activeCount} active
          </p>
        </div>
        <button className="btn-primary" onClick={() => {
          setFormData({
            name: '',
            email: '',
            department: 'IT Security',
            role: 'Employee',
            riskLevel: 'Low',
            mfaEnabled: true,
            status: 'Active',
          })
          setShowAdd(true)
        }}>
          + Add User
        </button>
      </div>

      {/* Dynamic Statistics & Filters */}
      <div className="card" style={{ padding: '14px 20px', display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <input
          className="field-input"
          placeholder="Search by name or email…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ maxWidth: 280 }}
        />
        <select className="field-select" value={deptFilter} onChange={e => setDeptFilter(e.target.value)} style={{ maxWidth: 180 }}>
          {depts.map(d => <option key={d}>{d}</option>)}
        </select>
        <div style={{ flex: 1 }} />
        <div style={{ display: 'flex', gap: 14, fontSize: 15, color: 'var(--text-3)' }}>
          <span>MFA off: <strong style={{ color: 'var(--red)' }}>{mfaOffCount}</strong></span>
          <span>High risk: <strong style={{ color: 'var(--red)' }}>{highRiskCount}</strong></span>
          <span>Suspended: <strong style={{ color: 'var(--orange)' }}>{suspendedCount}</strong></span>
        </div>
      </div>

      {/* Main Table / State Displays */}
      <div className="card" style={{ padding: '0 0 4px' }}>
        {loading ? (
          <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-3)', fontSize: 16 }}>
            Loading users from database...
          </div>
        ) : error ? (
          <div style={{ padding: '40px', textAlign: 'center', color: 'var(--red)', fontSize: 16 }}>
            {error}
          </div>
        ) : users.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-3)', fontSize: 16 }}>
            No users found
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="table-base">
            <thead>
              <tr>
                <th>User</th>
                <th>Department</th>
                <th>Role</th>
                <th>Risk</th>
                <th>MFA</th>
                <th>Status</th>
                <th>Last Login</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => {
                const isAdmin = (u.role || '').toUpperCase().includes('ADMIN')
                const isSuspended = (u.status || '').toUpperCase() === 'SUSPENDED'
                const initials = (u.name || 'User').split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()

                return (
                  <tr key={u.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                        <div style={{
                          width: 30, height: 30, borderRadius: '50%', flexShrink: 0,
                          background: isAdmin ? 'var(--orange-light)' : 'var(--blue-light)',
                          border: `1px solid ${isAdmin ? 'rgba(217,119,6,0.25)' : 'rgba(37,99,235,0.2)'}`,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: 14, fontWeight: 700, color: isAdmin ? 'var(--orange)' : 'var(--blue)',
                        }}>
                          {initials}
                        </div>
                        <div>
                          <div style={{ fontSize: 15.5, fontWeight: 600, color: 'var(--text)' }}>{u.name}</div>
                          <div style={{ fontSize: 14, color: 'var(--text-3)', fontFamily: 'monospace' }}>{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td><span className="badge badge-gray">{u.department || 'General'}</span></td>
                    <td><span className={`badge badge-${isAdmin ? 'orange' : 'blue'}`}>{isAdmin ? 'Admin' : 'Employee'}</span></td>
                    <td>
                      <span className={`badge badge-${(u.riskLevel || 'Low').toUpperCase() === 'HIGH' ? 'red' : (u.riskLevel || 'Low').toUpperCase() === 'MEDIUM' ? 'orange' : 'green'}`}>
                        {u.riskLevel || 'Low'}
                      </span>
                    </td>
                    <td>
                      <span className={`badge badge-${u.mfaEnabled ? 'green' : 'red'}`}>
                        {u.mfaEnabled ? 'Enabled' : 'Disabled'}
                      </span>
                    </td>
                    <td>
                      <span className={`badge badge-${isSuspended ? 'gray' : 'green'}`}>
                        {isSuspended ? 'Suspended' : 'Active'}
                      </span>
                    </td>
                    <td style={{ color: 'var(--text-3)', fontSize: 15 }}>{u.lastLogin || 'Never'}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          style={{ fontSize: 15, color: 'var(--blue)', background: 'transparent', border: 'none', cursor: 'pointer' }}
                          onClick={() => openEditModal(u)}
                        >
                          Edit
                        </button>
                        <button
                          style={{ fontSize: 15, color: isSuspended ? 'var(--green)' : 'var(--orange)', background: 'transparent', border: 'none', cursor: 'pointer' }}
                          onClick={() => handleToggleStatus(u)}
                        >
                          {isSuspended ? 'Reinstate' : 'Suspend'}
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          </div>
        )}

        {!loading && !error && users.length > 0 && filtered.length === 0 && (
          <div style={{ padding: '28px', textAlign: 'center', color: 'var(--text-3)', fontSize: 15.5 }}>
            No users match your search.
          </div>
        )}
      </div>

      {/* Add / Edit User Modal */}
      {(showAdd || editingUser) && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(2,6,23,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 24 }}>
          <div className="card" style={{ width: '100%', maxWidth: 440, padding: 28 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 22 }}>
              <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text)' }}>
                {editingUser ? 'Edit User' : 'Add New User'}
              </h2>
              <button
                onClick={() => { setShowAdd(false); setEditingUser(null) }}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-3)', cursor: 'pointer', fontSize: 20 }}
              >
                ×
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label className="field-label">Full Name</label>
                <input
                  className="field-input"
                  type="text"
                  placeholder="Naresh Test User"
                  value={formData.name}
                  onChange={e => setFormData(p => ({ ...p, name: e.target.value }))}
                />
              </div>

              <div>
                <label className="field-label">Email Address</label>
                <input
                  className="field-input"
                  type="email"
                  placeholder="naresh.test@example.com"
                  value={formData.email}
                  onChange={e => setFormData(p => ({ ...p, email: e.target.value }))}
                />
              </div>

              <div>
                <label className="field-label">Department</label>
                <input
                  className="field-input"
                  type="text"
                  placeholder="IT Security"
                  value={formData.department}
                  onChange={e => setFormData(p => ({ ...p, department: e.target.value }))}
                />
              </div>

              <div style={{ display: 'flex', gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <label className="field-label">Role</label>
                  <select
                    className="field-select"
                    value={formData.role}
                    onChange={e => setFormData(p => ({ ...p, role: e.target.value }))}
                  >
                    <option value="Employee">Employee</option>
                    <option value="Admin">Admin</option>
                  </select>
                </div>

                <div style={{ flex: 1 }}>
                  <label className="field-label">Risk Level</label>
                  <select
                    className="field-select"
                    value={formData.riskLevel}
                    onChange={e => setFormData(p => ({ ...p, riskLevel: e.target.value }))}
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <label className="field-label">MFA Status</label>
                  <select
                    className="field-select"
                    value={formData.mfaEnabled ? 'Enabled' : 'Disabled'}
                    onChange={e => setFormData(p => ({ ...p, mfaEnabled: e.target.value === 'Enabled' }))}
                  >
                    <option value="Enabled">Enabled</option>
                    <option value="Disabled">Disabled</option>
                  </select>
                </div>

                <div style={{ flex: 1 }}>
                  <label className="field-label">Status</label>
                  <select
                    className="field-select"
                    value={formData.status}
                    onChange={e => setFormData(p => ({ ...p, status: e.target.value }))}
                  >
                    <option value="Active">Active</option>
                    <option value="Suspended">Suspended</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', paddingTop: 10 }}>
                <button
                  className="btn-secondary"
                  onClick={() => { setShowAdd(false); setEditingUser(null) }}
                >
                  Cancel
                </button>
                <button
                  className="btn-primary"
                  onClick={editingUser ? handleEditUser : handleAddUser}
                >
                  {editingUser ? 'Save Changes' : 'Add User'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
