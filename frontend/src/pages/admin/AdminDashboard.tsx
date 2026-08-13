import { useEffect, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { fetchAdminDashboard, AdminDashboardData } from '../../lib/api'

export default function AdminDashboard() {
  const [data, setData] = useState<AdminDashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchAdminDashboard()
      .then(res => {
        setData(res)
        setLoading(false)
      })
      .catch(err => {
        console.warn('Could not fetch dashboard analytics:', err)
        setError(err.message || 'Failed to load live statistics')
        setLoading(false)
      })
  }, [])

  const kpis = [
    { label: 'Total Users',             value: String(data?.totalUsers ?? 0),           color: 'var(--blue)',   icon: '👥' },
    { label: 'Total Campaigns',         value: String(data?.totalCampaigns ?? 0),       color: 'var(--orange)', icon: '🎯' },
    { label: 'Training Completion',     value: data?.trainingCompletion ?? '0%',       color: 'var(--green)',  icon: '📚' },
    { label: 'High-Risk Employees',     value: String(data?.highRiskEmployees ?? 0),   color: 'var(--red)',    icon: '⚠️' },
  ]

  const deptData = data?.deptData ?? []
  const recentActivities = data?.recentActivities ?? []
  const urlStats = data?.urlStats ?? []

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div>
        <h1 style={{ fontSize: 20, fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.02em' }}>Admin Dashboard</h1>
        <p style={{ fontSize: 15.5, color: 'var(--text-3)', marginTop: 4 }}>Organization-wide security overview</p>
        {error && (
          <div style={{ fontSize: 15, color: 'var(--red)', marginTop: 6 }}>
            {error} (Showing MongoDB live zero/empty state)
          </div>
        )}
      </div>

      {/* KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
        {kpis.map(k => (
          <div key={k.label} className="card" style={{ padding: 20, display: 'flex', alignItems: 'flex-start', gap: 14 }}>
            <span style={{ fontSize: 24 }}>{k.icon}</span>
            <div>
              <div style={{ fontSize: 24, fontWeight: 900, color: k.color, letterSpacing: '-0.03em', lineHeight: 1 }}>
                {loading ? '...' : k.value}
              </div>
              <div style={{ fontSize: 15, color: 'var(--text-2)', marginTop: 5 }}>{k.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div style={{ display: 'grid', gridTemplateColumns: '3fr 2fr', gap: 16 }}>

        {/* URL/Email scan stats */}
        <div className="card" style={{ padding: '20px 20px 10px' }}>
          <div className="section-title" style={{ marginBottom: 4 }}>URL Scan Statistics</div>
          <div className="section-sub" style={{ marginBottom: 16 }}>Monthly scans vs phishing detections</div>
          {urlStats.length === 0 ? (
            <div style={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-3)', fontSize: 15.5 }}>
              No scan activity recorded yet in MongoDB.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={urlStats} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(45,63,85,0.7)" />
                <XAxis dataKey="month" tick={{ fill: '#64748B', fontSize: 14 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#64748B', fontSize: 14 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: '#1E293B', border: '1px solid var(--border)', borderRadius: 8, fontSize: 15 }} />
                <Bar dataKey="scans"    fill="var(--blue)" radius={[4,4,0,0]} name="Total Scans" />
                <Bar dataKey="phishing" fill="var(--red)"  radius={[4,4,0,0]} name="Phishing" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Department risk */}
        <div className="card" style={{ padding: 20 }}>
          <div className="section-title" style={{ marginBottom: 4 }}>Department Risk Score</div>
          <div className="section-sub" style={{ marginBottom: 16 }}>Risk level by department</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {deptData.length === 0 ? (
              <div style={{ padding: '20px 0', textAlign: 'center', color: 'var(--text-3)', fontSize: 15.5 }}>
                No department risk data in MongoDB yet.
              </div>
            ) : (
              deptData.map(d => (
                <div key={d.dept}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                    <span style={{ fontSize: 15, color: 'var(--text-2)' }}>{d.dept}</span>
                    <div style={{ display: 'flex', gap: 12 }}>
                      <span style={{ fontSize: 14, color: 'var(--text-3)' }}>Training: <strong style={{ color: 'var(--text)' }}>{d.completion}%</strong></span>
                      <span style={{ fontSize: 15, fontWeight: 700, color: d.risk > 70 ? 'var(--red)' : d.risk > 50 ? 'var(--orange)' : 'var(--green)' }}>{d.risk}</span>
                    </div>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-bar-fill" style={{ width: `${d.risk}%`, background: d.risk > 70 ? 'var(--red)' : d.risk > 50 ? 'var(--orange)' : 'var(--green)' }} />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent activities */}
      <div className="card" style={{ padding: '20px 0' }}>
        <div style={{ padding: '0 20px 14px' }}>
          <div className="section-title">Recent Activities</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {recentActivities.length === 0 ? (
            <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-3)', fontSize: 15.5 }}>
              No recent events logged in MongoDB.
            </div>
          ) : (
            recentActivities.map((a, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 20px', borderBottom: i < recentActivities.length - 1 ? '1px solid rgba(45,63,85,0.4)' : 'none' }}>
                <div style={{ width: 7, height: 7, borderRadius: '50%', background: a.color, flexShrink: 0 }} />
                <span style={{ fontSize: 14, fontWeight: 600, color: a.color, flexShrink: 0, minWidth: 72 }}>{a.type}</span>
                <span style={{ fontSize: 15.5, color: 'var(--text)', flex: 1 }}>{a.desc}</span>
                <span style={{ fontSize: 15, color: 'var(--text-3)', flexShrink: 0 }}>{a.user}</span>
                <span style={{ fontSize: 14, color: 'var(--text-3)', flexShrink: 0 }}>{a.time}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
