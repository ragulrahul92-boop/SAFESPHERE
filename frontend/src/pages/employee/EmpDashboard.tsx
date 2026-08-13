import { useTranslation } from 'react-i18next'
import { useEffect, useState } from 'react'
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip,
  LineChart, Line, XAxis, YAxis, CartesianGrid,
} from 'recharts'
import {
  fetchEmpDashboard,
  fetchMyCampaigns,
  openCampaignAssignment,
  respondToCampaignAssignment,
  EmpDashboardData,
  CampaignAssignmentItem,
} from '../../lib/api'

export default function EmpDashboard() {
  const { t } = useTranslation()
  const [data, setData] = useState<EmpDashboardData | null>(null)
  const [myCampaigns, setMyCampaigns] = useState<CampaignAssignmentItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeCampaign, setActiveCampaign] = useState<CampaignAssignmentItem | null>(null)
  const [modalType, setModalType] = useState<'VIEW' | 'REPORT_SUCCESS' | 'CLICK_WARNING' | null>(null)
  const [actionLoading, setActionLoading] = useState(false)

  function statusBadge(s: string) {
    if (s === 'Phishing' || s === 'PHISHING')   return <span className="badge badge-red">{t('dashboard.phishing')}</span>
    if (s === 'Safe' || s === 'SAFE')           return <span className="badge badge-green">{t('dashboard.safe')}</span>
    if (s === 'Suspicious' || s === 'SUSPICIOUS') return <span className="badge badge-orange">{t('dashboard.suspicious')}</span>
    return <span className="badge badge-gray">{s}</span>
  }

  const loadCampaigns = () => {
    fetchMyCampaigns()
      .then(res => setMyCampaigns(res || []))
      .catch(err => console.warn('Could not fetch assigned employee campaigns:', err))
  }

  useEffect(() => {
    fetchEmpDashboard()
      .then(res => {
        setData(res)
        setLoading(false)
      })
      .catch(err => {
        console.warn('Could not fetch employee dashboard analytics:', err)
        setError(err.message || 'Failed to load live employee statistics')
        setLoading(false)
      })

    loadCampaigns()
  }, [])

  const handleOpenCampaign = async (c: CampaignAssignmentItem) => {
    setActiveCampaign(c)
    setModalType('VIEW')
    try {
      await openCampaignAssignment(c.id)
      loadCampaigns()
    } catch (err) {
      console.warn('Failed to record open state:', err)
    }
  }

  const handleResponse = async (action: 'REPORTED' | 'CLICKED' | 'IGNORED') => {
    if (!activeCampaign) return
    setActionLoading(true)
    try {
      const res = await respondToCampaignAssignment(activeCampaign.id, action)
      loadCampaigns()
      if (action === 'REPORTED') {
        setModalType('REPORT_SUCCESS')
      } else if (action === 'CLICKED') {
        setModalType('CLICK_WARNING')
      } else {
        setModalType(null)
        setActiveCampaign(null)
      }
    } catch (err) {
      console.error('Failed to submit campaign response:', err)
    } finally {
      setActionLoading(false)
    }
  }

  const kpis = [
    { id: 'security-score', label: t('dashboard.securityScore'),     value: data?.securityScore ?? '100 / 100', sub: 'Good standing',             color: 'var(--blue)',   icon: ShieldIcon },
    { id: 'total-url-scans', label: t('dashboard.totalScans'),        value: String(data?.totalUrlScans ?? 0),    sub: 'Total URL scans',            color: 'var(--blue)',   icon: LinkIcon },
    { id: 'total-email-scans', label: t('dashboard.totalScans'),      value: String(data?.totalEmailScans ?? 0),  sub: 'Total email scans',          color: 'var(--blue)',   icon: MailIcon },
    { id: 'threats-detected', label: t('dashboard.threatsDetected'),   value: String(data?.highRiskDetections ?? 0), sub: 'High risk scans',          color: 'var(--red)',    icon: AlertIcon },
    { id: 'safe-scans', label: t('dashboard.safeScans'),        value: String(data?.safeDetections ?? 0),   sub: 'Safe scans',                 color: 'var(--green)',  icon: CheckIcon },
    { id: 'rf-accuracy', label: 'RF Model Accuracy',      value: data?.rfModelAccuracy ?? '97.8%',    sub: 'Random Forest classifier',   color: 'var(--orange)', icon: CpuIcon },
    { id: 'email-accuracy', label: 'Email Detection',        value: data?.emailDetectionAccuracy ?? '96.4%', sub: 'Email classifier accuracy', color: 'var(--orange)', icon: ZapIcon },
  ]

  const riskPie = data?.riskPie ?? []
  const monthlyTrend = data?.monthlyTrend ?? []
  const recentURLs = data?.recentURLs ?? []
  const recentEmails = data?.recentEmails ?? []

  const detectionStats = [
    { label: 'Phishing URLs',     value: String(data?.phishingUrls ?? 0),    of: Math.max(1, data?.totalUrlScans ?? 0),   color: 'var(--red)' },
    { label: 'Suspicious URLs',   value: String(data?.suspiciousUrls ?? 0),  of: Math.max(1, data?.totalUrlScans ?? 0),   color: 'var(--orange)' },
    { label: 'Phishing Emails',   value: String(data?.phishingEmails ?? 0),  of: Math.max(1, data?.totalEmailScans ?? 0), color: 'var(--red)' },
    { label: 'Suspicious Emails', value: String(data?.suspiciousEmails ?? 0),of: Math.max(1, data?.totalEmailScans ?? 0), color: 'var(--orange)' },
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

      {error && (
        <div style={{ fontSize: 15, color: 'var(--red)' }}>
          {error} (Showing MongoDB live zero/empty state)
        </div>
      )}

      {/* KPI grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 12 }}>
        {kpis.map(k => (
          <div key={k.id} className="card" style={{ padding: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <k.icon color={k.color} />
              <div style={{ width: 6, height: 6, borderRadius: '50%', background: k.color }} />
            </div>
            <div className="kpi-value" style={{ color: k.color, fontSize: 20 }}>
              {loading ? '...' : k.value}
            </div>
            <div className="kpi-label">{k.label}</div>
            <div style={{ fontSize: 14, color: 'var(--text-3)', marginTop: 3 }}>{k.sub}</div>
          </div>
        ))}
      </div>

      {/* ASSIGNED SECURITY SIMULATION CAMPAIGN SECTION */}
      <div className="card" style={{ padding: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div>
            <div className="section-title" style={{ fontSize: 16, fontWeight: 800 }}>Assigned Security Awareness Campaigns</div>
            <div className="section-sub">Phishing simulations assigned to your profile by your Security Administrator</div>
          </div>
          <span className="badge badge-blue">{myCampaigns.length} Assigned</span>
        </div>

        {myCampaigns.length === 0 ? (
          <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-3)', fontSize: 15.5, background: 'var(--bg)', borderRadius: 8, border: '1px solid var(--border)' }}>
            No security awareness campaigns assigned to your profile currently.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 14 }}>
            {myCampaigns.map(c => (
              <div key={c.id} style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 8, padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text)' }}>{c.campaignName}</div>
                  <span className={`badge badge-${c.status === 'RESPONDED' ? 'green' : c.status === 'OPENED' ? 'blue' : 'orange'}`}>
                    {c.status}
                  </span>
                </div>
                <div style={{ fontSize: 15, color: 'var(--text-2)' }}>
                  <strong>Subject:</strong> {c.subject || 'Security Verification Request'}
                </div>
                <div style={{ fontSize: 14, color: 'var(--text-3)' }}>
                  <strong>Response:</strong> {c.response && c.response !== 'NONE' ? c.response : 'Pending Action'}
                </div>
                <div style={{ marginTop: 'auto', paddingTop: 8, display: 'flex', gap: 8 }}>
                  <button
                    className="btn-primary"
                    style={{ flex: 1, fontSize: 15, padding: '8px 12px', cursor: 'pointer' }}
                    onClick={() => handleOpenCampaign(c)}
                  >
                    Open Simulation
                  </button>
                  {c.response === 'NONE' && (
                    <button
                      className="btn-secondary"
                      style={{ fontSize: 15, padding: '8px 12px', color: 'var(--green)', borderColor: 'rgba(22,163,74,0.3)', cursor: 'pointer' }}
                      onClick={async () => {
                        setActiveCampaign(c)
                        await handleResponse('REPORTED')
                      }}
                    >
                      Report Phishing
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Charts row */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16 }}>

        {/* Line chart */}
        <div className="card" style={{ padding: '20px 20px 12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
            <div>
              <div className="section-title">Monthly Scan Trend</div>
              <div className="section-sub">URL and email scans per month</div>
            </div>
            <div style={{ display: 'flex', gap: 16 }}>
              {[['#2563EB', 'URL Scans'], ['#D97706', 'Email Scans']].map(([c, l]) => (
                <div key={l} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <div style={{ width: 10, height: 2, background: c, borderRadius: 1 }} />
                  <span style={{ fontSize: 14, color: 'var(--text-3)' }}>{l}</span>
                </div>
              ))}
            </div>
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={monthlyTrend} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(45,63,85,0.7)" />
              <XAxis dataKey="month" tick={{ fill: '#64748B', fontSize: 14 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#64748B', fontSize: 14 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: '#1E293B', border: '1px solid var(--border)', borderRadius: 8, fontSize: 15 }} />
              <Line type="monotone" dataKey="urls" stroke="#2563EB" strokeWidth={2} dot={false} name="URL Scans" />
              <Line type="monotone" dataKey="emails" stroke="#D97706" strokeWidth={2} dot={false} name="Email Scans" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Risk Pie */}
        <div className="card" style={{ padding: 20 }}>
          <div className="section-title" style={{ marginBottom: 4 }}>Risk Distribution</div>
          <div className="section-sub" style={{ marginBottom: 12 }}>Overall scan outcome breakdown</div>
          <div style={{ height: 130 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={riskPie} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={35} outerRadius={55} paddingAngle={3}>
                  {riskPie.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: '#1E293B', border: '1px solid var(--border)', borderRadius: 8, fontSize: 15 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
            {riskPie.map(r => (
              <div key={r.name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 15 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: r.color }} />
                  <span style={{ color: 'var(--text-2)' }}>{r.name}</span>
                </div>
                <span style={{ fontWeight: 700, color: 'var(--text)' }}>{r.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Detection breakdown metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
        {detectionStats.map(s => (
          <div key={s.label} className="card" style={{ padding: '16px 18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ fontSize: 15, color: 'var(--text-2)', fontWeight: 600 }}>{s.label}</span>
              <span style={{ fontSize: 16, fontWeight: 900, color: s.color }}>{s.value}</span>
            </div>
            <div className="progress-bar">
              <div className="progress-bar-fill" style={{ width: `${Math.min(100, Math.round((parseInt(s.value) / s.of) * 100))}%`, background: s.color }} />
            </div>
          </div>
        ))}
      </div>

      {/* Tables row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>

        {/* Recent URL Scans */}
        <div className="card" style={{ padding: '20px 0' }}>
          <div style={{ padding: '0 20px 14px' }}>
            <div className="section-title">Recent URL Scans</div>
          </div>
          {recentURLs.length === 0 ? (
            <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-3)', fontSize: 15.5 }}>
              No recent URL scans recorded in MongoDB.
            </div>
          ) : (
            <div className="table-wrapper">
              <table className="table-base">
                <thead>
                  <tr><th>URL</th><th>Risk</th><th>Status</th><th>Time</th></tr>
                </thead>
                <tbody>
                  {recentURLs.map((r, i) => (
                    <tr key={i}>
                      <td style={{ color: 'var(--text-2)', maxWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        <span style={{ fontFamily: 'monospace', fontSize: 16 }}>{r.url}</span>
                      </td>
                      <td style={{ fontWeight: 700, color: r.risk > 70 ? 'var(--red)' : r.risk > 30 ? 'var(--orange)' : 'var(--green)', fontVariantNumeric: 'tabular-nums' }}>{r.risk}</td>
                      <td>{statusBadge(r.status)}</td>
                      <td style={{ color: 'var(--text-3)', fontSize: 16 }}>{r.time}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Recent Email Scans */}
        <div className="card" style={{ padding: '20px 0' }}>
          <div style={{ padding: '0 20px 14px' }}>
            <div className="section-title">Recent Email Scans</div>
          </div>
          {recentEmails.length === 0 ? (
            <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-3)', fontSize: 15.5 }}>
              No recent email scans recorded in MongoDB.
            </div>
          ) : (
            <div className="table-wrapper">
              <table className="table-base">
                <thead>
                  <tr><th>Sender</th><th>Subject</th><th>Risk</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {recentEmails.map((r, i) => (
                    <tr key={i}>
                      <td style={{ color: 'var(--text-2)', fontFamily: 'monospace', fontSize: 15, maxWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.sender}</td>
                      <td style={{ color: 'var(--text-2)', fontSize: 16, maxWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.subject}</td>
                      <td style={{ fontWeight: 700, color: r.risk > 70 ? 'var(--red)' : r.risk > 30 ? 'var(--orange)' : 'var(--green)', fontVariantNumeric: 'tabular-nums' }}>{r.risk}</td>
                      <td>{statusBadge(r.status)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* CAMPAIGN SIMULATION MODAL */}
      {modalType === 'VIEW' && activeCampaign && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(2,6,23,0.85)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, padding: 24,
        }}>
          <div className="card" style={{ width: '100%', maxWidth: 550, padding: 28 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="badge badge-orange">Phishing Simulation</span>
                <h3 style={{ fontSize: 16, fontWeight: 800, color: 'var(--text)' }}>{activeCampaign.campaignName}</h3>
              </div>
              <button onClick={() => setModalType(null)} style={{ background: 'transparent', border: 'none', color: 'var(--text-3)', cursor: 'pointer', fontSize: 20 }}>×</button>
            </div>

            <div style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 8, padding: 18, marginBottom: 20 }}>
              <div style={{ fontSize: 15.5, color: 'var(--text-2)', marginBottom: 8 }}>
                <strong style={{ color: 'var(--text)' }}>From:</strong> security-simulation@acme-corp.internal
              </div>
              <div style={{ fontSize: 15.5, color: 'var(--text-2)', marginBottom: 12 }}>
                <strong style={{ color: 'var(--text)' }}>Subject:</strong> {activeCampaign.subject || 'Security Verification'}
              </div>
              <div style={{ fontSize: 15.5, color: 'var(--text-3)', lineHeight: 1.6, borderTop: '1px solid var(--border)', paddingTop: 12 }}>
                {activeCampaign.messageBody || 'Please click the link below to verify your corporate credentials.'}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button
                className="btn-secondary"
                style={{ fontSize: 15, cursor: 'pointer' }}
                disabled={actionLoading}
                onClick={() => handleResponse('IGNORED')}
              >
                Ignore
              </button>
              <button
                className="btn-primary"
                style={{ fontSize: 15, background: 'var(--red)', borderColor: 'var(--red)', cursor: 'pointer' }}
                disabled={actionLoading}
                onClick={() => handleResponse('CLICKED')}
              >
                Open Simulated Link
              </button>
              <button
                className="btn-primary"
                style={{ fontSize: 15, background: 'var(--green)', borderColor: 'var(--green)', cursor: 'pointer' }}
                disabled={actionLoading}
                onClick={() => handleResponse('REPORTED')}
              >
                Report Phishing
              </button>
            </div>
          </div>
        </div>
      )}

      {/* REPORT SUCCESS CONFIRMATION MODAL */}
      {modalType === 'REPORT_SUCCESS' && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(2,6,23,0.85)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, padding: 24,
        }}>
          <div className="card" style={{ width: '100%', maxWidth: 460, padding: 28, textAlign: 'center' }}>
            <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'var(--green-light)', border: '1px solid rgba(22,163,74,0.3)', color: 'var(--green)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', fontSize: 24 }}>
              ✓
            </div>
            <h3 style={{ fontSize: 18, fontWeight: 800, color: 'var(--text)', marginBottom: 8 }}>Campaign Reported</h3>
            <p style={{ fontSize: 15.5, color: 'var(--text-2)', lineHeight: 1.6, marginBottom: 20 }}>
              Thank you. This simulated phishing campaign has been successfully reported to the Security Administrator and recorded in MongoDB.
            </p>
            <button className="btn-primary" style={{ width: '100%', cursor: 'pointer' }} onClick={() => setModalType(null)}>
              Close
            </button>
          </div>
        </div>
      )}

      {/* CLICK WARNING EDUCATIONAL MODAL */}
      {modalType === 'CLICK_WARNING' && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(2,6,23,0.85)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, padding: 24,
        }}>
          <div className="card" style={{ width: '100%', maxWidth: 500, padding: 28 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--red-light)', color: 'var(--red)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, fontWeight: 800 }}>!</div>
              <h3 style={{ fontSize: 16, fontWeight: 800, color: 'var(--red)' }}>Phishing Simulation Alert</h3>
            </div>
            <p style={{ fontSize: 15.5, color: 'var(--text-2)', lineHeight: 1.6, marginBottom: 16 }}>
              You interacted with a simulated phishing message. This action has been logged for security training evaluation.
            </p>
            <div style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 8, padding: 16, marginBottom: 20 }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--orange)', marginBottom: 8 }}>Key Security Indicators Missed:</div>
              <ul style={{ fontSize: 15, color: 'var(--text-3)', paddingLeft: 18, lineHeight: 1.7, margin: 0 }}>
                <li>Unverified sender domain or suspicious external email origin</li>
                <li>Urgent tone pressuring quick account action or wire transfer</li>
                <li>Mismatched hyperlink destination URL</li>
              </ul>
            </div>
            <button className="btn-primary" style={{ width: '100%', cursor: 'pointer' }} onClick={() => setModalType(null)}>
              I Understand & Acknowledge
            </button>
          </div>
        </div>
      )}

    </div>
  )
}

function ShieldIcon({ color }: { color: string }) {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.75"><path d="M12 2L4 6v6c0 5.5 3.8 10.7 8 12 4.2-1.3 8-6.5 8-12V6L12 2z" strokeLinecap="round" strokeLinejoin="round"/></svg>
}
function LinkIcon({ color }: { color: string }) {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.75"><path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71" strokeLinecap="round"/><path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71" strokeLinecap="round"/></svg>
}
function MailIcon({ color }: { color: string }) {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.75"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 8l10 6 10-6"/></svg>
}
function AlertIcon({ color }: { color: string }) {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.75"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" strokeLinecap="round" strokeLinejoin="round"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
}
function CheckIcon({ color }: { color: string }) {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.75"><path d="M22 11.08V12a10 10 0 11-5.93-9.14" strokeLinecap="round" strokeLinejoin="round"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
}
function CpuIcon({ color }: { color: string }) {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.75"><rect x="9" y="9" width="6" height="6" rx="1"/><rect x="2" y="2" width="20" height="20" rx="2"/><line x1="9" y1="2" x2="9" y2="2"/><line x1="15" y1="2" x2="15" y2="2"/><line x1="2" y1="9" x2="2" y2="9"/><line x1="2" y1="15" x2="2" y2="15"/></svg>
}
function ZapIcon({ color }: { color: string }) {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.75"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
}
