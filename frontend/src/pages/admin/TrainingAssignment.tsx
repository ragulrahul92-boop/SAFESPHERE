import { useEffect, useState, useCallback } from 'react'
import {
  fetchEmployeeProgress,
  assignTraining,
  EmployeeTrainingProgressItem,
  AssignTrainingPayload
} from '../../lib/api'

const modules = [
  { id: 1, title: 'Email Security Fundamentals', icon: '📧', level: 'Beginner',     duration: '45 min' },
  { id: 2, title: 'URL Safety & Identification',  icon: '🔗', level: 'Beginner',     duration: '35 min' },
  { id: 3, title: 'Password Security & MFA',      icon: '🔐', level: 'Beginner',     duration: '30 min' },
  { id: 4, title: 'Social Engineering Defense',   icon: '🧠', level: 'Intermediate', duration: '60 min' },
  { id: 5, title: 'QR Code Phishing',             icon: '📱', level: 'Intermediate', duration: '40 min' },
  { id: 6, title: 'Smishing — SMS Attacks',       icon: '💬', level: 'Intermediate', duration: '35 min' },
  { id: 7, title: 'Vishing — Voice Phishing',     icon: '📞', level: 'Advanced',     duration: '50 min' },
]

const depts = ['All Departments', 'Finance', 'Sales', 'HR', 'Engineering', 'Operations', 'Marketing', 'Legal']

