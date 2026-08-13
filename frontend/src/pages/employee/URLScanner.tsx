import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { detectUrl, getHistory, fetchUserSettings, ApiError, type DetectResult, type HistoryEntry } from '../../lib/api'

function timeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diffMs / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

function badgeClass(result: string): string {
  if (result === 'SAFE') return 'badge-green'
  if (result === 'PHISHING') return 'badge-red'
  return 'badge-orange'
}

export default function URLScanner() {
  const { t } = useTranslation()
  const [url, setUrl]         = useState('')
  const [scanning, setScan]   = useState(false)
  const [error, setError]     = useState('')
  const [result, setResult]   = useState<DetectResult | null>(null)

  function label(result: string): string {
    if (result === 'SAFE') return t('urlScanner.safe')
    if (result === 'PHISHING') return t('urlScanner.phishing')
    return t('urlScanner.suspicious')
  }
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [historyLoading, setHistoryLoading] = useState(true)
  const [historyError, setHistoryError] = useState('')

  const loadHistory = async () => {
    setHistoryLoading(true)
    setHistoryError('')
    try {
      const rows = await getHistory('URL')
      const filtered = Array.isArray(rows) ? rows.filter(item => !item.scanType || item.scanType === 'URL' || item.scannedUrl?.startsWith('http')) : []
      setHistory(filtered)
    } catch (err) {
      setHistoryError(err instanceof ApiError ? err.message : 'Could not load scan history.')
      setHistory([])
    } finally {
      setHistoryLoading(false)
    }
  }

  useEffect(() => { loadHistory() }, [])

  const scan = async () => {
    if (!url.trim() || scanning) return
    setScan(true)
    setError('')
    setResult(null)
    try {
      const res = await detectUrl(url.trim())
      setResult(res)
      loadHistory()

      // Trigger Browser Desktop Notification if enabled
      if (res && (res.riskScore >= 70 || res.result === 'PHISHING')) {
        fetchUserSettings().then(s => {
          if (s?.threatAlerts && s?.browserNotifications && window.Notification && Notification.permission === 'granted') {
            new Notification('PhishGuard Security Alert', {
              body: `Phishing threat detected.\nRisk Score: ${res.riskScore}/100\nRisk Level: ${res.result}`
            })
          }
        }).catch(() => {})
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'The scan failed. Please try again.')
    } finally {
      setScan(false)
    }
  }

  const rc = (r: number) => (r > 59 ? 'var(--red)' : r > 29 ? 'var(--orange)' : 'var(--green)')

  const safeHistory = Array.isArray(history) ? history : []
  const safeReasons = Array.isArray(result?.reasons) ? result.reasons : []
  const safeRiskScore = typeof result?.riskScore === 'number' ? result.riskScore : 0
  const safeConfidence = typeof result?.confidence === 'number' ? result.confidence : 0

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.02em' }}>{t('urlScanner.title')}</h1>
        <p style={{ fontSize: 16, color: 'var(--text-3)', marginTop: 4 }}>{t('urlScanner.subtitle')}</p>
      </div>

      {/* Input */}
      <div className="card" style={{ padding: 20 }}>
        <label className="field-label">{t('urlScanner.enterUrl')}</label>
        <div style={{ display: 'flex', gap: 10 }}>
          <input
            className="field-input"
            placeholder="https://example.com"
            value={url}
            onChange={e => setUrl(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && scan()}
            style={{ fontFamily: 'monospace', fontSize: 15 }}
          />
          <button className="btn-primary" onClick={scan} disabled={scanning || !url.trim()} style={{ minWidth: 100 }}>
            {scanning ? t('urlScanner.scanning') : t('urlScanner.scanUrl')}
          </button>
        </div>
        {scanning && (
          <>
            <div className="progress-bar" style={{ height: 5, marginTop: 14, marginBottom: 6 }}>
              <div className="progress-bar-fill" style={{ width: '100%', background: 'var(--blue)' }} />
            </div>
            <div style={{ fontSize: 15.5, color: 'var(--text-3)' }}>Extracting features and running the classifier…</div>
          </>
        )}
        {error && (
          <div style={{ marginTop: 14, padding: '10px 14px', background: 'var(--red-light)', border: '1px solid rgba(220,38,38,0.3)', borderRadius: 8, fontSize: 15.5, color: 'var(--red)' }}>
            {error}
          </div>
        )}
      </div>

      {result && (
        <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: 16 }}>

          {/* Left: risk gauge + verdict */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="card" style={{ padding: 20, textAlign: 'center', borderColor: `${safeRiskScore > 59 ? '#DC2626' : safeRiskScore > 29 ? '#D97706' : '#16A34A'}40` }}>
              <div style={{ position: 'relative', width: 100, height: 100, margin: '0 auto 14px' }}>
                <svg viewBox="0 0 100 100" style={{ position: 'absolute', inset: 0, transform: 'rotate(-90deg)' }}>
                  <circle cx="50" cy="50" r="40" fill="none" stroke="var(--border)" strokeWidth="9"/>
                  <circle cx="50" cy="50" r="40" fill="none" stroke={rc(safeRiskScore)} strokeWidth="9"
                    strokeDasharray={`${2 * Math.PI * 40 * safeRiskScore / 100} ${2 * Math.PI * 40}`}
                    strokeLinecap="round"
                  />
                </svg>
                <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                  <span style={{ fontSize: 24, fontWeight: 900, color: rc(safeRiskScore), letterSpacing: '-0.03em' }}>{safeRiskScore}</span>
                  <span style={{ fontSize: 13.5, color: 'var(--text-3)', fontWeight: 500 }}>/100</span>
                </div>
              </div>
              <div style={{ fontSize: 16, fontWeight: 800, color: rc(safeRiskScore), marginBottom: 6 }}>{label(result.result || 'SAFE')}</div>
              <div style={{ fontSize: 15, color: 'var(--text-3)' }}>{t('urlScanner.confidence')}: <strong style={{ color: 'var(--text)' }}>{safeConfidence.toFixed(1)}%</strong></div>
            </div>

            {/* Recommendation */}
            <div className="card" style={{ padding: 16, borderColor: safeRiskScore > 59 ? 'rgba(220,38,38,0.3)' : 'var(--border)' }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text)', marginBottom: 8 }}>{t('urlScanner.recommendation')}</div>
              <p style={{ fontSize: 15, color: 'var(--text-2)', lineHeight: 1.6 }}>{result.recommendation || 'No recommendation details provided.'}</p>
            </div>
          </div>

          {/* Right: detection reasons */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="card" style={{ padding: 20 }}>
              <div className="section-title" style={{ marginBottom: 4 }}>{t('urlScanner.detectionReasons')}</div>
              <div className="section-sub" style={{ marginBottom: 14 }}>Signals the AI/ML engine identified for this URL</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {safeReasons.map((reason, i) => (
                  <div key={i} style={{
                    display: 'flex', alignItems: 'flex-start', gap: 10,
                    background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 13px',
                  }}>
                    <span style={{
                      width: 6, height: 6, borderRadius: '50%', marginTop: 6, flexShrink: 0,
                      background: rc(safeRiskScore),
                    }} />
                    <span style={{ fontSize: 15, color: 'var(--text-2)', lineHeight: 1.5 }}>{reason}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Scan History */}
      <div className="card" style={{ padding: '20px 0' }}>
        <div style={{ padding: '0 20px 14px' }}>
          <div className="section-title">{t('urlScanner.scanHistory')}</div>
        </div>
        {historyLoading ? (
          <div style={{ padding: '0 20px 20px', fontSize: 16, color: 'var(--text-3)' }}>Loading…</div>
        ) : historyError ? (
          <div style={{ padding: '0 20px 20px', fontSize: 16, color: 'var(--red)' }}>{historyError}</div>
        ) : safeHistory.length === 0 ? (
          <div style={{ padding: '0 20px 20px', fontSize: 16, color: 'var(--text-3)' }}>No URL scan history yet.</div>
        ) : (
          <div className="table-wrapper">
            <table className="table-base">
              <colgroup>
                <col style={{ width: '46%' }} />
                <col style={{ width: '13%' }} />
                <col style={{ width: '15%' }} />
                <col style={{ width: '14%' }} />
                <col style={{ width: '12%' }} />
              </colgroup>
              <thead>
                <tr>
                  <th>URL</th>
                  <th>{t('urlScanner.riskScore')}</th>
                  <th>{t('urlScanner.prediction')}</th>
                  <th>{t('urlScanner.confidence')}</th>
                  <th>{t('urlScanner.time')}</th>
                </tr>
              </thead>
              <tbody>
                {safeHistory.map(r => (
                  <tr key={r.id}>
                    <td
                      style={{
                        fontFamily: 'monospace',
                        fontSize: 16,
                        color: 'var(--text-2)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        maxWidth: 0
                      }}
                      title={r.scannedUrl}
                    >
                      {r.scannedUrl}
                    </td>
                    <td style={{ fontWeight: 700, color: rc(r.riskScore ?? 0) }}>{r.riskScore ?? 0}</td>
                    <td><span className={`badge ${badgeClass(r.result || 'SAFE')}`}>{label(r.result || 'SAFE')}</span></td>
                    <td style={{ color: 'var(--text-2)' }}>{(r.confidence ?? 0).toFixed(1)}%</td>
                    <td style={{ color: 'var(--text-3)', fontSize: 16 }}>{timeAgo(r.scannedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
