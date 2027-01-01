import { useState, useEffect } from 'react'
import {
  Award, Calendar, Plus, Edit3, Trash2, Check, X,
  Loader2, CheckCircle2, AlertCircle, RefreshCw,
  Sliders, ShieldCheck, Users, Search
} from 'lucide-react'
import {
  adminSetupApi, hrmApi, LeavePolicy, EmployeeLeaveLedger, BackendEmployee
} from '../../../../services/api'
import { confirmAction, notifyWarning } from '../../../../design-system'

type LeaveSetupTab = 'policies' | 'ledgers'

export default function LeaveSetup() {
  const [activeTab, setActiveTab] = useState<LeaveSetupTab>('policies')
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null)

  // Data states
  const [leavePolicies, setLeavePolicies] = useState<LeavePolicy[]>([])
  const [leaveLedgers, setLeaveLedgers] = useState<EmployeeLeaveLedger[]>([])
  const [employees, setEmployees] = useState<BackendEmployee[]>([])
  const [currentYear, setCurrentYear] = useState<number>(new Date().getFullYear())
  const [searchQuery, setSearchQuery] = useState('')

  // Policy Modal state
  const [policyModalOpen, setPolicyModalOpen] = useState(false)
  const [editingPolicyId, setEditingPolicyId] = useState<number | null>(null)
  const [policyForm, setPolicyForm] = useState<Partial<LeavePolicy>>({
    name: '',
    leaveType: 'Annual',
    annualEntitlement: 14,
    maxConsecutiveDays: 5,
    carryForwardAllowed: true,
    carryForwardMax: 7,
    noticeDaysRequired: 3,
    halfDayAllowed: true,
    requiresApproval: true,
    description: ''
  })

  // Adjust Balance Modal state
  const [adjustModalOpen, setAdjustModalOpen] = useState(false)
  const [adjustForm, setAdjustForm] = useState({
    employeeId: 0,
    leaveType: 'Annual',
    adjustedDays: 0,
    remarks: ''
  })

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3500)
  }

  const loadAll = () => {
    setLoading(true)
    Promise.allSettled([
      adminSetupApi.getLeavePolicies().then(res => setLeavePolicies(res || [])),
      adminSetupApi.getLeaveLedgers(undefined, currentYear).then(res => setLeaveLedgers(res || [])),
      hrmApi.getEmployees().then(res => setEmployees(res || []))
    ]).finally(() => setLoading(false))
  }

  useEffect(() => {
    loadAll()
  }, [currentYear])

  // --- Policy Handlers ---
  const handleOpenAddPolicy = () => {
    setEditingPolicyId(null)
    setPolicyForm({
      name: '',
      leaveType: 'Annual',
      annualEntitlement: 14,
      maxConsecutiveDays: 5,
      carryForwardAllowed: true,
      carryForwardMax: 7,
      noticeDaysRequired: 3,
      halfDayAllowed: true,
      requiresApproval: true,
      description: ''
    })
    setPolicyModalOpen(true)
  }

  const handleOpenEditPolicy = (lp: LeavePolicy) => {
    setEditingPolicyId(lp.id || null)
    setPolicyForm({
      name: lp.name,
      leaveType: lp.leaveType,
      annualEntitlement: lp.annualEntitlement,
      maxConsecutiveDays: lp.maxConsecutiveDays,
      carryForwardAllowed: lp.carryForwardAllowed,
      carryForwardMax: lp.carryForwardMax,
      noticeDaysRequired: lp.noticeDaysRequired,
      halfDayAllowed: lp.halfDayAllowed,
      requiresApproval: lp.requiresApproval,
      description: lp.description
    })
    setPolicyModalOpen(true)
  }

  const handleSavePolicy = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmedName = policyForm.name?.trim() || ''
    if (!trimmedName) {
      notifyWarning('Policy Title is required.')
      return
    }
    const payload: Partial<LeavePolicy> = {
      ...policyForm,
      name: trimmedName,
      leaveType: trimmedName,
    }
    try {
      if (editingPolicyId) {
        await adminSetupApi.updateLeavePolicy(editingPolicyId, payload)
        showToast('Leave policy updated successfully')
      } else {
        await adminSetupApi.saveLeavePolicy(payload)
        showToast('Leave policy created successfully')
      }
      setPolicyModalOpen(false)
      loadAll()
    } catch (err: any) {
      showToast(err.message || 'Failed to save leave policy', 'error')
    }
  }

  const handleDeletePolicy = async (id?: number) => {
    if (!id) return
    if (!(await confirmAction('Delete Leave Policy', 'Are you sure you want to delete this leave policy?', 'Delete', true))) return
    try {
      await adminSetupApi.deleteLeavePolicy(id)
      showToast('Leave policy deleted')
      loadAll()
    } catch (err: any) {
      showToast(err.message || 'Failed to delete policy', 'error')
    }
  }

  // --- Bulk Initialize Ledgers ---
  const handleInitializeLedgers = async () => {
    if (!(await confirmAction('Initialize Leave Quotas', `Initialize leave quotas for ALL active employees for year ${currentYear}?`, 'Initialize'))) return
    try {
      await adminSetupApi.initializeLeaveLedgers(currentYear)
      showToast(`Leave ledgers initialized for all active employees for ${currentYear}`)
      loadAll()
    } catch (err: any) {
      showToast(err.message || 'Failed to initialize leave ledgers', 'error')
    }
  }

  // --- Adjust Balance Handler ---
  const handleSaveAdjust = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!adjustForm.employeeId) {
      notifyWarning('Please select an employee.')
      return
    }
    try {
      await adminSetupApi.adjustLeave({
        employeeId: adjustForm.employeeId,
        leaveType: adjustForm.leaveType,
        adjustedDays: Number(adjustForm.adjustedDays),
        remarks: adjustForm.remarks
      })
      showToast('Leave balance adjusted successfully')
      setAdjustModalOpen(false)
      loadAll()
    } catch (err: any) {
      showToast(err.message || 'Failed to adjust balance', 'error')
    }
  }

  const filteredLedgers = leaveLedgers.filter(l => {
    if (!searchQuery.trim()) return true
    const q = searchQuery.toLowerCase()
    return (
      (l.employeeName || '').toLowerCase().includes(q) ||
      (l.leaveType || '').toLowerCase().includes(q) ||
      (l.remarks || '').toLowerCase().includes(q)
    )
  })

  return (
    <div className="page-stack">
      {toast && (
        <div className={`erp-toast ${toast.type === 'error' ? 'toast-error' : ''}`}>
          {toast.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header */}
      <div className="page-heading">
        <div>
          <div className="eyebrow">HR SYSTEM CONFIGURATION</div>
          <h1>Leave Policy &amp; Quota Ledgers</h1>
          <p>Configure leave categories, annual entitlement counts, carry-forward limits and auditable employee quotas.</p>
        </div>
        <div className="heading-actions">
          <button className="btn btn-secondary" onClick={loadAll}>
            <RefreshCw size={15} /> Refresh Data
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid var(--border)', paddingBottom: '12px' }}>
        <button
          className={`btn ${activeTab === 'policies' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setActiveTab('policies')}
        >
          <Award size={15} /> Leave Policies &amp; Day Counts ({leavePolicies.length})
        </button>
        <button
          className={`btn ${activeTab === 'ledgers' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setActiveTab('ledgers')}
        >
          <Calendar size={15} /> Employee Quota Ledgers ({leaveLedgers.length})
        </button>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          TAB 1: LEAVE POLICIES
      ───────────────────────────────────────────────────────────── */}
      {activeTab === 'policies' && (
        <section className="panel table-panel">
          <div className="data-toolbar">
            <div>
              <h3>Leave Policies &amp; Day Counts</h3>
              <p>Set statutory and company leave rules: annual quota days count, consecutive limit and carry-forward rules.</p>
            </div>
            <button className="btn btn-primary" onClick={handleOpenAddPolicy}>
              <Plus size={16} /> Add Leave Policy
            </button>
          </div>

          <div className="table-wrap">
            {loading ? (
              <div style={{ padding: '2rem', textAlign: 'center' }}><Loader2 size={24} className="spin" /></div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>POLICY NAME</th>
                    <th>LEAVE TYPE</th>
                    <th>ANNUAL QUOTA (DAYS)</th>
                    <th>MAX CONSECUTIVE</th>
                    <th>CARRY FORWARD</th>
                    <th>NOTICE REQUIRED</th>
                    <th style={{ textAlign: 'center' }}>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {leavePolicies.map(lp => (
                    <tr key={lp.id}>
                      <td>
                        <strong>{lp.name}</strong>
                        <small className="sub-cell">{lp.description || 'Company standard policy'}</small>
                      </td>
                      <td>
                        <span className="badge badge-neutral">{lp.leaveType}</span>
                      </td>
                      <td>
                        <strong style={{ fontSize: '14px', color: 'var(--primary)' }}>
                          {lp.annualEntitlement} Days / Year
                        </strong>
                      </td>
                      <td>{lp.maxConsecutiveDays ? `${lp.maxConsecutiveDays} days` : 'Unlimited'}</td>
                      <td>
                        {lp.carryForwardAllowed ? (
                          <span className="badge badge-success">Yes (Max {lp.carryForwardMax} days)</span>
                        ) : (
                          <span className="badge badge-neutral">No</span>
                        )}
                      </td>
                      <td>{lp.noticeDaysRequired ? `${lp.noticeDaysRequired} days advance` : 'None'}</td>
                      <td>
                        <div style={{ display: 'flex', gap: '6px', justifyContent: 'center' }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-compact"
                            onClick={() => handleOpenEditPolicy(lp)}
                          >
                            <Edit3 size={13} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-compact"
                            style={{ color: 'var(--danger)' }}
                            onClick={() => handleDeletePolicy(lp.id)}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {leavePolicies.length === 0 && (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                        No leave policies configured yet. Click "Add Leave Policy" to create one.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </section>
      )}

      {/* ─────────────────────────────────────────────────────────────
          TAB 2: LEAVE LEDGERS & QUOTA ALLOCATION
      ───────────────────────────────────────────────────────────── */}
      {activeTab === 'ledgers' && (
        <section className="panel table-panel">
          <div className="data-toolbar">
            <div>
              <h3>Employee Leave Quota &amp; Balance Ledgers</h3>
              <p>Auditable ledger showing entitled quota, used days and current available balance per employee.</p>
            </div>
            <div className="table-tools">
              <div className="table-search">
                <Search size={15} />
                <input
                  placeholder="Search employee or leave type..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                />
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px' }}>
                <span>Year:</span>
                <input
                  type="number"
                  style={{ width: '85px', padding: '4px 8px', borderRadius: '4px', border: '1px solid var(--border)' }}
                  value={currentYear}
                  onChange={e => setCurrentYear(Number(e.target.value))}
                />
              </label>

              <button className="btn btn-secondary" onClick={() => setAdjustModalOpen(true)}>
                <Sliders size={15} /> Adjust Balance
              </button>

              <button className="btn btn-primary" onClick={handleInitializeLedgers}>
                <ShieldCheck size={15} /> Bulk Initialize {currentYear} Quotas
              </button>
            </div>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>EMPLOYEE</th>
                  <th>LEAVE TYPE</th>
                  <th>YEAR</th>
                  <th>ENTITLED QUOTA</th>
                  <th>USED DAYS</th>
                  <th>ADJUSTED</th>
                  <th>AVAILABLE BALANCE</th>
                  <th>REMARKS</th>
                </tr>
              </thead>
              <tbody>
                {filteredLedgers.map(l => (
                  <tr key={l.id || `${l.employeeId}-${l.leaveType}`}>
                    <td>
                      <strong>{l.employeeName || `Employee #${l.employeeId}`}</strong>
                    </td>
                    <td>
                      <span className="badge badge-neutral">{l.leaveType}</span>
                    </td>
                    <td>{l.calendarYear || l.year || currentYear}</td>
                    <td>{l.entitledDays} days</td>
                    <td style={{ color: 'var(--danger)', fontWeight: 600 }}>{l.usedDays} days</td>
                    <td>{l.adjustedDays > 0 ? `+${l.adjustedDays}` : l.adjustedDays}</td>
                    <td>
                      <span className={`badge ${Number(l.balanceDays) > 0 ? 'badge-success' : 'badge-danger'}`} style={{ fontWeight: 700 }}>
                        {l.balanceDays} days remaining
                      </span>
                    </td>
                    <td><small className="sub-cell">{l.remarks || '—'}</small></td>
                  </tr>
                ))}
                {filteredLedgers.length === 0 && (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                      No leave ledger records found for {currentYear}. Click "Bulk Initialize {currentYear} Quotas" to credit quotas to all employees.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL: LEAVE POLICY
      ───────────────────────────────────────────────────────────── */}
      {policyModalOpen && (
        <div className="modal-backdrop">
          <div className="erp-modal modal-md">
            <div className="modal-head">
              <div>
                <h2>{editingPolicyId ? 'Edit Leave Policy' : 'Create Leave Policy'}</h2>
                <p>Define annual entitlement counts and leave governance rules.</p>
              </div>
              <button className="modal-close" onClick={() => setPolicyModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSavePolicy}>
              <div className="modal-body form-grid">
                <label className="form-field full-width">
                  <span>Leave Policy Name / Type *</span>
                  <input
                    required
                    placeholder="e.g. Annual Paid Leave, Sick Leave, Casual Leave"
                    value={policyForm.name || ''}
                    onChange={e => setPolicyForm({ ...policyForm, name: e.target.value, leaveType: e.target.value })}
                  />
                </label>

                <label className="form-field">
                  <span>Annual Quota (Days Count) *</span>
                  <input
                    type="number"
                    required
                    value={policyForm.annualEntitlement || 0}
                    onChange={e => setPolicyForm({ ...policyForm, annualEntitlement: Number(e.target.value) })}
                  />
                </label>

                <label className="form-field">
                  <span>Max Consecutive Days</span>
                  <input
                    type="number"
                    value={policyForm.maxConsecutiveDays || 0}
                    onChange={e => setPolicyForm({ ...policyForm, maxConsecutiveDays: Number(e.target.value) })}
                  />
                </label>

                <label className="form-field">
                  <span>Advance Notice (Days)</span>
                  <input
                    type="number"
                    value={policyForm.noticeDaysRequired || 0}
                    onChange={e => setPolicyForm({ ...policyForm, noticeDaysRequired: Number(e.target.value) })}
                  />
                </label>

                <label className="form-field">
                  <span>Carry Forward Allowed?</span>
                  <select
                    value={policyForm.carryForwardAllowed ? 'true' : 'false'}
                    onChange={e => setPolicyForm({ ...policyForm, carryForwardAllowed: e.target.value === 'true' })}
                  >
                    <option value="true">Yes</option>
                    <option value="false">No</option>
                  </select>
                </label>

                {policyForm.carryForwardAllowed && (
                  <label className="form-field">
                    <span>Carry Forward Max Days</span>
                    <input
                      type="number"
                      value={policyForm.carryForwardMax || 0}
                      onChange={e => setPolicyForm({ ...policyForm, carryForwardMax: Number(e.target.value) })}
                    />
                  </label>
                )}
              </div>
              <div className="modal-foot">
                <button type="button" className="btn btn-secondary" onClick={() => setPolicyModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  <Check size={16} /> Save Leave Policy
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL: ADJUST LEAVE BALANCE
      ───────────────────────────────────────────────────────────── */}
      {adjustModalOpen && (
        <div className="modal-backdrop">
          <div className="erp-modal modal-md">
            <div className="modal-head">
              <div>
                <h2>Adjust Employee Leave Balance</h2>
                <p>Manually credit or deduct days from an employee's leave quota.</p>
              </div>
              <button className="modal-close" onClick={() => setAdjustModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveAdjust}>
              <div className="modal-body form-grid">
                <label className="form-field full-width">
                  <span>Select Employee *</span>
                  <select
                    required
                    value={adjustForm.employeeId}
                    onChange={e => setAdjustForm({ ...adjustForm, employeeId: Number(e.target.value) })}
                  >
                    <option value={0}>-- Choose Employee --</option>
                    {employees.map(e => (
                      <option key={e.id} value={e.id}>
                        {e.name} ({e.empCode}) - {e.department}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="form-field">
                  <span>Leave Type *</span>
                  <select
                    value={adjustForm.leaveType}
                    onChange={e => setAdjustForm({ ...adjustForm, leaveType: e.target.value })}
                  >
                    {leavePolicies.length > 0 ? (
                      leavePolicies.map(lp => (
                        <option key={lp.id} value={lp.leaveType}>
                          {lp.name}
                        </option>
                      ))
                    ) : (
                      <>
                        <option value="Annual">Annual Leave</option>
                        <option value="Casual">Casual Leave</option>
                        <option value="Sick">Sick Leave</option>
                        <option value="Maternity">Maternity Leave</option>
                      </>
                    )}
                  </select>
                </label>

                <label className="form-field">
                  <span>Days Adjustment (+ or -) *</span>
                  <input
                    type="number"
                    step="0.5"
                    required
                    placeholder="e.g. +2 or -1"
                    value={adjustForm.adjustedDays}
                    onChange={e => setAdjustForm({ ...adjustForm, adjustedDays: Number(e.target.value) })}
                  />
                </label>

                <label className="form-field full-width">
                  <span>Remarks / Justification *</span>
                  <input
                    required
                    placeholder="e.g. Approved by HR Director for compensatory off"
                    value={adjustForm.remarks}
                    onChange={e => setAdjustForm({ ...adjustForm, remarks: e.target.value })}
                  />
                </label>
              </div>
              <div className="modal-foot">
                <button type="button" className="btn btn-secondary" onClick={() => setAdjustModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  <Check size={16} /> Save Adjustment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
