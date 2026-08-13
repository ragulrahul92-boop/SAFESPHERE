import { useState, useEffect } from 'react'
import AdminSidebar from '../components/AdminSidebar'
import AdminDashboard from '../pages/admin/AdminDashboard'
import Campaigns from '../pages/admin/Campaigns'
import CampaignResults from '../pages/admin/CampaignResults'
import TrainingAssignment from '../pages/admin/TrainingAssignment'
import UserManagement from '../pages/admin/UserManagement'
import AdminSettings from '../pages/admin/AdminSettings'
import NotificationCenter from '../components/NotificationCenter'
import { getStoredUser, getStoredToken } from '../lib/api'

export type AdminPage = 'dashboard' | 'campaigns' | 'campaign-results' | 'training' | 'users' | 'settings'

interface Props { onGoEmployee: () => void, onLogout: () => void }

export default function AdminPortal({ onGoEmployee, onLogout }: Props) {
  const [currentUser, setCurrentUser] = useState(() => getStoredUser())

  useEffect(() => {
    const handleUserUpdate = () => {
      setCurrentUser(getStoredUser())
    }
    window.addEventListener('phishguard:user_updated', handleUserUpdate)
    return () => window.removeEventListener('phishguard:user_updated', handleUserUpdate)
  }, [])

  const name = currentUser?.name || 'Ragul'
  const initials = name.split(' ').map(x => x[0]).join('').toUpperCase().substring(0, 2)
  const [page, setPage] = useState<AdminPage>('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(true)

  const renderPage = () => {
    switch (page) {
      case 'dashboard':      return <AdminDashboard />
      case 'users':          return <UserManagement />
      case 'campaigns':      return <Campaigns onViewResults={() => setPage('campaign-results')} />
      case 'campaign-results':return <CampaignResults />
      case 'training':       return <TrainingAssignment />
      case 'settings':       return <AdminSettings />
      default:               return <AdminDashboard />
    }
  }

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', background: 'var(--bg)' }}>
      <AdminSidebar
        page={page}
        onNavigate={setPage}
        open={sidebarOpen}
        onToggle={() => setSidebarOpen(o => !o)}
        onGoEmployee={onGoEmployee}
        onLogout={onLogout}
      />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>
        {/* Top bar */}
        <div style={{
          height: 56,
          background: 'var(--bg-card)',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          padding: '0 24px',
          flexShrink: 0,
          gap: 12,
        }}>
          <button
            onClick={() => setSidebarOpen(o => !o)}
            style={{ background: 'transparent', border: 'none', color: 'var(--text-2)', cursor: 'pointer', padding: 4, borderRadius: 6, display: 'flex' }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
            </svg>
          </button>
          <div style={{ flex: 1 }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <NotificationCenter />
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{
                width: 32, height: 32, borderRadius: '50%', background: 'var(--orange-light)',
                border: '1px solid rgba(217,119,6,0.3)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 15, fontWeight: 700, color: 'var(--orange)',
                overflow: 'hidden',
              }}>
                {currentUser?.profilePictureUrl ? (
                  <img src={currentUser.profilePictureUrl} alt={name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  initials
                )}
              </div>
              <div style={{ lineHeight: 1.2 }}>
                <div style={{ fontSize: 15.5, fontWeight: 600, color: 'var(--text)' }}>{name}</div>
                <div style={{ fontSize: 14, color: 'var(--text-3)' }}>Security Admin</div>
              </div>
            </div>
          </div>
        </div>
        <main style={{ flex: 1, overflowY: 'auto', padding: '28px' }}>
          {renderPage()}
        </main>
      </div>
    </div>
  )
}
