import { useState, useEffect, useMemo } from 'react'
import { FileCheck, Plus, CheckCircle2, AlertCircle, Clock, ShieldCheck, Users, X, Check, Loader2 } from 'lucide-react'
import { hrmApi, BackendAcknowledgement } from '../../../../services/api'
import { useAuth } from '../../../../platform/useAuth'
import { notifyError, notifyWarning } from '../../../../design-system'

export default function Acknowledgement() {
  const { currentUser } = useAuth()
  const [items, setItems] = useState<BackendAcknowledgement[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'Workplace Safety',
    targetDepartment: 'All Departments',
    totalTarget: 24,
    dueDate: '2026-11-30'
  })

  const showToast = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 3000)
  }

  const loadData = () => {
    setLoading(true)
    hrmApi.getAcknowledgements()
      .then(data => {
        if (data) setItems(data)
      })
      .catch(err => console.error('Failed to load acknowledgements', err))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleAcknowledge = async (id: number, title: string) => {
    try {
      await hrmApi.acknowledge(id)
      showToast(`Acknowledged: "${title}" by ${currentUser?.displayName}`)
      loadData()
    } catch (err: any) {
      notifyError(err.message || 'Failed to acknowledge')
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.title.trim()) {
      notifyWarning('Title is required.')
      return
    }

    setSaving(true)
    try {
      await hrmApi.saveAcknowledgement({
        title: formData.title,
        description: formData.description,
        category: formData.category,
        targetDepartment: formData.targetDepartment,
        acknowledgedCount: 0,
        totalTarget: formData.totalTarget,
        status: 'Active',
        dueDate: formData.dueDate
      })
      showToast('New policy / acknowledgement published')
      setModalOpen(false)
      setFormData({
        title: '',
        description: '',
        category: 'Workplace Safety',
        targetDepartment: 'All Departments',
        totalTarget: 24,
        dueDate: '2026-11-30'
      })
      loadData()
    } catch (err: any) {
      notifyError(err.message || 'Failed to save acknowledgement')
    } finally {
      setSaving(false)
    }
  }

  const stats = useMemo(() => {
    const total = items.length
    const active = items.filter(x => x.status === 'Active').length
    const completed = items.filter(x => x.status === 'Completed').length
    const totalSignatures = items.reduce((acc, x) => acc + (x.acknowledgedCount || 0), 0)
    return { total, active, completed, totalSignatures }
  }, [items])

  return (
    <div className="page-stack">
      {toast && (
        <div className="erp-toast">
          <CheckCircle2 size={16} />
          <span>{toast}</span>
        </div>
      )}

      <div className="page-heading">
        <div>
          <div className="eyebrow">HR MANAGEMENT · COMPLIANCE &amp; ACKNOWLEDGEMENT</div>
          <h1>Policy &amp; Document Acknowledgements</h1>
          <p>Track employee acknowledgements for factory safety protocols, codes of conduct, and salary slips.</p>
        </div>
        <div className="heading-actions">
          <button className="btn btn-secondary btn-compact" onClick={loadData}>
            Refresh
          </button>
          <button className="btn btn-primary" onClick={() => setModalOpen(true)}>
            <Plus size={16} /> Publish Policy Document
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Active Policies</span>
            <div className="stat-icon amber"><Clock size={18} /></div>
          </div>
          <div className="stat-value">{stats.active.toString().padStart(2, '0')}</div>
          <div className="stat-change">Tracking employee signatures</div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Completed Compliance</span>
            <div className="stat-icon green"><CheckCircle2 size={18} /></div>
          </div>
          <div className="stat-value">{stats.completed.toString().padStart(2, '0')}</div>
          <div className="stat-change">100% personnel signed</div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Total Signatures Recorded</span>
            <div className="stat-icon purple"><ShieldCheck size={18} /></div>
          </div>
          <div className="stat-value">{stats.totalSignatures}</div>
          <div className="stat-change">Legally binding electronic logs</div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Target Staff Pool</span>
            <div className="stat-icon blue"><Users size={18} /></div>
          </div>
          <div className="stat-value">24</div>
          <div className="stat-change">Active personnel directory</div>
        </div>
      </div>

      <section className="panel table-panel">
        <div className="data-toolbar">
          <div>
            <h3>Compliance &amp; Policy Registry <span className="count-pill">{items.length}</span></h3>
            <p>Direct view of documents persisted in PostgreSQL database.</p>
          </div>
          <button className="btn btn-secondary" onClick={loadData}>
            Refresh
          </button>
        </div>

        <div className="table-wrap">
          {loading ? (
            <div style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              <Loader2 size={26} className="spin" style={{ margin: '0 auto 0.5rem' }} />
              Loading acknowledgements...
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th style={{ minWidth: '260px' }}>DOCUMENT / POLICY</th>
                  <th style={{ minWidth: '160px' }}>CATEGORY</th>
                  <th style={{ minWidth: '160px' }}>TARGET SCOPE</th>
                  <th style={{ minWidth: '180px' }}>COMPLIANCE PROGRESS</th>
                  <th style={{ minWidth: '110px' }}>DUE DATE</th>
                  <th style={{ minWidth: '110px' }}>STATUS</th>
                  <th style={{ minWidth: '160px', textAlign: 'right' }}>ACTION</th>
                </tr>
              </thead>
              <tbody>
                {items.map(ack => {
                  const percent = ack.totalTarget > 0 ? Math.round((ack.acknowledgedCount / ack.totalTarget) * 100) : 0
                  return (
                    <tr key={ack.id}>
                      <td style={{ maxWidth: '340px' }}>
                        <div><strong style={{ color: 'var(--text-primary)' }}>{ack.title}</strong></div>
                        <small className="sub-cell" style={{ display: 'block', marginTop: '3px' }}>
                          {ack.description}
                        </small>
                      </td>
                      <td>
                        <span className="badge badge-neutral">{ack.category}</span>
                      </td>
                      <td>
                        <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{ack.targetDepartment}</span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <div style={{ flex: 1, background: 'var(--border)', height: '6px', borderRadius: '3px', overflow: 'hidden' }}>
                            <div style={{ width: `${percent}%`, background: percent === 100 ? 'var(--success)' : 'var(--primary)', height: '100%' }} />
                          </div>
                          <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)' }}>{percent}%</span>
                        </div>
                        <small style={{ color: 'var(--text-secondary)', fontSize: '11px' }}>
                          {ack.acknowledgedCount} of {ack.totalTarget} employees signed
                        </small>
                      </td>
                      <td><span style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>{ack.dueDate || 'Ongoing'}</span></td>
                      <td>
                        <span className={`status ${ack.status === 'Completed' ? 'status-active' : 'status-pending'}`}>
                          <i /> {ack.status}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        {ack.status === 'Active' && ack.id ? (
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleAcknowledge(ack.id!, ack.title)}
                          >
                            <FileCheck size={14} /> Sign / Acknowledge
                          </button>
                        ) : (
                          <span className="badge badge-success">
                            ✓ Fully Signed
                          </span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
          {!loading && items.length === 0 && (
            <div className="empty-state">No policies or documents currently waiting for signature.</div>
          )}
        </div>
      </section>

      {/* Publish Document Modal */}
      {modalOpen && (
        <div className="modal-backdrop">
          <div className="erp-modal modal-md">
            <div className="modal-head">
              <div>
                <h2>Publish Policy / Document</h2>
                <p>Distribute document for company employee acknowledgement</p>
              </div>
              <button className="modal-close" onClick={() => setModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body form-grid">
                <label className="form-field full-width">
                  <span>Document / Policy Title *</span>
                  <input
                    required
                    placeholder="e.g. Export Packing Standard Operating Procedure 2026"
                    value={formData.title}
                    onChange={e => setFormData({ ...formData, title: e.target.value })}
                  />
                </label>

                <label className="form-field">
                  <span>Category *</span>
                  <select
                    value={formData.category}
                    onChange={e => setFormData({ ...formData, category: e.target.value })}
                  >
                    <option value="Workplace Safety">Workplace Safety</option>
                    <option value="Compliance & Ethics">Compliance &amp; Ethics</option>
                    <option value="Salary Slip">Salary Slip</option>
                    <option value="HR Policy">HR Policy</option>
                    <option value="Operational Standard">Operational Standard</option>
                  </select>
                </label>

                <label className="form-field">
                  <span>Target Department / Scope</span>
                  <select
                    value={formData.targetDepartment}
                    onChange={e => setFormData({ ...formData, targetDepartment: e.target.value })}
                  >
                    <option value="All Departments">All Departments</option>
                    <option value="Production & Manufacturing">Production &amp; Manufacturing</option>
                    <option value="Commercial & Merchandising">Commercial &amp; Merchandising</option>
                    <option value="Logistics & Supply Chain">Logistics &amp; Supply Chain</option>
                    <option value="Finance & Accounts">Finance &amp; Accounts</option>
                  </select>
                </label>

                <label className="form-field">
                  <span>Required Signatures Count</span>
                  <input
                    type="number"
                    min={1}
                    value={formData.totalTarget}
                    onChange={e => setFormData({ ...formData, totalTarget: Number(e.target.value) })}
                  />
                </label>

                <label className="form-field">
                  <span>Due Date</span>
                  <input
                    type="date"
                    value={formData.dueDate}
                    onChange={e => setFormData({ ...formData, dueDate: e.target.value })}
                  />
                </label>

                <label className="form-field full-width">
                  <span>Policy Summary / Instructions</span>
                  <textarea
                    rows={3}
                    placeholder="Brief description of the mandatory compliance standard..."
                    value={formData.description}
                    onChange={e => setFormData({ ...formData, description: e.target.value })}
                  />
                </label>
              </div>
              <div className="modal-foot">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? <Loader2 size={16} className="spin" /> : <Check size={16} />}
                  Publish Document
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
