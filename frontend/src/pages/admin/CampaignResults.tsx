import { useState, useEffect } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { fetchCampaigns, fetchCampaignResults, CampaignItem, CampaignResultsData } from '../../lib/api'

export default function CampaignResults() {
  const [campaignList, setCampaignList] = useState<CampaignItem[]>([])
  const [selectedCampaign, setSelectedCampaign] = useState<string>('')
  const [resultsData, setResultsData] = useState<CampaignResultsData | null>(null)

  const loadCampaigns = () => {
    fetchCampaigns()
      .then(cList => {
        if (cList && cList.length > 0) {
          setCampaignList(cList)
          if (!selectedCampaign) {
            setSelectedCampaign(cList[0].name)
          }
        }
      })
      .catch(err => console.warn('Could not fetch campaign list:', err))
  }

  const loadResults = () => {
    if (!selectedCampaign) return
    fetchCampaignResults(selectedCampaign)
      .then(res => {
        setResultsData(res)
      })
      .catch(err => console.warn('Could not fetch campaign results:', err))
  }

  useEffect(() => {
    loadCampaigns()
  }, [])

  useEffect(() => {
    loadResults()
    // REAL-TIME POLLING: Poll results every 4 seconds to reflect employee interactions live
    const interval = setInterval(() => {
      loadResults()
    }, 4000)
    return () => clearInterval(interval)
  }, [selectedCampaign])

  const sent = resultsData ? resultsData.sent : 0
  const opened = resultsData ? resultsData.opened : 0
  const clicked = resultsData ? resultsData.clicked : 0
  const reported = resultsData ? resultsData.reported : 0
  const ignored = resultsData ? resultsData.ignored : 0

  const openRate   = sent > 0 ? Math.round((opened / sent) * 100) : 0
  const clickRate  = sent > 0 ? Math.round((clicked / sent) * 100) : 0
  const reportRate = sent > 0 ? Math.round((reported / sent) * 100) : 0
  const ignoreRate = sent > 0 ? Math.round((ignored / sent) * 100) : 0

  const deptResults = resultsData?.deptResults || []
  const topEmployees = resultsData?.topEmployees || []
  const employeeAssignments = resultsData?.employeeAssignments || []

  const campaignDuration = resultsData?.campaignDuration || '0 days'
  const avgTimeToClick = resultsData?.avgTimeToClick || '0 minutes'
  const susceptibilityRate = resultsData?.susceptibilityRate || '0%'
  const awarenessImprovement = resultsData?.awarenessImprovement || '0%'

  const handleExportCSV = () => {
    const csvRows: string[][] = []
    csvRows.push(['Campaign Results Report'])
    csvRows.push(['Campaign Name', selectedCampaign || 'Default Campaign'])
    csvRows.push(['Status', resultsData?.status || 'Completed'])
    csvRows.push([])
    csvRows.push(['SUMMARY METRICS'])
    csvRows.push(['Targeted Sent', String(sent)])
    csvRows.push(['Opened', String(opened), `${openRate}%`])
    csvRows.push(['Clicked', String(clicked), `${clickRate}%`])
    csvRows.push(['Reported', String(reported), `${reportRate}%`])
    csvRows.push(['Ignored', String(ignored), `${ignoreRate}%`])
    csvRows.push([])
    csvRows.push(['EMPLOYEE ASSIGNMENTS DETAIL'])
    csvRows.push(['Employee', 'Email', 'Department', 'Status', 'Opened', 'Response', 'Time'])
    employeeAssignments.forEach(a => {
      csvRows.push([a.name, a.email, a.dept, a.status, a.opened ? 'Yes' : 'No', a.response, a.time])
    })

    const csvContent = 'data:text/csv;charset=utf-8,' + csvRows.map(e => e.map(val => `"${val}"`).join(',')).join('\n')
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `${(selectedCampaign || 'Campaign').replace(/\s+/g, '_')}_Results.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const handleExportPDF = () => {
    window.print()
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.02em' }}>Campaign Results</h1>
          <p style={{ fontSize: 15.5, color: 'var(--text-3)', marginTop: 4 }}>Real-time performance analytics for phishing simulations</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 15, color: 'var(--green)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--green)', display: 'inline-block' }} /> Live Updates Active
          </span>
          <select
            className="field-select"
            style={{ width: 280 }}
            value={selectedCampaign}
            onChange={e => setSelectedCampaign(e.target.value)}
          >
            {campaignList.length > 0 ? (
              campaignList.map(c => <option key={c.id || c.name} value={c.name}>{c.name}</option>)
            ) : (
              <option value="">No Campaigns Found</option>
            )}
          </select>
        </div>
      </div>

      {/* Summary metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 14 }}>
        {[
          { label: 'Targeted Sent', value: sent,     color: 'var(--blue)',   pct: '100%' },
          { label: 'Opened',        value: opened,   color: 'var(--orange)', pct: `${openRate}%` },
          { label: 'Clicked',       value: clicked,  color: 'var(--red)',    pct: `${clickRate}%` },
          { label: 'Reported',      value: reported, color: 'var(--green)',  pct: `${reportRate}%` },
          { label: 'Ignored',       value: ignored,  color: 'var(--text-3)', pct: `${ignoreRate}%` },
        ].map(s => (
          <div key={s.label} className="card" style={{ padding: '18px 20px' }}>
            <div style={{ fontSize: 26, fontWeight: 900, color: s.color, letterSpacing: '-0.03em' }}>{s.value}</div>
            <div style={{ fontSize: 15, color: 'var(--text-2)', marginTop: 4 }}>{s.label}</div>
            <div style={{ marginTop: 10 }}>
              <div className="progress-bar">
                <div className="progress-bar-fill" style={{ width: s.pct, background: s.color }} />
              </div>
              <div style={{ fontSize: 14, color: s.color, marginTop: 4, fontWeight: 600 }}>{s.pct} of total</div>
            </div>
          </div>
        ))}
      </div>

      {/* Dept chart + employee performance */}
      <div style={{ display: 'grid', gridTemplateColumns: '3fr 2fr', gap: 16 }}>

        <div className="card" style={{ padding: '20px 20px 10px' }}>
          <div className="section-title" style={{ marginBottom: 4 }}>Department Comparison</div>
          <div className="section-sub" style={{ marginBottom: 16 }}>Click vs report count by department</div>
          <ResponsiveContainer width="100%" height={210}>
            <BarChart data={deptResults} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(45,63,85,0.7)" />
              <XAxis dataKey="dept" tick={{ fill: '#64748B', fontSize: 14 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#64748B', fontSize: 14 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: '#1E293B', border: '1px solid var(--border)', borderRadius: 8, fontSize: 15 }} />
              <Bar dataKey="clicked"  fill="var(--red)"   radius={[4,4,0,0]} name="Clicked" />
              <Bar dataKey="reported" fill="var(--green)" radius={[4,4,0,0]} name="Reported" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card" style={{ padding: 20 }}>
          <div className="section-title" style={{ marginBottom: 16 }}>Top Responding Employees</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 220, overflowY: 'auto' }}>
            {topEmployees.length > 0 ? (
              topEmployees.map((e, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', background: 'var(--bg)', borderRadius: 8, border: '1px solid var(--border)' }}>
                  <div style={{
                    width: 30, height: 30, borderRadius: '50%', flexShrink: 0,
                    background: e.action === 'Reported' ? 'var(--green-light)' : 'var(--red-light)',
                    border: `1px solid ${e.action === 'Reported' ? 'rgba(22,163,74,0.25)' : 'rgba(220,38,38,0.25)'}`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 14, fontWeight: 700, color: e.action === 'Reported' ? 'var(--green)' : 'var(--red)',
                  }}>{e.avatar}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 15.5, fontWeight: 600, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.name}</div>
                    <div style={{ fontSize: 14, color: 'var(--text-3)' }}>{e.dept}</div>
                  </div>
                  <span className={`badge badge-${e.action === 'Reported' ? 'green' : 'red'}`}>{e.action}</span>
                </div>
              ))
            ) : (
              <div style={{ fontSize: 15.5, color: 'var(--text-3)', textAlign: 'center', padding: '30px 0' }}>No responses recorded yet</div>
            )}
          </div>
        </div>
      </div>

      {/* Requirement #12: Detailed User-Level Assignment Table */}
      <div className="card" style={{ padding: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div>
            <div className="section-title">User-Level Recipient Results</div>
            <div className="section-sub">Persisted campaign assignment status for individual employees</div>
          </div>
          <span className="badge badge-blue">{employeeAssignments.length} Target Employees</span>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15.5 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)', textTransform: 'uppercase', fontSize: 14, color: 'var(--text-3)' }}>
                <th style={{ textAlign: 'left', padding: '10px 12px' }}>Employee</th>
                <th style={{ textAlign: 'left', padding: '10px 12px' }}>Department</th>
                <th style={{ textAlign: 'left', padding: '10px 12px' }}>Status</th>
                <th style={{ textAlign: 'center', padding: '10px 12px' }}>Opened</th>
                <th style={{ textAlign: 'left', padding: '10px 12px' }}>Response</th>
                <th style={{ textAlign: 'left', padding: '10px 12px' }}>Response Time</th>
              </tr>
            </thead>
            <tbody>
              {employeeAssignments.length > 0 ? (
                employeeAssignments.map(a => (
                  <tr key={a.id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '12px 12px' }}>
                      <div style={{ fontWeight: 600, color: 'var(--text)' }}>{a.name}</div>
                      <div style={{ fontSize: 14, color: 'var(--text-3)' }}>{a.email}</div>
                    </td>
                    <td style={{ padding: '12px 12px', color: 'var(--text-2)' }}>{a.dept}</td>
                    <td style={{ padding: '12px 12px' }}>
                      <span className={`badge badge-${a.status === 'RESPONDED' || a.status === 'COMPLETED' ? 'green' : (a.status === 'OPENED' ? 'blue' : 'gray')}`}>
                        {a.status}
                      </span>
                    </td>
                    <td style={{ padding: '12px 12px', textAlign: 'center' }}>
                      {a.opened ? (
                        <span style={{ color: 'var(--green)', fontWeight: 700 }}>✓ Yes</span>
                      ) : (
                        <span style={{ color: 'var(--text-3)' }}>No</span>
                      )}
                    </td>
                    <td style={{ padding: '12px 12px' }}>
                      {a.response === 'REPORTED' ? (
                        <span className="badge badge-green">REPORTED</span>
                      ) : a.response === 'CLICKED' ? (
                        <span className="badge badge-red">CLICKED</span>
                      ) : a.response === 'IGNORED' ? (
                        <span className="badge badge-gray">IGNORED</span>
                      ) : (
                        <span style={{ color: 'var(--text-3)' }}>Pending</span>
                      )}
                    </td>
                    <td style={{ padding: '12px 12px', color: 'var(--text-3)', fontSize: 15 }}>{a.time}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '24px', color: 'var(--text-3)' }}>
                    No recipient assignment records found for this campaign.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Campaign stats summary */}
      <div className="card" style={{ padding: 20 }}>
        <div className="section-title" style={{ marginBottom: 16 }}>Campaign Statistics</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
          {[
            { label: 'Campaign Duration',        value: campaignDuration },
            { label: 'Avg. Time to Click',       value: avgTimeToClick },
            { label: 'Susceptibility Rate',       value: susceptibilityRate },
            { label: 'Awareness Improvement',    value: awarenessImprovement },
          ].map(s => (
            <div key={s.label} style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 8, padding: '14px 16px' }}>
              <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>{s.label}</div>
              <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.02em' }}>{s.value}</div>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 16, display: 'flex', gap: 10 }}>
          <button className="btn-secondary" style={{ fontSize: 15, cursor: 'pointer' }} onClick={handleExportPDF}>Export PDF Report</button>
          <button className="btn-secondary" style={{ fontSize: 15, cursor: 'pointer' }} onClick={handleExportCSV}>Export CSV</button>
        </div>
      </div>
    </div>
  )
}
