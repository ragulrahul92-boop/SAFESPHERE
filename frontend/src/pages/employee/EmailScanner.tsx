import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { detectEmail, fetchUserSettings, getHistory, ApiError, type EmailResult, type HistoryEntry } from '../../lib/api'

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

function badgeClass(result: string): string {
  if (result === 'SAFE' || result === 'Safe') return 'badge-green'
  if (result === 'PHISHING' || result === 'Phishing') return 'badge-red'
  return 'badge-orange'
}

const sampleEmail = `From: security@paypa1-support.com
Reply-To: attacker@tempmail.ru
Subject: URGENT: Your PayPal account will be suspended in 24 hours!

Dear Valued Customer,

We have detected unusual activity on your account. You must verify
your information immediately to avoid permanent suspension.

Click here to verify now: http://paypal-secure-verify.tk/login

Failure to respond within 24 hours will result in account termination.

PayPal Security Team`

const featureImportance = [
  { name: 'Urgency Words',      value: 0.84 },
  { name: 'Sender Spoofing',    value: 0.80 },
  { name: 'Suspicious URLs',    value: 0.76 },
  { name: 'Reply-To Mismatch',  value: 0.72 },
  { name: 'Grammar Issues',     value: 0.65 },
  { name: 'Threat Language',    value: 0.61 },
  { name: 'Keyword Density',    value: 0.56 },
]

interface EmailResult {
  sender: string; replyTo: string; subject: string
  riskScore: number; prediction: string; confidence: string
  attachments: string[]; embeddedLinks: string[]
  urgencyWords: string[]; grammarScore: string
  suspiciousKeywords: string[]; spf: boolean; dkim: boolean
  attachmentAnalysis: string; recommendedAction: string
}

function analyzeEmail(raw: string): EmailResult {
  const isPhishing = raw.toLowerCase().includes('urgent') || raw.includes('paypa1') || raw.includes('verify')
  return {
    sender:    isPhishing ? 'security@paypa1-support.com' : 'hr@acme-corp.com',
    replyTo:   isPhishing ? 'attacker@tempmail.ru' : 'hr@acme-corp.com',
    subject:   isPhishing ? 'URGENT: Your PayPal account will be suspended in 24 hours!' : 'Q3 Benefits Enrollment — Action Required',
    riskScore: isPhishing ? 95 : 8,
    prediction: isPhishing ? 'Phishing' : 'Safe',
    confidence: isPhishing ? '97.1%' : '99.3%',
    attachments: isPhishing ? ['update_form.exe'] : ['benefits_guide.pdf'],
    embeddedLinks: isPhishing ? ['http://paypal-secure-verify.tk/login'] : ['https://benefits.acme-corp.com'],
    urgencyWords: isPhishing ? ['immediately', 'urgent', 'suspended', 'termination'] : [],
    grammarScore: isPhishing ? 'Poor — 48/100' : 'Good — 94/100',
    suspiciousKeywords: isPhishing ? ['verify', 'suspended', 'unusual activity', 'termination'] : [],
    spf:  !isPhishing,
    dkim: !isPhishing,
    attachmentAnalysis: isPhishing
      ? 'update_form.exe — Executable file detected. High probability of malware or ransomware payload.'
      : 'benefits_guide.pdf — No malicious macros or embedded scripts detected. Document appears safe.',
    recommendedAction: isPhishing
      ? 'Do not click any links or open attachments. Report this email to your IT security team immediately. Mark as phishing and delete.'
      : 'This email appears legitimate. No action required beyond normal inbox handling.',
  }
}

