import { useTranslation } from 'react-i18next'
import type { AdminPage } from '../portals/AdminPortal'

interface Props {
  page: AdminPage
  onNavigate: (p: AdminPage) => void
  open: boolean
  onToggle: () => void
  onLogout: () => void
}

export default function AdminSidebar({ page, onNavigate, open, onLogout }: Props) {
  const { t } = useTranslation()
  const w = open ? 240 : 60

  const navItems: { id: AdminPage; labelKey: string; icon: React.ReactNode }[] = [
    {
      id: 'dashboard', labelKey: 'nav.dashboard',
      icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>,
    },
    {
      id: 'campaigns', labelKey: 'nav.campaignManagement',
      icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>,
    },
    {
      id: 'campaign-results', labelKey: 'nav.campaignResults',
      icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>,
    },
    {
      id: 'training', labelKey: 'nav.trainingAssignment',
      icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75"><path d="M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2z"/><path d="M22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z"/></svg>,
    },
    {
      id: 'users', labelKey: 'nav.userManagement',
      icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>,
    },
    {
      id: 'settings', labelKey: 'nav.settings',
      icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg>,
    },
  ]

  return (
    <div style={{
      width: w, minWidth: w,
      background: 'var(--bg-alt)',
      borderRight: '1px solid var(--border)',
      display: 'flex', flexDirection: 'column',
      transition: 'width 0.2s ease, min-width 0.2s ease',
      overflow: 'hidden', flexShrink: 0,
    }}>
      {/* Brand */}
      <div style={{ height: 56, display: 'flex', alignItems: 'center', padding: open ? '0 16px' : '0 12px', borderBottom: '1px solid var(--border)', gap: 10, flexShrink: 0 }}>
        <div style={{ width: 30, height: 30, flexShrink: 0, background: 'var(--orange)', borderRadius: 7, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path d="M12 2L4 6v6c0 5.5 3.8 10.7 8 12 4.2-1.3 8-6.5 8-12V6L12 2z" fill="white"/>
          </svg>
        </div>
        {open && (
          <div>
            <div style={{ fontSize: 15.5, fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.02em' }}>SAFESPHERE</div>
            <div style={{ fontSize: 13.5, color: 'var(--orange)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Admin Portal</div>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '12px 8px', overflowY: 'auto' }}>
        {navItems.map(item => {
          const translatedLabel = t(item.labelKey)
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`nav-item ${page === item.id ? 'active' : ''}`}
              style={{ justifyContent: open ? 'flex-start' : 'center', marginBottom: 2 }}
              title={!open ? translatedLabel : undefined}
            >
              <span style={{ flexShrink: 0, display: 'flex' }}>{item.icon}</span>
              {open && <span>{translatedLabel}</span>}
            </button>
          )
        })}
      </nav>

      {/* Logout */}
      <div style={{ padding: '8px 8px 12px', borderTop: '1px solid var(--border)' }}>
        <button
          onClick={onLogout}
          className="nav-item danger"
          style={{ justifyContent: open ? 'flex-start' : 'center' }}
          title={!open ? t('auth.logout') : undefined}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
            <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
          </svg>
          {open && <span>{t('auth.logout')}</span>}
        </button>
      </div>
    </div>
  )
}
