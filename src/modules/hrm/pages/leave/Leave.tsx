import { useState, useEffect, useMemo } from 'react'
import {
  Plus, CalendarDays, Check, X, Clock3, Loader2, CheckCircle2,
  AlertCircle, RefreshCw, AlertTriangle
} from 'lucide-react'
import Avatar from '../../../../components/Avatar'
import FullCalendar from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/daygrid'
import listPlugin from '@fullcalendar/list'
import { Button, Space, Tabs } from 'antd'
import { AppCard, AppKpiCard, AppPageHeader, notifyWarning, useTheme } from '../../../../design-system'
import {
  hrmApi, adminSetupApi, BackendLeaveRequest, BackendEmployee,
  LeavePolicy, EmployeeLeaveLedger
} from '../../../../services/api'
import { useAuth } from '../../../../platform/useAuth'

export default function Leave() {
  const { currentUser, can } = useAuth()
  const { tokens } = useTheme()
  // If user can edit/approve, they see all employees; otherwise only themselves
  const isApprover = can.approve('/hrm/leave') || can.edit('/hrm/leave')
  const [leaves, setLeaves] = useState<BackendLeaveRequest[]>([])
  const [employees, setEmployees] = useState<BackendEmployee[]>([])
  const [leavePolicies, setLeavePolicies] = useState<LeavePolicy[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null)

  // Real-time employee balance state in modal
  const [selectedEmpBalances, setSelectedEmpBalances] = useState<EmployeeLeaveLedger[]>([])
  const [loadingBalances, setLoadingBalances] = useState(false)

  // Leave Form
  const [formData, setFormData] = useState({
    employeeId: 0,
    employeeName: '',
    department: 'Operations Directorate',
    leaveType: 'Annual',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    daysCount: 1,
    reason: ''
  })

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3500)
  }

  const loadData = () => {
    setLoading(true)
    Promise.allSettled([
      hrmApi.getLeaves().then(data => setLeaves(data || [])),
      hrmApi.getEmployees().then(data => {
        if (data && data.length > 0) {
          setEmployees(data)
        }
      }),
      adminSetupApi.getLeavePolicies().then(data => setLeavePolicies(data || []))
    ]).finally(() => setLoading(false))
  }

  useEffect(() => {
    loadData()
  }, [])

  // Employees visible in form: approver sees all, employee sees only self
  const selectableEmployees = useMemo(() => {
    if (isApprover) return employees
    if (!currentUser) return employees
    return employees.filter(e =>
      e.name?.toLowerCase() === currentUser.displayName?.toLowerCase() ||
      e.empCode?.toLowerCase() === currentUser.username?.toLowerCase()
    )
  }, [employees, currentUser, isApprover])

  // When modal opens or employee changes in form, fetch their balance
  const fetchEmployeeBalance = async (empId: number) => {
    if (!empId) return
    setLoadingBalances(true)
    try {
      const balances = await hrmApi.getLeaveBalance(empId)
      setSelectedEmpBalances(balances || [])
    } catch (err) {
      console.error('Failed to load employee leave balance', err)
    } finally {
      setLoadingBalances(false)
    }
  }

  const handleOpenApplyModal = () => {
    // Employees see only themselves, approvers see all
    const availableEmps = isApprover ? employees : employees.filter(e =>
      e.name?.toLowerCase() === currentUser?.displayName?.toLowerCase() ||
      e.empCode?.toLowerCase() === currentUser?.username?.toLowerCase()
    )
    const defaultEmp = availableEmps[0] || employees[0]
    const defaultLeaveType = leavePolicies.length > 0 ? leavePolicies[0].leaveType : 'Annual'
    setFormData({
      employeeId: defaultEmp?.id || 0,
      employeeName: defaultEmp?.name || '',
      department: defaultEmp?.department || 'Operations Directorate',
      leaveType: defaultLeaveType,
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date().toISOString().split('T')[0],
      daysCount: 1,
      reason: ''
    })
    if (defaultEmp?.id) {
      fetchEmployeeBalance(defaultEmp.id)
    }
    setModalOpen(true)
  }

  // Calculate days difference when dates change
  const handleDateChange = (start: string, end: string) => {
    try {
      const d1 = new Date(start)
      const d2 = new Date(end)
      const diffTime = d2.getTime() - d1.getTime()
      const diffDays = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1)
      setFormData(prev => ({ ...prev, startDate: start, endDate: end, daysCount: diffDays }))
    } catch {
      setFormData(prev => ({ ...prev, startDate: start, endDate: end }))
    }
  }

  // Find matching available balance for selected leave type
  const currentAvailableBalance = useMemo(() => {
    const found = selectedEmpBalances.find(
      b => b.leaveType.toLowerCase() === formData.leaveType.toLowerCase() ||
           formData.leaveType.toLowerCase().includes(b.leaveType.toLowerCase())
    )
    return found ? Number(found.balanceDays) : null
  }, [selectedEmpBalances, formData.leaveType])

  const isBalanceExceeded = useMemo(() => {
    if (currentAvailableBalance === null) return false
    return formData.daysCount > currentAvailableBalance
  }, [currentAvailableBalance, formData.daysCount])

  const stats = useMemo(() => {
    const pending = leaves.filter(l => l.status === 'Pending').length
    const approved = leaves.filter(l => l.status === 'Approved').length
    const rejected = leaves.filter(l => l.status === 'Rejected').length
    const totalDays = leaves.filter(l => l.status === 'Approved').reduce((acc, l) => acc + (l.daysCount || 0), 0)
    return { pending, approved, rejected, totalDays }
  }, [leaves])

  const handleStatusChange = async (id: number, status: 'Approved' | 'Rejected') => {
    try {
      await hrmApi.updateLeaveStatus(id, status, currentUser?.displayName || 'Administrator')
      showToast(`Leave request marked as ${status}`)
      loadData()
    } catch (err: any) {
      showToast(err.message || 'Failed to update leave status', 'error')
    }
  }

  const handleApplyLeave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.reason.trim()) {
      notifyWarning('Please provide a reason for the leave.')
      return
    }

    // Client-side balance check validation
    if (currentAvailableBalance !== null && formData.daysCount > currentAvailableBalance) {
      notifyWarning(`Cannot apply: Requested ${formData.daysCount} days exceeds available ${formData.leaveType} balance (${currentAvailableBalance} days remaining).`)
      return
    }

    setSaving(true)
    try {
      await hrmApi.saveLeave({
        employeeId: formData.employeeId,
        employeeName: formData.employeeName,
        department: formData.department,
        leaveType: formData.leaveType,
        startDate: formData.startDate,
        endDate: formData.endDate,
        daysCount: formData.daysCount,
        reason: formData.reason,
        status: 'Pending'
      })
      showToast('Leave application submitted for approval')
      setModalOpen(false)
      loadData()
    } catch (err: any) {
      showToast(err.message || 'Failed to submit leave', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="page-stack">
      {toast && (
        <div className={`erp-toast ${toast.type === 'error' ? 'toast-error' : ''}`}>
          {toast.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
          <span>{toast.message}</span>
        </div>
      )}

      <AppPageHeader
        title="Leave Application & Calendar"
        subtitle="Submit leave requests, review approvals, and track team availability"
        breadcrumbs={[{ title: 'HRM' }, { title: 'Leave Application' }]}
        actions={
          <Space>
            <Button icon={<RefreshCw size={14} />} loading={loading} onClick={loadData}>Refresh</Button>
            <Button type="primary" icon={<Plus size={15} />} onClick={handleOpenApplyModal}>
              Apply for Leave
            </Button>
          </Space>
        }
      />

      {/* Stats Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
        <AppKpiCard label="Pending Requests" value={stats.pending} deltaTone="warning" icon={<Clock3 size={16} />} accentColor={tokens.colors.warning} />
        <AppKpiCard label="Approved Leaves" value={stats.approved} deltaTone="success" icon={<Check size={16} />} accentColor={tokens.colors.success} />
        <AppKpiCard label="Rejected Requests" value={stats.rejected} deltaTone="danger" icon={<X size={16} />} accentColor={tokens.colors.danger} />
        <AppKpiCard label="Active Policies" value={leavePolicies.length} icon={<CalendarDays size={16} />} />
      </div>

      <AppCard>
        <Tabs
          defaultActiveKey="applications"
          items={[
            {
              key: 'applications',
              label: `Leave Applications (${leaves.length})`,
              children: (
                <div className="table-wrap">
          {loading ? (
            <div style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              <Loader2 size={26} className="spin" style={{ margin: '0 auto 0.5rem' }} />
              Loading leave records...
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th style={{ minWidth: '220px' }}>EMPLOYEE</th>
                  <th style={{ minWidth: '130px' }}>LEAVE TYPE</th>
                  <th style={{ minWidth: '190px' }}>DATES &amp; DURATION</th>
                  <th style={{ minWidth: '200px' }}>REASON / PURPOSE</th>
                  <th style={{ minWidth: '120px' }}>STATUS</th>
                  <th style={{ minWidth: '140px' }}>REVIEWED BY</th>
                  <th style={{ minWidth: '160px', textAlign: 'right' }}>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {leaves.map(r => {
                  const initials = (r.employeeName || 'U').split(' ').map(s => s[0]).join('').slice(0, 2).toUpperCase()
                  return (
                    <tr key={r.id}>
                      <td>
                        <div className="employee-cell">
                          <Avatar initials={initials} color="violet" />
                          <div>
                            <strong>{r.employeeName}</strong>
                            <small className="sub-cell" style={{ color: 'var(--primary)', fontWeight: 600 }}>
                              {r.employeeId ? `EMP-${String(r.employeeId).padStart(4, '0')}` : `EMP-00${r.id || 1}`}
                            </small>
                            <small className="sub-cell">{r.department}</small>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-neutral">{r.leaveType}</span>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '13px' }}>
                          {r.startDate} <span style={{ color: 'var(--text-muted)' }}>→</span> {r.endDate}
                        </div>
                        <small className="badge badge-primary" style={{ marginTop: '3px' }}>
                          {r.daysCount} {r.daysCount === 1 ? 'day' : 'days'}
                        </small>
                      </td>
                      <td>
                        <span style={{ fontSize: '12.5px', color: 'var(--text-secondary)', display: 'block', maxWidth: '240px', lineHeight: 1.4 }}>
                          {r.reason}
                        </span>
                      </td>
                      <td>
                        <span className={`status ${r.status === 'Approved' ? 'status-active' : r.status === 'Rejected' ? 'status-absent' : 'status-pending'}`}>
                          <i /> {r.status}
                        </span>
                      </td>
                      <td>
                        <span style={{ fontSize: '12px', color: r.approvedBy ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                          {r.approvedBy ? `Reviewed by: ${r.approvedBy}` : 'Pending Review'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        {r.status === 'Pending' && r.id ? (
                          can.approve('/hrm/leave') ? (
                            <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                              <button
                                type="button"
                                className="btn btn-primary btn-compact"
                                style={{ fontSize: '12px' }}
                                onClick={() => handleStatusChange(r.id!, 'Approved')}
                              >
                                <Check size={13} /> Approve
                              </button>
                              <button
                                type="button"
                                className="btn btn-secondary btn-compact"
                                style={{ fontSize: '12px', color: 'var(--danger)' }}
                                onClick={() => handleStatusChange(r.id!, 'Rejected')}
                              >
                                <X size={13} /> Reject
                              </button>
                            </div>
                          ) : (
                            <span className="badge badge-warning" style={{ fontSize: '11px' }}>Awaiting Approval</span>
                          )
                        ) : (
                          <span className="badge badge-neutral" style={{ fontSize: '11px' }}>Processed</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
          {!loading && leaves.length === 0 && (
            <div className="empty-state">No leave applications currently on record.</div>
          )}
                </div>
              ),
            },
            {
              key: 'calendar',
              label: 'Leave Calendar (FullCalendar)',
              children: (
                <FullCalendar
                  plugins={[dayGridPlugin, listPlugin]}
                  initialView="dayGridMonth"
                  headerToolbar={{
                    left: 'prev,next today',
                    center: 'title',
                    right: 'dayGridMonth,listWeek',
                  }}
                  height="auto"
                  events={leaves.map((l) => ({
                    id: String(l.id),
                    title: `${l.employeeName} (${l.leaveType})`,
                    start: l.startDate,
                    end: l.endDate,
                    backgroundColor:
                      l.status === 'Approved'
                        ? tokens.colors.success
                        : l.status === 'Rejected'
                        ? tokens.colors.danger
                        : tokens.colors.warning,
                    borderColor: 'transparent',
                  }))}
                />
              ),
            },
          ]}
        />
      </AppCard>

      {/* ─────────────────────────────────────────────────────────────
          APPLY LEAVE MODAL WITH LIVE BALANCE CHECK
      ───────────────────────────────────────────────────────────── */}
      {modalOpen && (
        <div className="modal-backdrop">
          <div className="erp-modal modal-md">
            <div className="modal-head">
              <div>
                <h2>Apply for Leave</h2>
              </div>
              <button className="modal-close" onClick={() => setModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleApplyLeave}>
              <div className="modal-body form-grid">
                {/* Select Employee */}
                <label className="form-field full-width">
                  <span>Applicant Employee *</span>
                  <select
                    required
                    value={formData.employeeId}
                    onChange={e => {
                      const empId = Number(e.target.value)
                      const emp = employees.find(x => x.id === empId)
                      setFormData({
                        ...formData,
                        employeeId: empId,
                        employeeName: emp?.name || '',
                        department: emp?.department || formData.department
                      })
                      fetchEmployeeBalance(empId)
                    }}
                  >
                    {employees.map(e => (
                      <option key={e.id} value={e.id}>
                        {e.name} ({e.empCode}) - {e.department}
                      </option>
                    ))}
                  </select>
                </label>

                {/* Available Balances Badge Bar */}
                <div className="full-width" style={{ background: 'var(--panel-bg-alt, #f8f9fa)', padding: '10px 14px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: 600 }}>
                    Current Available Leave Balances:
                  </div>
                  {loadingBalances ? (
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Loading balances...</div>
                  ) : selectedEmpBalances.length === 0 ? (
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>No allocated ledger found for this employee yet.</div>
                  ) : (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                      {selectedEmpBalances.map(b => (
                        <div
                          key={b.id || b.leaveType}
                          style={{
                            padding: '4px 8px',
                            borderRadius: '4px',
                            background: b.leaveType.toLowerCase() === formData.leaveType.toLowerCase() ? 'var(--primary-light)' : '#fff',
                            border: b.leaveType.toLowerCase() === formData.leaveType.toLowerCase() ? '1px solid var(--primary)' : '1px solid var(--border)',
                            fontSize: '12px'
                          }}
                        >
                          <strong>{b.leaveType}:</strong>{' '}
                          <span style={{ color: Number(b.balanceDays) > 0 ? 'var(--success)' : 'var(--danger)', fontWeight: 700 }}>
                            {b.balanceDays} days left
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Leave Type (from Leave Policies) */}
                <label className="form-field">
                  <span>Leave Type *</span>
                  <select
                    required
                    value={formData.leaveType}
                    onChange={e => setFormData({ ...formData, leaveType: e.target.value })}
                  >
                    {leavePolicies.length === 0 ? (
                      <option value="">No Leave Policies configured (create in Leave Policy &amp; Quotas)</option>
                    ) : (
                      leavePolicies.map(lp => (
                        <option key={lp.id} value={lp.leaveType}>
                          {lp.name} ({lp.annualEntitlement} Days Quota)
                        </option>
                      ))
                    )}
                  </select>
                </label>

                {/* Total Days */}
                <label className="form-field">
                  <span>Requested Days *</span>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    required
                    value={formData.daysCount}
                    onChange={e => setFormData({ ...formData, daysCount: Number(e.target.value) })}
                  />
                </label>

                {/* Start Date */}
                <label className="form-field">
                  <span>Start Date *</span>
                  <input
                    type="date"
                    required
                    value={formData.startDate}
                    onChange={e => handleDateChange(e.target.value, formData.endDate)}
                  />
                </label>

                {/* End Date */}
                <label className="form-field">
                  <span>End Date *</span>
                  <input
                    type="date"
                    required
                    value={formData.endDate}
                    onChange={e => handleDateChange(formData.startDate, e.target.value)}
                  />
                </label>

                {/* Balance Exceeded Warning Banner */}
                {isBalanceExceeded && (
                  <div
                    className="full-width"
                    style={{
                      background: '#fff3f3',
                      border: '1px solid var(--danger)',
                      borderRadius: '6px',
                      padding: '10px 14px',
                      color: 'var(--danger)',
                      fontSize: '12.5px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px'
                    }}
                  >
                    <AlertTriangle size={18} />
                    <div>
                      <strong>Insufficient Leave Quota:</strong> You are requesting <strong>{formData.daysCount} days</strong>, but only <strong>{currentAvailableBalance} days</strong> are available in your {formData.leaveType} quota. Please adjust your dates.
                    </div>
                  </div>
                )}

                {/* Reason */}
                <label className="form-field full-width">
                  <span>Reason / Remarks *</span>
                  <textarea
                    required
                    rows={2}
                    placeholder="Provide justification or emergency contact details..."
                    value={formData.reason}
                    onChange={e => setFormData({ ...formData, reason: e.target.value })}
                  />
                </label>
              </div>

              <div className="modal-foot">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={saving || isBalanceExceeded}
                  style={isBalanceExceeded ? { opacity: 0.5, cursor: 'not-allowed' } : {}}
                >
                  {saving ? <Loader2 size={16} className="spin" /> : <Check size={16} />}
                  Submit Application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
