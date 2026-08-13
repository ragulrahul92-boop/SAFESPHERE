import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  fetchUserSettings,
  saveUserSettings,
  resetUserSettings,
  changeUserPassword,
  ApiError,
  type UserSettingsData
} from '../../lib/api'
import i18n, { mapMongoLanguageToCode } from '../../i18n'

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!on)}
      style={{
        width: 40, height: 22, borderRadius: 11, border: 'none', cursor: 'pointer',
        background: on ? 'var(--blue)' : 'var(--border)',
        position: 'relative', transition: 'background 0.2s', flexShrink: 0,
      }}
    >
      <div style={{
        width: 16, height: 16, borderRadius: '50%', background: '#fff',
        position: 'absolute', top: 3, transition: 'left 0.2s',
        left: on ? 21 : 3,
      }} />
    </button>
  )
}

function applyTheme(themeName: string) {
  const root = document.documentElement
  if (String(themeName).toUpperCase() === 'LIGHT') {
    root.setAttribute('data-theme', 'light')
  } else {
    root.setAttribute('data-theme', 'dark')
  }
}

export default function EmpSettings() {
  const { t } = useTranslation()
  const [settings, setSettings] = useState<UserSettingsData>({
    theme: 'DARK',
    language: 'ENGLISH',
    emailNotifications: true,
    browserNotifications: true,
    trainingReminders: true,
    threatAlerts: true,
    weeklySummaryReport: false,
    autoScanClipboardUrls: true,
    saveScanHistory: true,
    twoFactorAuthentication: true,
  })

  const [initialSettings, setInitialSettings] = useState<UserSettingsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Change Password State
  const [passwordState, setPasswordState] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [updatingPassword, setUpdatingPassword] = useState(false)
  const [passwordMsg, setPasswordMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  useEffect(() => {
    let isMounted = true
    setLoading(true)
    fetchUserSettings()
      .then(res => {
        if (!isMounted) return
        if (res) {
          setSettings(res)
          setInitialSettings(res)
          applyTheme(res.theme)
          if (res.language) {
            i18n.changeLanguage(mapMongoLanguageToCode(res.language))
          }
        }
      })
      .catch(err => {
        if (!isMounted) return
        setMessage({ type: 'error', text: err instanceof ApiError ? err.message : 'Failed to load settings.' })
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })

    return () => { isMounted = false }
  }, [])

  const hasUnsavedChanges = initialSettings
    ? JSON.stringify(settings) !== JSON.stringify(initialSettings)
    : false

  const handleSave = async () => {
    setSaving(true)
    setMessage(null)
    try {
      const updated = await saveUserSettings(settings)
      setSettings(updated)
      setInitialSettings(updated)
      applyTheme(updated.theme)
      if (updated.language) {
        i18n.changeLanguage(mapMongoLanguageToCode(updated.language))
      }
      setMessage({ type: 'success', text: t('settings.settingsSaved') })
    } catch (err) {
      setMessage({ type: 'error', text: err instanceof ApiError ? err.message : 'Failed to save settings.' })
    } finally {
      setSaving(false)
    }
  }

  const handleReset = async () => {
    setResetting(true)
    setMessage(null)
    try {
      const reset = await resetUserSettings()
      setSettings(reset)
      setInitialSettings(reset)
      applyTheme(reset.theme)
      if (reset.language) {
        i18n.changeLanguage(mapMongoLanguageToCode(reset.language))
      }
      setMessage({ type: 'success', text: t('settings.settingsReset') })
    } catch (err) {
      setMessage({ type: 'error', text: err instanceof ApiError ? err.message : 'Failed to reset settings.' })
    } finally {
      setResetting(false)
    }
  }

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setPasswordMsg(null)

    if (!passwordState.currentPassword) {
      setPasswordMsg({ type: 'error', text: 'Current password is required.' })
      return
    }
    if (!passwordState.newPassword) {
      setPasswordMsg({ type: 'error', text: 'New password cannot be empty.' })
      return
    }
    if (passwordState.newPassword !== passwordState.confirmPassword) {
      setPasswordMsg({ type: 'error', text: 'New password and confirm password do not match.' })
      return
    }

    setUpdatingPassword(true)
    try {
      const res = await changeUserPassword(passwordState)
      setPasswordMsg({ type: 'success', text: res.message || t('settings.passwordUpdated') })
      setPasswordState({ currentPassword: '', newPassword: '', confirmPassword: '' })
    } catch (err) {
      setPasswordMsg({ type: 'error', text: err instanceof ApiError ? err.message : 'Failed to update password.' })
    } finally {
      setUpdatingPassword(false)
    }
  }

  if (loading) {
    return (
      <div style={{ padding: 40, color: 'var(--text-3)', fontSize: 16 }}>
        Loading settings...
      </div>
    )
  }

  const currentTheme = String(settings.theme).toUpperCase()

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 680 }}>
      <div>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.02em' }}>{t('settings.title')}</h1>
        <p style={{ fontSize: 16, color: 'var(--text-3)', marginTop: 4 }}>{t('settings.subtitle')}</p>
      </div>

      {message && (
        <div style={{
          padding: '12px 16px', borderRadius: 8, fontSize: 16, fontWeight: 500,
          background: message.type === 'success' ? 'var(--green-light)' : 'var(--red-light)',
          border: `1px solid ${message.type === 'success' ? 'rgba(22,163,74,0.3)' : 'rgba(220,38,38,0.3)'}`,
          color: message.type === 'success' ? 'var(--green)' : 'var(--red)',
        }}>
          {message.type === 'success' ? '✓ ' : '⚠️ '}{message.text}
        </div>
      )}

      {/* 1. Appearance */}
      <div className="card" style={{ padding: 20 }}>
        <div className="section-title" style={{ marginBottom: 16 }}>{t('settings.appearance')}</div>
        <div style={{ marginBottom: 16 }}>
          <label className="field-label">{t('settings.theme')}</label>
          <div style={{ display: 'flex', gap: 8 }}>
            {[
              { id: 'DARK', label: t('settings.darkMode') },
              { id: 'LIGHT', label: t('settings.lightMode') }
            ].map(tObj => {
              const active = currentTheme === tObj.id
              return (
                <button
                  type="button"
                  key={tObj.id}
                  onClick={() => {
                    const newTheme = tObj.id
                    setSettings(s => ({ ...s, theme: newTheme }))
                    applyTheme(newTheme)
                  }}
                  style={{
                    padding: '9px 22px', borderRadius: 8,
                    border: `1px solid ${active ? 'var(--blue)' : 'var(--border)'}`,
                    background: active ? 'var(--blue-light)' : 'transparent',
                    color: active ? 'var(--blue)' : 'var(--text-2)',
                    fontSize: 16, fontWeight: active ? 600 : 500, cursor: 'pointer',
                  }}
                >
                  {tObj.label}
                </button>
              )
            })}
          </div>
        </div>
        <div>
          <label className="field-label">{t('settings.language')}</label>
          <select
            className="field-select"
            value={settings.language}
            onChange={e => {
              const langVal = e.target.value
              setSettings(s => ({ ...s, language: langVal }))
              i18n.changeLanguage(mapMongoLanguageToCode(langVal))
            }}
            style={{ maxWidth: 260 }}
          >
            <option value="ENGLISH">English</option>
            <option value="SPANISH">Spanish (Español)</option>
            <option value="FRENCH">French (Français)</option>
            <option value="GERMAN">German (Deutsch)</option>
            <option value="JAPANESE">Japanese (日本語)</option>
          </select>
        </div>
      </div>

      {/* 2. Notification Preferences */}
      <div className="card" style={{ padding: 20 }}>
        <div className="section-title" style={{ marginBottom: 16 }}>{t('settings.notificationPreferences')}</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
          {[
            { key: 'emailNotifications',    label: t('settings.emailNotifications'),   sub: t('settings.emailNotificationsSub') },
            { key: 'browserNotifications',  label: t('settings.browserNotifications'), sub: t('settings.browserNotificationsSub') },
            { key: 'trainingReminders',     label: t('settings.trainingReminders'),    sub: t('settings.trainingRemindersSub') },
            { key: 'threatAlerts',          label: t('settings.threatAlerts'),         sub: t('settings.threatAlertsSub') },
            { key: 'weeklySummaryReport',   label: t('settings.weeklySummaryReport'),   sub: t('settings.weeklySummaryReportSub') },
          ].map((n, i) => {
            const val = Boolean(settings[n.key as keyof UserSettingsData])
            return (
              <div key={n.key} style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '13px 0',
                borderBottom: i < 4 ? '1px solid rgba(45,63,85,0.5)' : 'none',
              }}>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 500, color: 'var(--text)' }}>{n.label}</div>
                  <div style={{ fontSize: 15.5, color: 'var(--text-3)', marginTop: 2 }}>{n.sub}</div>
                </div>
                <Toggle
                  on={val}
                  onChange={async (v) => {
                    setSettings(s => ({ ...s, [n.key]: v }))
                    if (n.key === 'browserNotifications' && v && window.Notification) {
                      if (Notification.permission === 'default') {
                        try {
                          const perm = await Notification.requestPermission()
                          if (perm === 'denied') {
                            setMessage({ type: 'error', text: 'Browser notifications are blocked by your browser.' })
                          }
                        } catch (e) { /* ignore */ }
                      } else if (Notification.permission === 'denied') {
                        setMessage({ type: 'error', text: 'Browser notifications are blocked by your browser.' })
                      }
                    }
                  }}
                />
              </div>
            )
          })}
        </div>
      </div>

      {/* 3. Account Preferences */}
      <div className="card" style={{ padding: 20 }}>
        <div className="section-title" style={{ marginBottom: 16 }}>{t('settings.accountPreferences')}</div>
        {[
          { key: 'autoScanClipboardUrls',   label: t('settings.autoScanClipboard'),   sub: t('settings.autoScanClipboardSub') },
          { key: 'saveScanHistory',        label: t('settings.saveScanHistory'),        sub: t('settings.saveScanHistorySub') },
          { key: 'twoFactorAuthentication',label: t('settings.twoFactorAuth'),         sub: t('settings.twoFactorAuthSub') },
        ].map((p, i) => {
          const val = Boolean(settings[p.key as keyof UserSettingsData])
          return (
            <div key={p.key} style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '13px 0',
              borderBottom: i < 2 ? '1px solid rgba(45,63,85,0.5)' : 'none',
            }}>
              <div>
                <div style={{ fontSize: 15, fontWeight: 500, color: 'var(--text)' }}>{p.label}</div>
                <div style={{ fontSize: 15.5, color: 'var(--text-3)', marginTop: 2 }}>{p.sub}</div>
              </div>
              <Toggle on={val} onChange={v => setSettings(s => ({ ...s, [p.key]: v }))} />
            </div>
          )
        })}
      </div>

      {/* 4. Change Password */}
      <form onSubmit={handleUpdatePassword} className="card" style={{ padding: 20 }}>
        <div className="section-title" style={{ marginBottom: 16 }}>{t('settings.changePassword')}</div>

        {passwordMsg && (
          <div style={{
            marginBottom: 14, padding: '10px 14px', borderRadius: 8, fontSize: 15, fontWeight: 500,
            background: passwordMsg.type === 'success' ? 'var(--green-light)' : 'var(--red-light)',
            border: `1px solid ${passwordMsg.type === 'success' ? 'rgba(22,163,74,0.3)' : 'rgba(220,38,38,0.3)'}`,
            color: passwordMsg.type === 'success' ? 'var(--green)' : 'var(--red)',
          }}>
            {passwordMsg.text}
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 400 }}>
          <div>
            <label className="field-label">{t('settings.currentPassword')}</label>
            <input
              className="field-input"
              type="password"
              placeholder="••••••••"
              value={passwordState.currentPassword}
              onChange={e => setPasswordState(p => ({ ...p, currentPassword: e.target.value }))}
            />
          </div>
          <div>
            <label className="field-label">{t('settings.newPassword')}</label>
            <input
              className="field-input"
              type="password"
              placeholder="••••••••"
              value={passwordState.newPassword}
              onChange={e => setPasswordState(p => ({ ...p, newPassword: e.target.value }))}
            />
          </div>
          <div>
            <label className="field-label">{t('settings.confirmPassword')}</label>
            <input
              className="field-input"
              type="password"
              placeholder="••••••••"
              value={passwordState.confirmPassword}
              onChange={e => setPasswordState(p => ({ ...p, confirmPassword: e.target.value }))}
            />
          </div>
          <div>
            <button type="submit" className="btn-primary" disabled={updatingPassword} style={{ fontSize: 15.5 }}>
              {updatingPassword ? 'Updating…' : t('settings.updatePassword')}
            </button>
          </div>
        </div>
      </form>

      {/* 5. Action Buttons */}
      <div style={{ display: 'flex', gap: 10 }}>
        <button
          type="button"
          className="btn-primary"
          onClick={handleSave}
          disabled={saving || !hasUnsavedChanges}
          style={{ opacity: !hasUnsavedChanges && !saving ? 0.6 : 1 }}
        >
          {saving ? 'Saving…' : t('settings.saveAllSettings')}
        </button>
        <button
          type="button"
          className="btn-secondary"
          onClick={handleReset}
          disabled={resetting}
        >
          {resetting ? 'Resetting…' : t('settings.resetDefaults')}
        </button>
      </div>
    </div>
  )
}
