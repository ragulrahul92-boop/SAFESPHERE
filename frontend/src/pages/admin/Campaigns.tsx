import { useState, useEffect } from 'react'
import { fetchCampaigns, createCampaign, stopCampaign, CampaignItem } from '../../lib/api'

const templates = [
  'CEO Wire Transfer Request',
  'IT Support Password Reset',
  'HR Benefits Enrollment',
  'Malicious Invoice Attachment',
  'Microsoft 365 Expiry Warning',
  'AI-Generated (custom)',
]

const depts = ['All Departments', 'Finance', 'Sales', 'HR', 'Engineering', 'Marketing', 'Legal', 'Operations']

function statusBadge(s: string) {
  if (s === 'Running')   return <span className="badge badge-blue">{s}</span>
  if (s === 'Completed') return <span className="badge badge-green">{s}</span>
  if (s === 'Scheduled') return <span className="badge badge-orange">{s}</span>
  return <span className="badge badge-gray">{s}</span>
}

interface Props {
  onViewResults?: () => void
}

export default function Campaigns({ onViewResults }: Props) {
  const [campaigns, setCampaigns] = useState<CampaignItem[]>([])
  const [activeFilter, setActiveFilter] = useState('All')
  const [showCreate, setShowCreate] = useState(false)
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    name: '',
    template: templates[0],
    dept: depts[0],
    subject: 'Security Alert: Account Verification Required',
    messageBody: 'This is an official security awareness simulation from your Security Team. Please click the link to verify your credentials.',
    startDate: '',
    endDate: '',
  })

  const f = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }))

  const loadData = () => {
    fetchCampaigns()
      .then(data => {
        if (data) {
          setCampaigns(data)
        }
      })
      .catch(err => console.warn('Could not fetch campaigns from backend:', err))
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleLaunch = async () => {
    if (!form.name.trim()) return
    setLoading(true)
    try {
      let calculatedStatus = 'Running'
      if (form.startDate) {
        const todayStr = new Date().toISOString().split('T')[0]
        if (form.startDate > todayStr) {
          calculatedStatus = 'Scheduled'
        }
      }

      await createCampaign({
        name: form.name,
        template: form.template,
        dept: form.dept,
        subject: form.subject,
        messageBody: form.messageBody,
        status: calculatedStatus,
        sent: 0,
        startDate: form.startDate ? new Date(form.startDate).toISOString() : new Date().toISOString(),
        endDate: form.endDate ? new Date(form.endDate).toISOString() : undefined,
      })
      setShowCreate(false)
      setForm({
        name: '',
        template: templates[0],
        dept: depts[0],
        subject: 'Security Alert: Account Verification Required',
        messageBody: 'This is an official security awareness simulation from your Security Team. Please click the link to verify your credentials.',
        startDate: '',
        endDate: '',
      })
      loadData()
    } catch (err) {
      console.error('Failed to launch campaign:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleStop = async (id?: string) => {
    if (!id) return
    try {
      await stopCampaign(id)
      loadData()
    } catch (err) {
      console.error('Failed to stop campaign:', err)
    }
  }

  const filteredCampaigns = campaigns.filter(c => {
    if (activeFilter === 'All') return true
    return c.status.toLowerCase() === activeFilter.toLowerCase()
  })

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.02em' }}>Campaign Management</h1>
          <p style={{ fontSize: 15.5, color: 'var(--text-3)', marginTop: 4 }}>Create and manage real phishing simulation campaigns for your organization</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          {onViewResults && (
            <button className="btn-secondary" style={{ cursor: 'pointer' }} onClick={onViewResults}>
              View Campaign Results
            </button>
          )}
          <button className="btn-primary" style={{ cursor: 'pointer' }} onClick={() => setShowCreate(true)}>
            + Create Campaign
          </button>
        </div>
      </div>

      {/* Filter bar */}
      <div className="card" style={{ padding: '12px 16px', display: 'flex', gap: 8, alignItems: 'center' }}>
        <span style={{ fontSize: 15, color: 'var(--text-3)', marginRight: 4, fontWeight: 600 }}>Filter Status:</span>
        {['All', 'Running', 'Scheduled', 'Completed'].map(st => (
          <button
            key={st}
            onClick={() => setActiveFilter(st)}
            style={{
              padding: '6px 14px', borderRadius: 20, fontSize: 15, fontWeight: 600,
              border: activeFilter === st ? '1px solid var(--blue)' : '1px solid var(--border)',
              background: activeFilter === st ? 'var(--blue-light)' : 'transparent',
              color: activeFilter === st ? 'var(--blue)' : 'var(--text-2)',
              cursor: 'pointer',
            }}
          >
            {st}
          </button>
        ))}
      </div>

      {/* Campaign list */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-wrapper">
          <table className="table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15.5 }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)', textTransform: 'uppercase', fontSize: 14, color: 'var(--text-3)' }}>
              <th style={{ textAlign: 'left', padding: '14px 16px' }}>Campaign Name</th>
              <th style={{ textAlign: 'left', padding: '14px 16px' }}>Template</th>
              <th style={{ textAlign: 'left', padding: '14px 16px' }}>Department</th>
              <th style={{ textAlign: 'center', padding: '14px 16px' }}>Targeted Recipients</th>
              <th style={{ textAlign: 'left', padding: '14px 16px' }}>Status</th>
              <th style={{ textAlign: 'right', padding: '14px 16px' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredCampaigns.length > 0 ? (
              filteredCampaigns.map(c => (
                <tr key={c.id || c.name} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '14px 16px', fontWeight: 600, color: 'var(--text)' }}>{c.name}</td>
                  <td style={{ padding: '14px 16px', color: 'var(--text-2)' }}>{c.template}</td>
                  <td style={{ padding: '14px 16px', color: 'var(--text-2)' }}>{c.dept}</td>
                  <td style={{ padding: '14px 16px', textAlign: 'center', fontWeight: 700, color: 'var(--blue)' }}>{c.sent}</td>
                  <td style={{ padding: '14px 16px' }}>{statusBadge(c.status)}</td>
                  <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                      {onViewResults && (
                        <button
                          onClick={onViewResults}
                          style={{ fontSize: 15, color: 'var(--blue)', background: 'transparent', border: 'none', cursor: 'pointer', fontWeight: 600 }}
                        >
                          Results
                        </button>
                      )}
                      {c.status !== 'Completed' && (
                        <button
                          onClick={() => handleStop(c.id)}
                          style={{ fontSize: 15, color: 'var(--red)', background: 'transparent', border: 'none', cursor: 'pointer' }}
                        >
                          Stop
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '32px', color: 'var(--text-3)' }}>
                  No campaigns found in database. Click "+ Create Campaign" to launch a new phishing simulation.
                </td>
              </tr>
            )}
          </tbody>
        </table>
        </div>
      </div>

      {/* Create modal */}
      {showCreate && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(2,6,23,0.8)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, padding: 24,
        }}>
          <div className="card" style={{ width: '100%', maxWidth: 600, padding: 28, maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22 }}>
              <h2 style={{ fontSize: 16, fontWeight: 800, color: 'var(--text)' }}>Create New Campaign</h2>
              <button onClick={() => setShowCreate(false)} style={{ background: 'transparent', border: 'none', color: 'var(--text-3)', cursor: 'pointer', fontSize: 20, lineHeight: 1 }}>×</button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label className="field-label">Campaign Name</label>
                <input className="field-input" placeholder="e.g. Real Security Awareness Test" value={form.name} onChange={e => f('name', e.target.value)} />
              </div>

              <div>
                <label className="field-label">Email Template</label>
                <select className="field-select" value={form.template} onChange={e => f('template', e.target.value)}>
                  {templates.map(t => <option key={t}>{t}</option>)}
                </select>
              </div>

              <div>
                <label className="field-label">Simulation Subject</label>
                <input className="field-input" placeholder="e.g. Account Security Verification" value={form.subject} onChange={e => f('subject', e.target.value)} />
              </div>

              <div>
                <label className="field-label">Simulation Body Message</label>
                <textarea
                  className="field-input"
                  style={{ minHeight: 70, resize: 'vertical' }}
                  placeholder="Enter simulated phishing message content..."
                  value={form.messageBody}
                  onChange={e => f('messageBody', e.target.value)}
                />
              </div>

              <div>
                <label className="field-label">Target Department</label>
                <select className="field-select" value={form.dept} onChange={e => f('dept', e.target.value)}>
                  {depts.map(d => <option key={d}>{d}</option>)}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <div>
                  <label className="field-label">Start Date</label>
                  <input className="field-input" type="date" value={form.startDate} onChange={e => f('startDate', e.target.value)} />
                </div>
                <div>
                  <label className="field-label">End Date</label>
                  <input className="field-input" type="date" value={form.endDate} onChange={e => f('endDate', e.target.value)} />
                </div>
              </div>

              <div style={{ paddingTop: 8, display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                <button className="btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
                <button className="btn-primary" onClick={handleLaunch} disabled={loading}>
                  {loading ? 'Launching...' : 'Launch Campaign'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