export default function TrainingAssignment() {
  const [employees, setEmployees] = useState<EmployeeTrainingProgressItem[]>([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<number[]>([])
  const [deptFilter, setDeptFilter] = useState('All Departments')
  const [assignModal, setAssignModal] = useState(false)
  const [assignModule, setAssignModule] = useState(modules[0].id)
  const [assignDept, setAssignDept] = useState('All Departments')
  const [dueDate, setDueDate] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const loadData = useCallback(async (isInitial = false) => {
    if (isInitial) setLoading(true)
    try {
      const data = await fetchEmployeeProgress(deptFilter)
      setEmployees(data)
    } catch (err: any) {
      console.error('Failed to fetch employee training progress:', err)
      setErrorMsg('Failed to load employee progress from server.')
    } finally {
      if (isInitial) setLoading(false)
    }
  }, [deptFilter])

  useEffect(() => {
    loadData(true)
    const interval = setInterval(() => {
      loadData(false)
    }, 4000)
    return () => clearInterval(interval)
  }, [loadData])

  const toggle = (i: number) => setSelected(s => s.includes(i) ? s.filter(x => x !== i) : [...s, i])

  const handleAssignSubmit = async () => {
    setSubmitting(true)
    setErrorMsg(null)
    setSuccessMsg(null)
    try {
      const selectedModuleObj = modules.find(m => m.id === assignModule)
      const payload: AssignTrainingPayload = {
        moduleId: assignModule,
        moduleName: selectedModuleObj ? selectedModuleObj.title : `Module ${assignModule}`,
        dept: assignDept === 'Selected Employees' ? 'All Departments' : assignDept,
        dueDate: dueDate || undefined
      }

      if (assignDept === 'Selected Employees' && selected.length > 0) {
        payload.targetUserEmails = selected.map(idx => employees[idx]?.email).filter(Boolean) as string[]
      }

      await assignTraining(payload)
      setSuccessMsg(`Successfully assigned '${payload.moduleName}' training!`)
      setAssignModal(false)
      setSelected([])
      await loadData(false)
    } catch (err: any) {
      console.error('Assign training error:', err)
      setErrorMsg(err.message || 'Failed to assign training.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.02em' }}>Training Assignment</h1>
          <p style={{ fontSize: 15.5, color: 'var(--text-3)', marginTop: 4 }}>Assign security training modules to employees</p>
        </div>
        <button className="btn-primary" onClick={() => { setAssignDept(deptFilter); setAssignModal(true); }}>+ Assign Training</button>
      </div>

      {successMsg && (
        <div style={{ padding: '12px 16px', borderRadius: 8, background: 'var(--green-light)', border: '1px solid var(--green)', color: 'var(--green)', fontSize: 15.5, fontWeight: 600 }}>
          ✓ {successMsg}
        </div>
      )}

      {errorMsg && (
        <div style={{ padding: '12px 16px', borderRadius: 8, background: 'var(--red-light)', border: '1px solid var(--red)', color: 'var(--red)', fontSize: 15.5, fontWeight: 600 }}>
          ⚠️ {errorMsg}
        </div>
      )}

      {/* Training modules */}
      <div className="card" style={{ padding: 20 }}>
        <div className="section-title" style={{ marginBottom: 14 }}>Available Modules</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
          {modules.map(m => (
            <div key={m.id} style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 8, padding: '13px 14px' }}>
              <div style={{ fontSize: 20, marginBottom: 8 }}>{m.icon}</div>
              <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text)', lineHeight: 1.3, marginBottom: 6 }}>{m.title}</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <span className={`badge badge-${m.level === 'Beginner' ? 'green' : m.level === 'Intermediate' ? 'blue' : 'orange'}`}>{m.level}</span>
                <span className="badge badge-gray">⏱ {m.duration}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Employee assignment table */}
      <div className="card" style={{ padding: '20px 0' }}>
        <div style={{ padding: '0 20px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div className="section-title">Employee Progress</div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            {selected.length > 0 && (
              <button className="btn-primary" style={{ fontSize: 15 }} onClick={() => { setAssignDept('Selected Employees'); setAssignModal(true); }}>
                Assign to {selected.length} selected
              </button>
            )}
            <select className="field-select" style={{ width: 180 }} value={deptFilter} onChange={e => setDeptFilter(e.target.value)}>
              {depts.map(d => <option key={d}>{d}</option>)}
            </select>
          </div>
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-3)' }}>Loading employee progress from MongoDB...</div>
        ) : employees.length === 0 ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-3)' }}>No employees found for department '{deptFilter}'.</div>
        ) : (
          <div className="table-wrapper">
            <table className="table-base">
            <thead>
              <tr>
                <th style={{ width: 40 }}><input type="checkbox" onChange={e => setSelected(e.target.checked ? employees.map((_, i) => i) : [])} /></th>
                <th>Employee</th><th>Department</th><th>Risk Level</th><th>Completed</th><th>In Progress</th><th>Completion Rate</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((emp, i) => {
                const completedCount = emp.completions ? emp.completions.length : (emp.completedCount || 0)
                const inProgressCount = emp.inProgress ? emp.inProgress.length : (emp.inProgressCount || 0)
                const rateNum = parseInt(emp.completionRate) || 0

                return (
                  <tr key={emp.email || i}>
                    <td><input type="checkbox" checked={selected.includes(i)} onChange={() => toggle(i)} /></td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                        <div style={{
                          width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
                          background: 'var(--blue-light)', border: '1px solid rgba(37,99,235,0.2)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: 13.5, fontWeight: 700, color: 'var(--blue)',
                        }}>{emp.name ? emp.name.split(' ').map(n => n[0]).join('') : 'U'}</div>
                        <div>
                          <div style={{ fontSize: 15.5, fontWeight: 600, color: 'var(--text)' }}>{emp.name}</div>
                          <div style={{ fontSize: 14, color: 'var(--text-3)', fontFamily: 'monospace' }}>{emp.email}</div>
                        </div>
                      </div>
                    </td>
                    <td><span className="badge badge-gray">{emp.dept || 'General'}</span></td>
                    <td><span className={`badge badge-${emp.risk === 'High' ? 'red' : emp.risk === 'Medium' ? 'orange' : 'green'}`}>{emp.risk || 'Low'}</span></td>
                    <td style={{ color: 'var(--green)', fontWeight: 600 }}>{completedCount}/{modules.length}</td>
                    <td style={{ color: 'var(--orange)', fontWeight: 600 }}>{inProgressCount}</td>
                    <td style={{ minWidth: 140 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div className="progress-bar" style={{ flex: 1 }}>
                          <div className="progress-bar-fill" style={{ width: `${rateNum}%`, background: rateNum >= 80 ? 'var(--green)' : rateNum >= 50 ? 'var(--blue)' : 'var(--orange)' }} />
                        </div>
                        <span style={{ fontSize: 14, color: 'var(--text-2)', flexShrink: 0 }}>{emp.completionRate || '0%'}</span>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          </div>
        )}
      </div>

      {/* Assign modal */}
      {assignModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(2,6,23,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 24 }}>
          <div className="card" style={{ width: '100%', maxWidth: 480, padding: 28 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 22 }}>
              <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text)' }}>Assign Training Module</h2>
              <button onClick={() => setAssignModal(false)} style={{ background: 'transparent', border: 'none', color: 'var(--text-3)', cursor: 'pointer', fontSize: 20 }}>×</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label className="field-label">Training Module</label>
                <select className="field-select" value={assignModule} onChange={e => setAssignModule(+e.target.value)}>
                  {modules.map(m => <option key={m.id} value={m.id}>{m.title}</option>)}
                </select>
              </div>
              <div>
                <label className="field-label">Assign To</label>
                <select className="field-select" value={assignDept} onChange={e => setAssignDept(e.target.value)}>
                  {depts.map(d => <option key={d} value={d}>{d}</option>)}
                  {selected.length > 0 && <option value="Selected Employees">Selected Employees ({selected.length})</option>}
                </select>
              </div>
              <div>
                <label className="field-label">Deadline</label>
                <input className="field-input" type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} />
              </div>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', paddingTop: 4 }}>
                <button className="btn-secondary" onClick={() => setAssignModal(false)} disabled={submitting}>Cancel</button>
                <button className="btn-primary" onClick={handleAssignSubmit} disabled={submitting}>
                  {submitting ? 'Assigning...' : 'Assign'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
