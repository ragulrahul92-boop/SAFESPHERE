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
    <button type="button" onClick={() => onChange(!on)} style={{ width: 40, height: 22, borderRadius: 11, border: 'none', cursor: 'pointer', background: on ? 'var(--blue)' : 'var(--border)', position: 'relative', transition: 'background 0.2s', flexShrink: 0 }}>
      <div style={{ width: 16, height: 16, borderRadius: '50%', background: '#fff', position: 'absolute', top: 3, transition: 'left 0.2s', left: on ? 21 : 3 }} />
    </button>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="card" style={{ padding: 20 }}>
      <div className="section-title" style={{ marginBottom: 18 }}>{title}</div>
      {children}
    </div>
  )
}

function SettingRow({ label, sub, children }: { label: string; sub?: string; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '13px 0', borderBottom: '1px solid rgba(45,63,85,0.4)' }}>
      <div>
        <div style={{ fontSize: 15, fontWeight: 500, color: 'var(--text)' }}>{label}</div>
        {sub && <div style={{ fontSize: 15.5, color: 'var(--text-3)', marginTop: 2 }}>{sub}</div>}
      </div>
      {children}
    </div>
  )
}

export default function AdminSettings() {
  const { t } = useTranslation()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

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
    twoFactorAuthentication: true
  })
  const [cleanSettings, setCleanSettings] = useState<string>('')

  // Password State
  const [passwordState, setPasswordState] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [updatingPassword, setUpdatingPassword] = useState(false)
  const [passwordMsg, setPasswordMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const applyTheme = (themeMode: string) => {
    const isLight = String(themeMode).toUpperCase() === 'LIGHT'
    document.documentElement.setAttribute('data-theme', isLight ? 'light' : 'dark')
  }

  useEffect(() => {
    let isMounted = true
    const load = async () => {
      setLoading(true)
      try {
        const data = await fetchUserSettings()
        if (isMounted && data) {
          setSettings(data)
          setCleanSettings(JSON.stringify(data))
          applyTheme(data.theme)
          if (data.language) {
            i18n.changeLanguage(mapMongoLanguageToCode(data.language))
          }
        }
      } catch (err) {
        if (isMounted) setMessage({ type: 'error', text: 'Unable to load settings from server.' })
      } finally {
        if (isMounted) setLoading(false)
      }
    }
    load()
    return () => { isMounted = false }
  }, [])

  const hasUnsavedChanges = JSON.stringify(settings) !== cleanSettings

  const handleSave = async () => {
    if (saving) return
    setSaving(true)
    setMessage(null)
    try {
      const savedData = await saveUserSettings(settings)
      if (savedData) {
        setSettings(savedData)
        setCleanSettings(JSON.stringify(savedData))
        applyTheme(savedData.theme)
        if (savedData.language) {
          i18n.changeLanguage(mapMongoLanguageToCode(savedData.language))
        }
        setMessage({ type: 'success', text: t('settings.settingsSaved') })
      }
    } catch (err) {
      setMessage({ type: 'error', text: err instanceof ApiError ? err.message : 'Unable to save settings.' })
    } finally {
      setSaving(false)
    }
  }

  const handleReset = async () => {
    if (resetting) return
    setResetting(true)
    setMessage(null)
    try {
      const defaultData = await resetUserSettings()
      if (defaultData) {
        setSettings(defaultData)
        setCleanSettings(JSON.stringify(defaultData))
        applyTheme(defaultData.theme)
        if (defaultData.language) {
          i18n.changeLanguage(mapMongoLanguageToCode(defaultData.language))
        }
        setMessage({ type: 'success', text: t('settings.settingsReset') })
      }
    } catch (err) {
      setMessage({ type: 'error', text: err instanceof ApiError ? err.message : 'Unable to reset settings.' })
    } finally {
      setResetting(false)
    }
  }

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setPasswordMsg(null)
    if (!passwordState.currentPassword || !passwordState.newPassword) {
      setPasswordMsg({ type: 'error', text: 'All password fields are required.' })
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
    return <div style={{ padding: 40, color: 'var(--text-3)', fontSize: 16 }}>Loading settings...</div>
  }

  const currentTheme = String(settings.theme).toUpperCase()

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 780 }}>
      <div>
        <h1 style={{ fontSize: 20, fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.02em' }}>{t('settings.title')}</h1>
        <p style={{ fontSize: 15.5, color: 'var(--text-3)', marginTop: 4 }}>{t('settings.subtitle')}</p>
      </div>

      {message && (
        <div style={{
          padding: '12px 16px', borderRadius: 8, fontSize: 15.5, fontWeight: 500,
          background: message.type === 'success' ? 'var(--green-light)' : 'var(--red-light)',
          border: `1px solid ${message.type === 'success' ? 'rgba(22,163,74,0.3)' : 'rgba(220,38,38,0.3)'}`,
          color: message.type === 'success' ? 'var(--green)' : 'var(--red)',
        }}>
          {message.type === 'success' ? '✓ ' : '⚠️ '}{message.text}
        </div>
      )}

      {/* Appearance */}
      <Section title={t('settings.appearance')}>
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
                    setSettings(s => ({ ...s, theme: tObj.id }))
                    applyTheme(tObj.id)
                  }}
                  style={{
                    padding: '8px 20px', borderRadius: 8,
                    border: `1px solid ${active ? 'var(--blue)' : 'var(--border)'}`,
                    background: active ? 'var(--blue-light)' : 'transparent',
                    color: active ? 'var(--blue)' : 'var(--text-2)',
                    fontSize: 15.5, fontWeight: active ? 600 : 400, cursor: 'pointer',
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
            style={{ maxWidth: 240 }}
          >
            <option value="ENGLISH">English</option>
            <option value="SPANISH">Spanish (Español)</option>
            <option value="FRENCH">French (Français)</option>
            <option value="GERMAN">German (Deutsch)</option>
            <option value="JAPANESE">Japanese (日本語)</option>
          </select>
        </div>
      </Section>

      {/* Notifications */}
      <Section title={t('settings.notificationPreferences')}>
        <SettingRow label={t('settings.emailNotifications')} sub={t('settings.emailNotificationsSub')}>
          <Toggle on={settings.emailNotifications} onChange={v => setSettings(s => ({ ...s, emailNotifications: v }))} />
        </SettingRow>
        <SettingRow label={t('settings.browserNotifications')} sub={t('settings.browserNotificationsSub')}>
          <Toggle on={settings.browserNotifications} onChange={v => setSettings(s => ({ ...s, browserNotifications: v }))} />
        </SettingRow>
        <SettingRow label={t('settings.trainingReminders')} sub={t('settings.trainingRemindersSub')}>
          <Toggle on={settings.trainingReminders} onChange={v => setSettings(s => ({ ...s, trainingReminders: v }))} />
        </SettingRow>
        <SettingRow label={t('settings.threatAlerts')} sub={t('settings.threatAlertsSub')}>
          <Toggle on={settings.threatAlerts} onChange={v => setSettings(s => ({ ...s, threatAlerts: v }))} />
        </SettingRow>
        <SettingRow label={t('settings.weeklySummaryReport')} sub={t('settings.weeklySummaryReportSub')}>
          <Toggle on={settings.weeklySummaryReport} onChange={v => setSettings(s => ({ ...s, weeklySummaryReport: v }))} />
        </SettingRow>
      </Section>

      {/* Account Preferences */}
      <Section title={t('settings.accountPreferences')}>
        <SettingRow label={t('settings.autoScanClipboard')} sub={t('settings.autoScanClipboardSub')}>
          <Toggle on={settings.autoScanClipboardUrls} onChange={v => setSettings(s => ({ ...s, autoScanClipboardUrls: v }))} />
        </SettingRow>
        <SettingRow label={t('settings.saveScanHistory')} sub={t('settings.saveScanHistorySub')}>
          <Toggle on={settings.saveScanHistory} onChange={v => setSettings(s => ({ ...s, saveScanHistory: v }))} />
        </SettingRow>
        <SettingRow label={t('settings.twoFactorAuth')} sub={t('settings.twoFactorAuthSub')}>
          <Toggle on={settings.twoFactorAuthentication} onChange={v => setSettings(s => ({ ...s, twoFactorAuthentication: v }))} />
        </SettingRow>
      </Section>

      {/* Change Password */}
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
            <input className="field-input" type="password" placeholder="••••••••" value={passwordState.currentPassword} onChange={e => setPasswordState(p => ({ ...p, currentPassword: e.target.value }))} />
          </div>
          <div>
            <label className="field-label">{t('settings.newPassword')}</label>
            <input className="field-input" type="password" placeholder="••••••••" value={passwordState.newPassword} onChange={e => setPasswordState(p => ({ ...p, newPassword: e.target.value }))} />
          </div>
          <div>
            <label className="field-label">{t('settings.confirmPassword')}</label>
            <input className="field-input" type="password" placeholder="••••••••" value={passwordState.confirmPassword} onChange={e => setPasswordState(p => ({ ...p, confirmPassword: e.target.value }))} />
          </div>
          <div>
            <button type="submit" className="btn-primary" disabled={updatingPassword} style={{ fontSize: 15.5 }}>
              {updatingPassword ? 'Updating…' : t('settings.updatePassword')}
            </button>
          </div>
        </div>
      </form>

      <div style={{ display: 'flex', gap: 10 }}>
        <button type="button" className="btn-primary" onClick={handleSave} disabled={saving || !hasUnsavedChanges} style={{ opacity: !hasUnsavedChanges && !saving ? 0.6 : 1 }}>
          {saving ? 'Saving…' : t('settings.saveAllSettings')}
        </button>
        <button type="button" className="btn-secondary" onClick={handleReset} disabled={resetting}>
          {resetting ? 'Resetting…' : t('settings.resetDefaults')}
        </button>
      </div>
    </div>
  )
}