export default function EmailScanner() {
  const { t } = useTranslation()
  const [content, setContent] = useState('')
  const [tab, setTab]         = useState<'paste' | 'upload'>('paste')
  const [scanning, setScan]   = useState(false)
  const [result, setResult]   = useState<EmailResult | null>(null)
  const [error, setError]     = useState<string | null>(null)
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [historyLoading, setHistoryLoading] = useState(true)
  const [historyError, setHistoryError] = useState('')

  const loadHistory = async () => {
    setHistoryLoading(true)
    setHistoryError('')
    try {
      const rows = await getHistory('EMAIL')
      const filtered = Array.isArray(rows) ? rows.filter(item => item.scanType === 'EMAIL' || item.scannedUrl?.startsWith('Email (')) : []
      setHistory(filtered)
    } catch (err) {
      setHistoryError(err instanceof ApiError ? err.message : 'Could not load email scan history.')
      setHistory([])
    } finally {
      setHistoryLoading(false)
    }
  }

  useEffect(() => { loadHistory() }, [])

  const scan = () => {
    if (!content.trim()) return
    setScan(true); setResult(null); setError(null)
    detectEmail(content)
      .then(res => {
        setResult(res as any)
        setScan(false)
        loadHistory()

        // Trigger Browser Desktop Notification if enabled
        if (res && (res.riskScore >= 70 || res.prediction === 'Phishing' || res.prediction === 'PHISHING')) {
          fetchUserSettings().then(s => {
            if (s?.threatAlerts && s?.browserNotifications && window.Notification && Notification.permission === 'granted') {
              new Notification('PhishGuard Security Alert', {
                body: `Phishing email threat detected.\nSubject: ${res.subject || 'Email Threat'}\nRisk Score: ${res.riskScore}/100\nRisk Level: ${res.prediction}`
              })
            }
          }).catch(() => {})
        }
      })
      .catch(err => {
        console.warn('Could not scan email:', err)
        setError(err.message || 'Failed to scan email content')
        setScan(false)
      })
  }

  const rc = (r: number) => r > 70 ? 'var(--red)' : r > 30 ? 'var(--orange)' : 'var(--green)'
  const safeHistory = Array.isArray(history) ? history : []

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div>
        <h1 style={{ fontSize: 20, fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.02em' }}>{t('emailScanner.title')}</h1>
        <p style={{ fontSize: 15.5, color: 'var(--text-3)', marginTop: 4 }}>{t('emailScanner.subtitle')}</p>
        {error && (
          <div style={{ fontSize: 15, color: 'var(--red)', marginTop: 6 }}>
            {error}
          </div>
        )}
      </div>

      {/* Input card */}
      <div className="card" style={{ padding: 20 }}>
        <div style={{ display: 'flex', gap: 4, marginBottom: 14, background: 'var(--bg)', borderRadius: 8, padding: 4, width: 'fit-content', border: '1px solid var(--border)' }}>
          {(['paste', 'upload'] as const).map(tTab => (
            <button key={tTab} onClick={() => setTab(tTab)} style={{
              padding: '6px 16px', borderRadius: 6, border: 'none', cursor: 'pointer',
              background: tab === tTab ? 'var(--bg-card)' : 'transparent',
              color: tab === tTab ? 'var(--text)' : 'var(--text-3)',
              fontSize: 15.5, fontWeight: tab === tTab ? 600 : 500,
            }}>{tTab === 'paste' ? t('emailScanner.pasteEmail') : t('emailScanner.uploadEml')}</button>
          ))}
        </div>

        {tab === 'paste' ? (
          <textarea
            className="field-input"
            value={content}
            onChange={e => setContent(e.target.value)}
            placeholder="Paste full email content including headers..."
            style={{ height: 170, fontSize: 16, fontFamily: 'monospace', lineHeight: 1.6 }}
          />
        ) : (
          <div style={{
            border: '2px dashed var(--border)', borderRadius: 10, padding: '36px',
            textAlign: 'center', cursor: 'pointer', background: 'var(--bg)',
          }}>
            <div style={{ fontSize: 28, marginBottom: 8 }}>📁</div>
            <div style={{ fontSize: 16, color: 'var(--text-2)', marginBottom: 4 }}>{t('emailScanner.dropFile')}</div>
            <div style={{ fontSize: 15, color: 'var(--text-3)' }}>{t('emailScanner.supportedFormats')}</div>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 }}>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setContent(sampleEmail)}
            style={{ fontSize: 15.5 }}
          >
            {t('emailScanner.sampleEmail')}
          </button>
          <button className="btn-primary" onClick={scan} disabled={scanning || !content.trim()}>
            {scanning ? t('emailScanner.scanning') : t('emailScanner.scanEmail')}
          </button>
        </div>
      </div>

      {result && (
        <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 16 }}>

          {/* Left column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

            {/* Risk gauge */}
            <div className="card" style={{ padding: 20, textAlign: 'center', borderColor: `${result.riskScore > 70 ? '#DC2626' : '#16A34A'}40` }}>
              <div style={{ position: 'relative', width: 100, height: 100, margin: '0 auto 12px' }}>
                <svg viewBox="0 0 100 100" style={{ position: 'absolute', inset: 0, transform: 'rotate(-90deg)' }}>
                  <circle cx="50" cy="50" r="40" fill="none" stroke="var(--border)" strokeWidth="9"/>
                  <circle cx="50" cy="50" r="40" fill="none" stroke={rc(result.riskScore)} strokeWidth="9"
                    strokeDasharray={`${2 * Math.PI * 40 * result.riskScore / 100} ${2 * Math.PI * 40}`}
                    strokeLinecap="round"
                  />
                </svg>
                <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                  <span style={{ fontSize: 24, fontWeight: 900, color: rc(result.riskScore) }}>{result.riskScore}</span>
                  <span style={{ fontSize: 13.5, color: 'var(--text-3)' }}>/100</span>
                </div>
              </div>
              <div style={{ fontSize: 15, fontWeight: 800, color: rc(result.riskScore), marginBottom: 4 }}>{result.prediction}</div>
              <div style={{ fontSize: 15, color: 'var(--text-3)', marginBottom: 6 }}>Confidence: <strong style={{ color: 'var(--text)' }}>{result.confidence}</strong></div>
              <div style={{ display: 'inline-block', padding: '3px 8px', borderRadius: 4, background: 'rgba(59,130,246,0.15)', border: '1px solid rgba(59,130,246,0.3)', color: 'var(--blue)', fontSize: 14, fontWeight: 700 }}>
                Model: {result.modelUsed || 'BERT'}
              </div>
            </div>

            {/* Auth */}
            <div className="card" style={{ padding: 16 }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text)', marginBottom: 10 }}>Email Authentication</div>
              {[{ label: 'SPF', pass: result.spf }, { label: 'DKIM', pass: result.dkim }, { label: 'DMARC', pass: result.spf && result.dkim }].map(a => (
                <div key={a.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span style={{ fontSize: 15, fontFamily: 'monospace', color: 'var(--text-2)' }}>{a.label}</span>
                  <span className={`badge badge-${a.pass ? 'green' : 'red'}`}>{a.pass ? 'PASS' : 'FAIL'}</span>
                </div>
              ))}
            </div>

            {/* Recommended action */}
            <div className="card" style={{ padding: 16, borderColor: result.riskScore > 70 ? 'rgba(220,38,38,0.35)' : 'rgba(22,163,74,0.3)' }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: result.riskScore > 70 ? 'var(--red)' : 'var(--green)', marginBottom: 8 }}>Recommended Action</div>
              <p style={{ fontSize: 15, color: 'var(--text-2)', lineHeight: 1.6 }}>{result.recommendedAction}</p>
            </div>
          </div>

          {/* Right column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

            {/* Header analysis */}
            <div className="card" style={{ padding: 20 }}>
              <div className="section-title" style={{ marginBottom: 14 }}>Email Analysis</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
                {[
                  { label: 'Sender',             value: result.sender,                                       warn: result.spf === false },
                  { label: 'Reply-To',           value: result.replyTo,                                      warn: result.replyTo !== result.sender },
                  { label: 'Subject',            value: result.subject,                                      warn: result.urgencyWords.length > 0 },
                  { label: 'Grammar Score',      value: result.grammarScore,                                  warn: result.grammarScore.includes('Poor') },
                  { label: 'Urgency Words',      value: result.urgencyWords.length ? result.urgencyWords.join(', ') : 'None', warn: result.urgencyWords.length > 0 },
                  { label: 'Suspicious Keywords', value: result.suspiciousKeywords.length ? result.suspiciousKeywords.join(', ') : 'None', warn: result.suspiciousKeywords.length > 0 },
                ].map(item => (
                  <div key={item.label} style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 8, padding: '11px 13px' }}>
                    <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>{item.label}</div>
                    <div style={{ fontSize: 15, fontWeight: 600, color: item.warn ? 'var(--red)' : 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.value}</div>
                  </div>
                ))}
              </div>

              {/* Links & attachments */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 10 }}>
                <div style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 8, padding: '11px 13px' }}>
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>Embedded Links ({result.embeddedLinks.length})</div>
                  {result.embeddedLinks.map((l, i) => (
                    <div key={i} style={{ fontSize: 14, color: 'var(--red)', fontFamily: 'monospace', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l}</div>
                  ))}
                </div>
                <div style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 8, padding: '11px 13px' }}>
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>Attachments ({result.attachments.length})</div>
                  {result.attachments.map((a, i) => (
                    <div key={i} style={{ fontSize: 14, color: a.endsWith('.exe') ? 'var(--red)' : 'var(--text-2)', fontFamily: 'monospace' }}>{a}</div>
                  ))}
                </div>
              </div>
            </div>

            {/* Attachment analysis */}
            <div className="card" style={{ padding: 16 }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text)', marginBottom: 8 }}>Attachment Analysis</div>
              <p style={{ fontSize: 15, color: 'var(--text-2)', lineHeight: 1.6 }}>{result.attachmentAnalysis}</p>
            </div>

            {/* Feature importance */}
            <div className="card" style={{ padding: '16px 16px 8px' }}>
              <div className="section-title" style={{ marginBottom: 12 }}>Feature Importance</div>
              <ResponsiveContainer width="100%" height={150}>
                <BarChart data={featureImportance} layout="vertical" margin={{ left: 110, right: 12, top: 0, bottom: 0 }}>
                  <XAxis type="number" domain={[0, 1]} tick={{ fill: '#64748B', fontSize: 13.5 }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" tick={{ fill: '#94A3B8', fontSize: 14 }} axisLine={false} tickLine={false} width={110} />
                  <Tooltip contentStyle={{ background: '#1E293B', border: '1px solid var(--border)', borderRadius: 8, fontSize: 15 }} />
                  <Bar dataKey="value" radius={[0, 4, 4, 0]} name="Importance">
                    {featureImportance.map((_, i) => <Cell key={i} fill={i < 3 ? 'var(--red)' : i < 5 ? 'var(--orange)' : 'var(--blue)'} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Email Scan History */}
      <div className="card" style={{ padding: '20px 0' }}>
        <div style={{ padding: '0 20px 14px' }}>
          <div className="section-title">Email Scan History</div>
        </div>
        {historyLoading ? (
          <div style={{ padding: '0 20px 20px', fontSize: 16, color: 'var(--text-3)' }}>Loading…</div>
        ) : historyError ? (
          <div style={{ padding: '0 20px 20px', fontSize: 16, color: 'var(--red)' }}>{historyError}</div>
        ) : safeHistory.length === 0 ? (
          <div style={{ padding: '0 20px 20px', fontSize: 16, color: 'var(--text-3)' }}>No email scan history yet.</div>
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
                <tr><th>Email</th><th>Risk Score</th><th>Prediction</th><th>Confidence</th><th>Time</th></tr>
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
                    <td><span className={`badge ${badgeClass(r.result || 'SAFE')}`}>{r.result || 'SAFE'}</span></td>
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
