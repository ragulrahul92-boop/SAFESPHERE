import { useEffect, useState, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import {
  fetchNotifications,
  markNotificationRead,
  deleteNotificationApi,
  sendTestNotificationEmail,
  triggerWeeklySummaryReport,
  type NotificationItem
} from '../lib/api'

function timeAgo(iso: string): string {
  if (!iso) return 'just now'
  const diffMs = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diffMs / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

export default function NotificationCenter() {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [loading, setLoading] = useState(false)
  const [actionMsg, setActionMsg] = useState<string>('')
  const menuRef = useRef<HTMLDivElement>(null)

  const loadNotifs = async () => {
    setLoading(true)
    try {
      const data = await fetchNotifications()
      if (Array.isArray(data)) {
        setNotifications(data)
      }
    } catch (e) {
      console.warn('Could not load notifications:', e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadNotifs()
    // Poll for new notifications every 15 seconds
    const interval = setInterval(loadNotifs, 15000)
    return () => clearInterval(interval)
  }, [])

  // Close menu on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const unreadCount = notifications.filter(n => !n.read).length

  const handleMarkRead = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      await markNotificationRead(id)
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n))
    } catch (err) {
      console.error('Failed to mark read:', err)
    }
  }

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      await deleteNotificationApi(id)
      setNotifications(prev => prev.filter(n => n.id !== id))
    } catch (err) {
      console.error('Failed to delete notification:', err)
    }
  }

  const handleTestEmail = async () => {
    setActionMsg('Sending test email…')
    try {
      const res = await sendTestNotificationEmail()
      setActionMsg(res.message)
      setTimeout(() => setActionMsg(''), 4000)
    } catch (err) {
      setActionMsg('Failed to send test email.')
      setTimeout(() => setActionMsg(''), 4000)
    }
  }

  const handleWeeklySummary = async () => {
    setActionMsg('Generating weekly summary report…')
    try {
      const res = await triggerWeeklySummaryReport()
      setActionMsg(res.message)
      loadNotifs()
      setTimeout(() => setActionMsg(''), 4000)
    } catch (err) {
      setActionMsg('Failed to trigger summary report.')
      setTimeout(() => setActionMsg(''), 4000)
    }
  }

  return (
    <div ref={menuRef} style={{ position: 'relative' }}>
      {/* Bell Button with Unread Badge */}
      <button
        type="button"
        onClick={() => {
          setOpen(o => !o)
          if (!open) loadNotifs()
        }}
        style={{
          background: 'transparent',
          border: 'none',
          color: 'var(--text-2)',
          cursor: 'pointer',
          padding: 6,
          borderRadius: 8,
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transition: 'color 0.15s, background 0.15s',
        }}
        title="Notification Center"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>

        {unreadCount > 0 && (
          <span style={{
            position: 'absolute',
            top: 2,
            right: 2,
            background: 'var(--red)',
            color: '#fff',
            fontSize: 13.5,
            fontWeight: 800,
            width: 16,
            height: 16,
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 8px rgba(220,38,38,0.6)',
          }}>
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Notification Popover Drawer */}
      {open && (
        <div style={{
          position: 'absolute',
          top: 42,
          right: 0,
          width: 360,
          maxHeight: 480,
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          borderRadius: 12,
          boxShadow: 'var(--shadow-md)',
          zIndex: 1000,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          animation: 'fadeIn 0.15s ease-out',
        }}>
          {/* Popover Header */}
          <div style={{
            padding: '12px 16px',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'var(--bg-alt)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--text)' }}>{t('notifications.title')}</span>
              {unreadCount > 0 && (
                <span className="badge badge-red" style={{ fontSize: 13.5 }}>{unreadCount} new</span>
              )}
            </div>
            <button
              onClick={() => setOpen(false)}
              style={{ background: 'transparent', border: 'none', color: 'var(--text-3)', fontSize: 16, cursor: 'pointer' }}
            >
              ✕
            </button>
          </div>

          {actionMsg && (
            <div style={{ padding: '8px 14px', background: 'var(--blue-light)', color: 'var(--blue)', fontSize: 14.5, fontWeight: 600 }}>
              {actionMsg}
            </div>
          )}

          {/* Popover List */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '6px 0' }}>
            {loading && notifications.length === 0 ? (
              <div style={{ padding: 20, textAlign: 'center', fontSize: 15, color: 'var(--text-3)' }}>
                Loading notifications…
              </div>
            ) : notifications.length === 0 ? (
              <div style={{ padding: 30, textAlign: 'center' }}>
                <div style={{ fontSize: 24, marginBottom: 6 }}>🔔</div>
                <div style={{ fontSize: 15.5, fontWeight: 600, color: 'var(--text-2)' }}>{t('notifications.noNotifications')}</div>
              </div>
            ) : (
              notifications.map(n => {
                const icon = n.type === 'THREAT_ALERT' ? '🚨' : n.type === 'TRAINING_REMINDER' ? '💡' : n.type === 'WEEKLY_SUMMARY' ? '📊' : '🔔'
                const isPhish = n.riskLevel === 'PHISHING' || n.riskLevel === 'HIGH' || n.riskLevel === 'CRITICAL'

                return (
                  <div
                    key={n.id}
                    style={{
                      padding: '10px 14px',
                      borderBottom: '1px solid rgba(45,63,85,0.4)',
                      background: n.read ? 'transparent' : 'rgba(37,99,235,0.06)',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 10,
                      transition: 'background 0.1s',
                    }}
                  >
                    <span style={{ fontSize: 16, flexShrink: 0, marginTop: 2 }}>{icon}</span>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                        <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--text)' }}>{n.title}</span>
                        <span style={{ fontSize: 13.5, color: 'var(--text-3)', flexShrink: 0 }}>{timeAgo(n.createdAt)}</span>
                      </div>

                      <p style={{ fontSize: 14.5, color: 'var(--text-2)', marginTop: 2, lineHeight: 1.4, wordBreak: 'break-word' }}>
                        {n.message}
                      </p>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 }}>
                        {n.riskLevel && (
                          <span className={`badge ${isPhish ? 'badge-red' : 'badge-green'}`} style={{ fontSize: 13.5 }}>
                            {n.riskLevel} {n.riskScore ? `(${n.riskScore}/100)` : ''}
                          </span>
                        )}

                        <div style={{ flex: 1 }} />

                        {!n.read && (
                          <button
                            onClick={e => handleMarkRead(n.id, e)}
                            style={{ background: 'transparent', border: 'none', color: 'var(--blue)', fontSize: 14, fontWeight: 600, cursor: 'pointer' }}
                          >
                            {t('notifications.markRead')}
                          </button>
                        )}

                        <button
                          onClick={e => handleDelete(n.id, e)}
                          style={{ background: 'transparent', border: 'none', color: 'var(--text-3)', fontSize: 14, cursor: 'pointer' }}
                        >
                          {t('notifications.delete')}
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })
            )}
          </div>

          {/* Popover Footer Actions */}
          <div style={{
            padding: '10px 14px',
            borderTop: '1px solid var(--border)',
            background: 'var(--bg-alt)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
          }}>
            <button
              onClick={handleTestEmail}
              style={{
                fontSize: 14, fontWeight: 600, color: 'var(--blue)',
                background: 'var(--blue-light)', border: '1px solid rgba(37,99,235,0.25)',
                padding: '5px 10px', borderRadius: 6, cursor: 'pointer'
              }}
            >
              ✉️ {t('notifications.sendTestEmail')}
            </button>

            <button
              onClick={handleWeeklySummary}
              style={{
                fontSize: 14, fontWeight: 600, color: 'var(--text-2)',
                background: 'transparent', border: '1px solid var(--border)',
                padding: '5px 10px', borderRadius: 6, cursor: 'pointer'
              }}
            >
              📊 {t('notifications.triggerSummary')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
