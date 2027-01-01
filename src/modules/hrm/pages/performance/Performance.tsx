import { useState, useEffect } from 'react'
import { ChartNoAxesCombined, TrendingUp, Target, Award, Users } from 'lucide-react'
import Avatar from '../../../../components/Avatar'
import { hrmApi, BackendEmployee } from '../../../../services/api'
import { notifyInfo } from '../../../../design-system'

export default function Performance() {
  const [employees, setEmployees] = useState<BackendEmployee[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    hrmApi.getEmployees()
      .then(data => { if (data) setEmployees(data) })
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <div className="eyebrow">HR MANAGEMENT / PEOPLE ANALYTICS</div>
          <h1>Performance & KPI</h1>
          <p>Track employee performance, objectives, and departmental evaluations.</p>
        </div>
        <button className="btn btn-primary" onClick={() => notifyInfo('Performance evaluation cycle setup')}>
          + Create review cycle
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-top"><span>Active Team Members</span><span className="stat-icon purple"><Users size={18}/></span></div>
          <div className="stat-value">{employees.length}</div>
          <div className="stat-change">Active in organization</div>
        </div>
        <div className="stat-card">
          <div className="stat-top"><span>Evaluations Active</span><span className="stat-icon green"><TrendingUp size={18}/></span></div>
          <div className="stat-value">{employees.length > 0 ? employees.length : 0}</div>
          <div className="stat-change">Current review cycle</div>
        </div>
        <div className="stat-card">
          <div className="stat-top"><span>Reviews Completed</span><span className="stat-icon blue"><ChartNoAxesCombined size={18}/></span></div>
          <div className="stat-value">0</div>
          <div className="stat-change">Pending submission</div>
        </div>
        <div className="stat-card">
          <div className="stat-top"><span>Department Rating</span><span className="stat-icon orange"><Award size={18}/></span></div>
          <div className="stat-value">—</div>
          <div className="stat-change">Cycle in progress</div>
        </div>
      </div>

      <section className="panel table-panel">
        <div className="table-toolbar">
          <div>
            <h3>Employee Performance Matrix</h3>
            <p>Evaluation records linked directly to active staff profiles.</p>
          </div>
        </div>
        <div className="table-scroll">
          {loading ? (
            <div style={{ padding: '30px', textAlign: 'center', color: 'var(--text-muted)' }}>Loading employee performance data...</div>
          ) : employees.length === 0 ? (
            <div style={{ padding: '40px 20px', textAlign: 'center' }}>
              <Users size={36} style={{ margin: '0 auto 12px', color: 'var(--text-muted)', display: 'block' }} />
              <div style={{ fontWeight: 600, fontSize: '15px' }}>No employee records found</div>
              <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '4px' }}>
                Add employees in HRM to initialize performance evaluations and KPI tracking.
              </p>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>EMPLOYEE</th>
                  <th>DEPARTMENT</th>
                  <th>DESIGNATION</th>
                  <th>REVIEW STATUS</th>
                  <th>TARGET KPI</th>
                </tr>
              </thead>
              <tbody>
                {employees.map(emp => {
                  const initials = (emp.name || 'U').split(' ').map(s => s[0]).join('').slice(0, 2).toUpperCase()
                  return (
                    <tr key={emp.id || emp.empCode}>
                      <td>
                        <div className="employee-cell">
                          <Avatar initials={initials} color="violet" />
                          <div>
                            <strong>{emp.name}</strong>
                            <small>{emp.empCode}</small>
                          </div>
                        </div>
                      </td>
                      <td>{emp.department || '—'}</td>
                      <td>{emp.designation || '—'}</td>
                      <td>
                        <span className="status status-pending"><i/> Pending Evaluation</span>
                      </td>
                      <td><strong>100% Target</strong></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  )
}
