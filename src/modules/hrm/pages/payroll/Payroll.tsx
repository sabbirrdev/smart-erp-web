import { useState, useEffect, useMemo } from 'react'
import {
  Wallet, CalendarDays, TrendingUp, Loader2, CheckCircle2, X,
  Settings2, Trash2, DollarSign, Eye, FileText, CreditCard,
  Check, Clock3, Receipt, History
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button, Col, Row, Segmented, Select, Space } from 'antd'
import { AppKpiCard, AppPageHeader, Money, confirmAction, notifyWarning, useCurrency, useTheme } from '../../../../design-system'
import Avatar from '../../../../components/Avatar'
import {
  hrmApi, BackendPayrollRecord, PayrollPaymentLog
} from '../../../../services/api'
import { useAuth } from '../../../../platform/useAuth'
import {
  exportPayslipPdf,
  exportSalarySummaryPdf,
  exportLateDeductionReportPdf
} from '../../../../shared/utils/pdfExport'

function getRecentPayPeriods(count = 12): string[] {
  const now = new Date()
  const periods: string[] = []
  for (let i = 0; i < count; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    periods.push(d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }))
  }
  return periods
}

export default function Payroll() {
  const { currentUser, can } = useAuth()
  const { tokens } = useTheme()
  const { activeCurrency, formatMoney } = useCurrency()
  const isPayrollManager = can.insert('/hrm/payroll') || can.edit('/hrm/payroll') || can.approve('/hrm/payroll')
  const canApprovePayroll = can.approve('/hrm/payroll')

  const payPeriodOptions = useMemo(() => getRecentPayPeriods(12), [])
  const [payPeriod, setPayPeriod] = useState(() => isPayrollManager ? payPeriodOptions[0] : '')
  const [activeTab, setActiveTab] = useState<'summary' | 'history'>('summary')

  const [records, setRecords] = useState<BackendPayrollRecord[]>([])
  const [paymentLogs, setPaymentLogs] = useState<PayrollPaymentLog[]>([])
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState(false)
  const [savingPayment, setSavingPayment] = useState(false)

  const [selectedRecord, setSelectedRecord] = useState<BackendPayrollRecord | null>(null)
  const [recordInstallments, setRecordInstallments] = useState<PayrollPaymentLog[]>([])

  // Disbursement (Full / Partial Payment) Modal state
  const [disburseTarget, setDisburseTarget] = useState<BackendPayrollRecord | null>(null)
  const [paymentType, setPaymentType] = useState<'Full' | 'Partial'>('Full')
  const [payForm, setPayForm] = useState({
    amount: 0,
    paymentMode: 'Bank Transfer',
    reference: '',
    paymentDate: new Date().toISOString().split('T')[0],
    remarks: ''
  })

  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null)

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3500)
  }

  const loadData = () => {
    setLoading(true)
    Promise.allSettled([
      hrmApi.getPayroll(payPeriod || undefined).then(data => setRecords(data || [])),
      hrmApi.getPaymentHistory().then(logs => setPaymentLogs(logs || []))
    ]).finally(() => setLoading(false))
  }

  useEffect(() => {
    loadData()
  }, [payPeriod])

  const stats = useMemo(() => {
    const totalNet = records.reduce((acc, r) => acc + Number(r.netSalary || 0), 0)
    const totalPaid = records.reduce((acc, r) => acc + Number(r.paidAmount ?? (r.status === 'Paid' ? r.netSalary : 0)), 0)
    const totalDue = records.reduce((acc, r) => {
      const net = Number(r.netSalary || 0)
      const paid = Number(r.paidAmount ?? (r.status === 'Paid' ? net : 0))
      return acc + Math.max(0, net - paid)
    }, 0)
    const acknowledged = records.filter(r => r.acknowledgementStatus === 'Acknowledged').length
    return { totalNet, totalPaid, totalDue, acknowledged }
  }, [records])

  const handleProcessPayroll = async () => {
    const targetPeriod = payPeriod || payPeriodOptions[0]
    if (!(await confirmAction('Process Payroll', `Process payroll for ${targetPeriod}?`, 'Process'))) return
    setProcessing(true)
    try {
      await hrmApi.processPayroll(targetPeriod)
      showToast(`Payroll processed for ${targetPeriod}`)
      loadData()
    } catch (err: any) {
      showToast(err.message || 'Failed to process payroll', 'error')
    } finally {
      setProcessing(false)
    }
  }

  const openDetailsModal = async (rec: BackendPayrollRecord) => {
    setSelectedRecord(rec)
    if (rec.id) {
      try {
        const logs = await hrmApi.getPaymentHistory(rec.id)
        setRecordInstallments(logs || [])
      } catch {
        setRecordInstallments([])
      }
    } else {
      setRecordInstallments([])
    }
  }

  const openDisburseModal = (rec: BackendPayrollRecord) => {
    const net = Number(rec.netSalary || 0)
    const paid = Number(rec.paidAmount || 0)
    const remaining = Math.max(0, Number((net - paid).toFixed(2)))
    setDisburseTarget(rec)
    setPaymentType('Full')
    setPayForm({
      amount: remaining,
      paymentMode: 'Bank Transfer',
      reference: '',
      paymentDate: new Date().toISOString().split('T')[0],
      remarks: ''
    })
  }

  const handleDisburseSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!disburseTarget?.id) return
    const net = Number(disburseTarget.netSalary || 0)
    const paid = Number(disburseTarget.paidAmount || 0)
    const remaining = Math.max(0, net - paid)

    if (payForm.amount <= 0 || payForm.amount > remaining + 0.01) {
      notifyWarning(`Please enter an amount between 1 and ${remaining.toLocaleString()}.`)
      return
    }

    setSavingPayment(true)
    try {
      await hrmApi.disbursePayroll(disburseTarget.id, {
        amount: payForm.amount,
        paymentMode: payForm.paymentMode,
        reference: payForm.reference,
        paymentDate: payForm.paymentDate,
        remarks: payForm.remarks,
        disbursedBy: currentUser?.displayName || currentUser?.username || 'Administrator'
      })
      showToast(`Disbursement of $${payForm.amount.toLocaleString()} recorded`)
      setDisburseTarget(null)
      loadData()
    } catch (err: any) {
      showToast(err.message || 'Disbursement failed', 'error')
    } finally {
      setSavingPayment(false)
    }
  }

  const handleAcknowledgeRecord = async (recordId: number) => {
    try {
      await hrmApi.acknowledgePayroll(recordId, currentUser?.displayName || currentUser?.username)
      showToast('Payment receipt acknowledged')
      loadData()
      if (selectedRecord?.id === recordId) {
        setSelectedRecord(prev => prev ? { ...prev, acknowledgementStatus: 'Acknowledged', acknowledgedBy: currentUser?.displayName } : null)
      }
    } catch (err: any) {
      showToast(err.message || 'Acknowledgement failed', 'error')
    }
  }

  const handleAcknowledgeInstallment = async (paymentLogId: number) => {
    try {
      await hrmApi.acknowledgePaymentLog(paymentLogId, currentUser?.displayName || currentUser?.username)
      showToast('Installment payment acknowledged')
      loadData()
    } catch (err: any) {
      showToast(err.message || 'Acknowledgement failed', 'error')
    }
  }

  const handleDeleteRecord = async (recordId: number, empName: string) => {
    if (!(await confirmAction('Delete Payroll Record', `Delete payroll record for ${empName}?`, 'Delete', true))) return
    try {
      await hrmApi.deletePayroll(recordId)
      showToast('Payroll record deleted')
      loadData()
    } catch (err: any) {
      showToast(err.message || 'Failed to delete record', 'error')
    }
  }

  return (
    <div className="page-stack">
      {toast && (
        <div className={`erp-toast ${toast.type === 'error' ? 'toast-error' : ''}`}>
          <CheckCircle2 size={16} />
          <span>{toast.message}</span>
        </div>
      )}

      <AppPageHeader
        title={isPayrollManager ? 'Payroll Processing & Disbursements' : 'My Salary Summary & Payment History'}
        subtitle="Manage monthly payroll runs, disbursements, payslips, and employee acknowledgements"
        breadcrumbs={[{ title: 'HRM' }, { title: 'Payroll' }]}
        actions={
          <Space wrap>
            {can.view('/hrm/payroll-setup') && (
              <Link to="/hrm/payroll-setup">
                <Button icon={<Settings2 size={14} />}>Payroll Setup</Button>
              </Link>
            )}
            <Select
              value={payPeriod}
              onChange={setPayPeriod}
              style={{ width: 190 }}
              options={[
                { value: '', label: 'All Pay Periods' },
                ...payPeriodOptions.map(p => ({ value: p, label: p })),
              ]}
            />
            {can.insert('/hrm/payroll') && (
              <Button
                type="primary"
                icon={<Wallet size={14} />}
                loading={processing}
                onClick={handleProcessPayroll}
              >
                Process Payroll
              </Button>
            )}
          </Space>
        }
      />

      <Row gutter={[12, 12]}>
        <Col xs={24} sm={12} md={6}>
          <AppKpiCard
            label={isPayrollManager ? 'Total Net Payroll' : 'Net Salary Summary'}
            value={formatMoney(stats.totalNet, 'USD')}
            icon={<Wallet size={16} />}
          />
        </Col>
        <Col xs={24} sm={12} md={6}>
          <AppKpiCard
            label="Total Disbursed / Paid"
            value={formatMoney(stats.totalPaid, 'USD')}
            deltaTone="success"
            icon={<TrendingUp size={16} />}
            accentColor={tokens.colors.success}
          />
        </Col>
        <Col xs={24} sm={12} md={6}>
          <AppKpiCard
            label="Remaining Due Balance"
            value={formatMoney(stats.totalDue, 'USD')}
            deltaTone={stats.totalDue > 0 ? 'warning' : 'success'}
            icon={<Clock3 size={16} />}
            accentColor={tokens.colors.warning}
          />
        </Col>
        <Col xs={24} sm={12} md={6}>
          <AppKpiCard
            label="Acknowledged Receipts"
            value={`${stats.acknowledged} / ${records.length}`}
            icon={<Receipt size={16} />}
            accentColor={tokens.colors.primaryBlue}
          />
        </Col>
      </Row>

      <Segmented
        value={activeTab}
        onChange={(v) => setActiveTab(v as 'summary' | 'history')}
        options={[
          { value: 'summary', label: `${isPayrollManager ? 'Payroll Summary Sheet' : 'My Salary Summary'} (${records.length})` },
          { value: 'history', label: `Payment History & Acknowledgements (${paymentLogs.length})` },
        ]}
      />

      {/* TAB 1: SALARY SUMMARY TABLE */}
      {activeTab === 'summary' && (
        <section className="panel table-panel">
          <div className="data-toolbar">
            <div>
              <h3>
                {payPeriod || 'All Pay Periods'} <span className="count-pill">{records.length}</span>
              </h3>
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {isPayrollManager && (
                <>
                  <button
                    className="btn btn-secondary btn-compact"
                    onClick={() => exportSalarySummaryPdf(payPeriod || 'All Periods', records, { formatMoney, currencyCode: activeCurrency.code, fromCode: 'USD' })}
                    disabled={records.length === 0}
                  >
                    <FileText size={14} /> Summary PDF
                  </button>
                  <button
                    className="btn btn-secondary btn-compact"
                    onClick={() => exportLateDeductionReportPdf(payPeriod || 'All Periods', records, { formatMoney, currencyCode: activeCurrency.code, fromCode: 'USD' })}
                    disabled={records.length === 0}
                  >
                    <FileText size={14} /> Deduction PDF
                  </button>
                </>
              )}
              <button className="btn btn-secondary btn-compact" onClick={loadData}>
                Refresh
              </button>
            </div>
          </div>

          <div className="table-wrap">
            {loading ? (
              <div style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                <Loader2 size={26} className="spin" style={{ margin: '0 auto 0.5rem' }} />
                Loading salary records...
              </div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th style={{ minWidth: '200px' }}>EMPLOYEE</th>
                    <th style={{ minWidth: '120px' }}>PAY PERIOD</th>
                    <th style={{ minWidth: '110px' }}>GROSS / BASIC</th>
                    <th style={{ minWidth: '100px' }}>DEDUCTIONS</th>
                    <th style={{ minWidth: '120px' }}>NET PAYOUT</th>
                    <th style={{ minWidth: '140px' }}>PAID / DUE</th>
                    <th style={{ minWidth: '120px' }}>STATUS</th>
                    <th style={{ minWidth: '140px' }}>ACKNOWLEDGEMENT</th>
                    <th style={{ minWidth: '190px', textAlign: 'right' }}>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map(r => {
                    const initials = (r.employeeName || 'U').split(' ').map(s => s[0]).join('').slice(0, 2).toUpperCase()
                    const net = Number(r.netSalary || 0)
                    const paid = Number(r.paidAmount ?? (r.status === 'Paid' ? net : 0))
                    const due = Math.max(0, net - paid)
                    const hasPayment = paid > 0
                    const isAck = r.acknowledgementStatus === 'Acknowledged'

                    return (
                      <tr key={r.id || `${r.employeeName}-${r.payPeriod}`}>
                        <td>
                          <div className="employee-cell">
                            <Avatar initials={initials} color="violet" />
                            <div>
                              <strong>{r.employeeName}</strong>
                              <small className="sub-cell" style={{ color: 'var(--primary)', fontWeight: 600 }}>
                                {r.empCode || 'STAFF'} · {r.designation || r.department}
                              </small>
                            </div>
                          </div>
                        </td>
                        <td><strong style={{ fontSize: '12.5px' }}>{r.payPeriod}</strong></td>
                        <td>
                          <div><Money amount={Number(r.grossSalary ?? (Number(r.basicSalary || 0) + Number(r.allowances || 0)))} from="USD" /></div>
                          <small className="sub-cell">Basic <Money amount={Number(r.basicSalary || 0)} from="USD" /></small>
                        </td>
                        <td style={{ color: 'var(--danger)', fontWeight: 600 }}>
                          -<Money amount={Number(r.deductions || 0)} from="USD" />
                        </td>
                        <td>
                          <strong style={{ fontSize: '14px', color: 'var(--text-primary)' }}>
                            <Money amount={net} from="USD" />
                          </strong>
                        </td>
                        <td>
                          <div style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--success)' }}>
                            Paid: <Money amount={paid} from="USD" />
                          </div>
                          {due > 0 && (
                            <small style={{ color: 'var(--warning)', fontWeight: 600 }}>
                              Due: <Money amount={due} from="USD" />
                            </small>
                          )}
                        </td>
                        <td>
                          <span className={`status ${
                            r.status === 'Paid' ? 'status-active'
                              : r.status === 'Partially Paid' || r.status === 'Processed' ? 'status-pending'
                              : 'status-absent'
                          }`}>
                            <i /> {r.status}
                          </span>
                        </td>
                        <td>
                          {isAck ? (
                            <span className="badge badge-success" style={{ fontSize: '11px' }}>
                              <CheckCircle2 size={11} /> Acknowledged
                            </span>
                          ) : hasPayment ? (
                            <span className="badge badge-warning" style={{ fontSize: '11px' }}>Pending Receipt</span>
                          ) : (
                            <span className="badge badge-neutral" style={{ fontSize: '11px' }}>—</span>
                          )}
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              className="btn btn-secondary btn-compact"
                              onClick={() => openDetailsModal(r)}
                            >
                              <Eye size={13} /> Details
                            </button>

                            {canApprovePayroll && due > 0 && r.id && (
                              <button
                                type="button"
                                className="btn btn-primary btn-compact"
                                onClick={() => openDisburseModal(r)}
                              >
                                <CreditCard size={13} /> Pay
                              </button>
                            )}

                            {hasPayment && !isAck && r.id && (
                              <button
                                type="button"
                                className="btn btn-success btn-compact"
                                style={{ fontSize: '11.5px' }}
                                onClick={() => handleAcknowledgeRecord(r.id!)}
                              >
                                <Check size={13} /> Acknowledge
                              </button>
                            )}

                            {can.delete('/hrm/payroll') && r.id && (
                              <button
                                type="button"
                                className="btn btn-secondary btn-compact"
                                style={{ color: 'var(--danger)' }}
                                onClick={() => handleDeleteRecord(r.id!, r.employeeName)}
                              >
                                <Trash2 size={13} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
            {!loading && records.length === 0 && (
              <div className="empty-state">
                {isPayrollManager
                  ? `No payroll records found${payPeriod ? ` for ${payPeriod}` : ''}. Click "Process Payroll" to generate.`
                  : 'No salary records found for your account yet.'}
              </div>
            )}
          </div>
        </section>
      )}

      {/* TAB 2: ITEMIZED PAYMENT HISTORY & ACKNOWLEDGEMENTS */}
      {activeTab === 'history' && (
        <section className="panel table-panel">
          <div className="data-toolbar">
            <div>
              <h3>Disbursement &amp; Acknowledgement Ledger <span className="count-pill">{paymentLogs.length}</span></h3>
            </div>
            <button className="btn btn-secondary btn-compact" onClick={loadData}>Refresh</button>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th style={{ minWidth: '180px' }}>EMPLOYEE</th>
                  <th style={{ minWidth: '120px' }}>PAY PERIOD</th>
                  <th style={{ minWidth: '110px' }}>DATE</th>
                  <th style={{ minWidth: '120px' }}>AMOUNT PAID</th>
                  <th style={{ minWidth: '100px' }}>TYPE</th>
                  <th style={{ minWidth: '150px' }}>MODE &amp; REFERENCE</th>
                  <th style={{ minWidth: '130px' }}>DISBURSED BY</th>
                  <th style={{ minWidth: '150px' }}>ACKNOWLEDGEMENT</th>
                  <th style={{ minWidth: '130px', textAlign: 'right' }}>ACTION</th>
                </tr>
              </thead>
              <tbody>
                {paymentLogs.map(log => {
                  const isAck = log.acknowledgementStatus === 'Acknowledged'
                  return (
                    <tr key={log.id}>
                      <td>
                        <strong>{log.employeeName}</strong>
                        <small className="sub-cell" style={{ display: 'block', color: 'var(--primary)' }}>{log.empCode || 'STAFF'}</small>
                      </td>
                      <td>{log.payPeriod}</td>
                      <td style={{ fontFamily: 'monospace', fontSize: '12.5px' }}>{log.paymentDate}</td>
                      <td><strong style={{ color: 'var(--success)', fontSize: '13.5px' }}><Money amount={Number(log.amountPaid || 0)} from="USD" /></strong></td>
                      <td>
                        <span className={`badge ${log.paymentType === 'Full' ? 'badge-success' : 'badge-warning'}`}>
                          {log.paymentType || 'Payment'}
                        </span>
                      </td>
                      <td>
                        <div><strong>{log.paymentMode || 'Bank Transfer'}</strong></div>
                        {log.referenceNo && <small className="sub-cell" style={{ fontFamily: 'monospace' }}>Ref: {log.referenceNo}</small>}
                      </td>
                      <td><span style={{ fontSize: '12.5px' }}>{log.disbursedBy || 'Administrator'}</span></td>
                      <td>
                        {isAck ? (
                          <div>
                            <span className="badge badge-success" style={{ fontSize: '11px' }}>
                              <CheckCircle2 size={11} /> Acknowledged
                            </span>
                            {log.acknowledgedAt && <small className="sub-cell" style={{ display: 'block', marginTop: '2px' }}>{log.acknowledgedAt}</small>}
                          </div>
                        ) : (
                          <span className="badge badge-warning" style={{ fontSize: '11px' }}>Pending Receipt</span>
                        )}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        {!isAck && log.id ? (
                          <button
                            type="button"
                            className="btn btn-success btn-compact"
                            onClick={() => handleAcknowledgeInstallment(log.id!)}
                          >
                            <Check size={13} /> Acknowledge
                          </button>
                        ) : (
                          <span className="badge badge-neutral" style={{ fontSize: '11px' }}>Verified</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            {paymentLogs.length === 0 && (
              <div className="empty-state">No payment disbursements recorded yet.</div>
            )}
          </div>
        </section>
      )}

      {/* MODAL: SALARY BREAKDOWN & INSTALLMENT HISTORY */}
      {selectedRecord && (
        <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setSelectedRecord(null) }}>
          <div className="erp-modal modal-lg">
            <div className="modal-head">
              <div>
                <h2>Salary Summary — {selectedRecord.employeeName}</h2>
                <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                  {selectedRecord.empCode} · {selectedRecord.designation} · {selectedRecord.payPeriod}
                </div>
              </div>
              <button className="modal-close" onClick={() => setSelectedRecord(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxHeight: '72vh', overflowY: 'auto' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px' }}>
                <div style={{ padding: '10px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-subtle)' }}>
                  <small style={{ color: 'var(--text-muted)', display: 'block' }}>Salary Structure</small>
                  <strong>{selectedRecord.salaryStructureName || 'Standard'}</strong>
                </div>
                <div style={{ padding: '10px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-subtle)' }}>
                  <small style={{ color: 'var(--text-muted)', display: 'block' }}>Working / Present</small>
                  <strong>{selectedRecord.workingDays ?? 26}d / {selectedRecord.presentDays ?? '-'}d</strong>
                </div>
                <div style={{ padding: '10px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-subtle)' }}>
                  <small style={{ color: 'var(--text-muted)', display: 'block' }}>Late (Days / Mins)</small>
                  <strong>{selectedRecord.lateDays ?? 0}d / {selectedRecord.totalLateMinutes ?? 0}m</strong>
                </div>
                <div style={{ padding: '10px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-subtle)' }}>
                  <small style={{ color: 'var(--text-muted)', display: 'block' }}>Absent / Leave</small>
                  <strong>{selectedRecord.absentDays ?? 0} Abs · {selectedRecord.paidLeaveDays ?? 0} Paid</strong>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div style={{ border: '1px solid var(--border)', borderRadius: '8px', padding: '12px' }}>
                  <h4 style={{ margin: '0 0 10px 0', fontSize: '13px', borderBottom: '1px solid var(--border)', paddingBottom: '6px' }}>Earnings</h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '13px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Basic Salary</span><strong><Money amount={Number(selectedRecord.basicSalary || 0)} from="USD" /></strong></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>House Rent</span><span><Money amount={Number(selectedRecord.houseRentAllowance || 0)} from="USD" /></span></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Medical</span><span><Money amount={Number(selectedRecord.medicalAllowance || 0)} from="USD" /></span></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Transport</span><span><Money amount={Number(selectedRecord.transportAllowance || 0)} from="USD" /></span></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Other Allowances</span><span><Money amount={Number(selectedRecord.otherAllowances ?? selectedRecord.allowances ?? 0)} from="USD" /></span></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Overtime ({selectedRecord.overtimeMinutes ?? 0}m)</span><span style={{ color: 'var(--success)' }}>+<Money amount={Number(selectedRecord.overtimePay || 0)} from="USD" /></span></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: '6px', marginTop: '4px' }}>
                      <strong>Gross Salary</strong>
                      <strong style={{ color: 'var(--success)' }}>
                        <Money amount={Number(selectedRecord.grossSalary ?? (Number(selectedRecord.basicSalary || 0) + Number(selectedRecord.allowances || 0)))} from="USD" />
                      </strong>
                    </div>
                  </div>
                </div>

                <div style={{ border: '1px solid var(--border)', borderRadius: '8px', padding: '12px' }}>
                  <h4 style={{ margin: '0 0 10px 0', fontSize: '13px', borderBottom: '1px solid var(--border)', paddingBottom: '6px' }}>Deductions</h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '13px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Income Tax ({selectedRecord.taxDeductionPercent ?? 0}%)</span>
                      <span style={{ color: 'var(--danger)' }}>-<Money amount={Number(selectedRecord.taxDeduction || 0)} from="USD" /></span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Provident Fund ({selectedRecord.pfDeductionPercent ?? 0}%)</span>
                      <span style={{ color: 'var(--danger)' }}>-<Money amount={Number(selectedRecord.pfDeduction || 0)} from="USD" /></span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Late Deduction</span>
                      <span style={{ color: 'var(--danger)' }}>-<Money amount={Number(selectedRecord.lateDeduction || 0)} from="USD" /></span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Absent / Unpaid Leave</span>
                      <span style={{ color: 'var(--danger)' }}>-<Money amount={Number(selectedRecord.absentDeduction || 0)} from="USD" /></span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: '6px', marginTop: '4px' }}>
                      <strong>Total Deductions</strong>
                      <strong style={{ color: 'var(--danger)' }}>-<Money amount={Number(selectedRecord.deductions || 0)} from="USD" /></strong>
                    </div>
                  </div>
                </div>
              </div>

              <div style={{ background: 'var(--primary-light)', padding: '12px 16px', borderRadius: '8px', border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Net Payable: <strong><Money amount={Number(selectedRecord.netSalary || 0)} from="USD" /></strong></span>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                    Paid: <strong style={{ color: 'var(--success)' }}><Money amount={Number(selectedRecord.paidAmount ?? (selectedRecord.status === 'Paid' ? selectedRecord.netSalary : 0))} from="USD" /></strong> ·{' '}
                    Due: <strong style={{ color: 'var(--warning)' }}><Money amount={Math.max(0, Number(selectedRecord.netSalary || 0) - Number(selectedRecord.paidAmount ?? (selectedRecord.status === 'Paid' ? selectedRecord.netSalary : 0)))} from="USD" /></strong>
                  </div>
                </div>
                <span className={`badge ${selectedRecord.acknowledgementStatus === 'Acknowledged' ? 'badge-success' : 'badge-warning'}`}>
                  {selectedRecord.acknowledgementStatus || 'Pending'}
                </span>
              </div>

              {/* Installments inside details */}
              {recordInstallments.length > 0 && (
                <div>
                  <h4 style={{ margin: '0 0 8px', fontSize: '13px' }}>Payment Installments</h4>
                  <table className="perm-matrix-table">
                    <thead>
                      <tr>
                        <th>DATE</th>
                        <th>TYPE</th>
                        <th>MODE / REF</th>
                        <th>AMOUNT</th>
                        <th>STATUS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recordInstallments.map(inst => (
                        <tr key={inst.id}>
                          <td>{inst.paymentDate}</td>
                          <td><span className={`badge ${inst.paymentType === 'Full' ? 'badge-success' : 'badge-warning'}`}>{inst.paymentType}</span></td>
                          <td>{inst.paymentMode} {inst.referenceNo ? `(${inst.referenceNo})` : ''}</td>
                          <td><strong><Money amount={Number(inst.amountPaid || 0)} from="USD" /></strong></td>
                          <td>{inst.acknowledgementStatus}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
            <div className="modal-foot">
              <button type="button" className="btn btn-secondary" onClick={() => setSelectedRecord(null)}>
                Close
              </button>
              {Number(selectedRecord.paidAmount ?? (selectedRecord.status === 'Paid' ? selectedRecord.netSalary : 0)) > 0 &&
                selectedRecord.acknowledgementStatus !== 'Acknowledged' &&
                selectedRecord.id && (
                  <button type="button" className="btn btn-success" onClick={() => handleAcknowledgeRecord(selectedRecord.id!)}>
                    <Check size={16} /> Acknowledge Receipt
                  </button>
              )}
              <button type="button" className="btn btn-primary" onClick={() => exportPayslipPdf(selectedRecord, { formatMoney, currencyCode: activeCurrency.code, fromCode: 'USD' })}>
                <FileText size={16} /> Export Payslip PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: DISBURSE FULL / PARTIAL PAYMENT (ADMIN / APPROVER ONLY) */}
      {disburseTarget && (
        <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setDisburseTarget(null) }}>
          <div className="erp-modal modal-md">
            <div className="modal-head">
              <div>
                <h2>Disburse Salary — {disburseTarget.employeeName}</h2>
              </div>
              <button className="modal-close" onClick={() => setDisburseTarget(null)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleDisburseSubmit}>
              <div className="modal-body form-grid">
                <div className="full-width" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', padding: '12px', background: 'var(--bg-hover)', borderRadius: '8px', border: '1px solid var(--border)' }}>
                  <div>
                    <small style={{ color: 'var(--text-muted)', display: 'block' }}>Net Salary</small>
                    <strong><Money amount={Number(disburseTarget.netSalary || 0)} from="USD" /></strong>
                  </div>
                  <div>
                    <small style={{ color: 'var(--text-muted)', display: 'block' }}>Already Paid</small>
                    <strong style={{ color: 'var(--success)' }}><Money amount={Number(disburseTarget.paidAmount || 0)} from="USD" /></strong>
                  </div>
                  <div>
                    <small style={{ color: 'var(--text-muted)', display: 'block' }}>Remaining Due</small>
                    <strong style={{ color: 'var(--warning)' }}>
                      <Money amount={Math.max(0, Number(disburseTarget.netSalary || 0) - Number(disburseTarget.paidAmount || 0))} from="USD" />
                    </strong>
                  </div>
                </div>

                <div className="form-field full-width">
                  <span>Payment Type</span>
                  <div style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
                    <button
                      type="button"
                      className={`btn ${paymentType === 'Full' ? 'btn-primary' : 'btn-secondary'}`}
                      style={{ flex: 1 }}
                      onClick={() => {
                        setPaymentType('Full')
                        const rem = Math.max(0, Number(disburseTarget.netSalary || 0) - Number(disburseTarget.paidAmount || 0))
                        setPayForm(f => ({ ...f, amount: Number(rem.toFixed(2)) }))
                      }}
                    >
                      Full Remaining Balance
                    </button>
                    <button
                      type="button"
                      className={`btn ${paymentType === 'Partial' ? 'btn-primary' : 'btn-secondary'}`}
                      style={{ flex: 1 }}
                      onClick={() => {
                        setPaymentType('Partial')
                        const rem = Math.max(0, Number(disburseTarget.netSalary || 0) - Number(disburseTarget.paidAmount || 0))
                        setPayForm(f => ({ ...f, amount: Number((rem / 2).toFixed(2)) }))
                      }}
                    >
                      Partial Payment
                    </button>
                  </div>
                </div>

                <label className="form-field">
                  <span>Payment Amount *</span>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    max={Math.max(1, Number(disburseTarget.netSalary || 0) - Number(disburseTarget.paidAmount || 0))}
                    required
                    value={payForm.amount}
                    onChange={e => {
                      const val = Number(e.target.value)
                      const rem = Math.max(0, Number(disburseTarget.netSalary || 0) - Number(disburseTarget.paidAmount || 0))
                      setPaymentType(val < rem ? 'Partial' : 'Full')
                      setPayForm(f => ({ ...f, amount: val }))
                    }}
                  />
                </label>

                <label className="form-field">
                  <span>Payment Date *</span>
                  <input
                    type="date"
                    required
                    value={payForm.paymentDate}
                    onChange={e => setPayForm(f => ({ ...f, paymentDate: e.target.value }))}
                  />
                </label>

                <label className="form-field">
                  <span>Payment Mode *</span>
                  <select
                    value={payForm.paymentMode}
                    onChange={e => setPayForm(f => ({ ...f, paymentMode: e.target.value }))}
                  >
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Cash">Cash</option>
                    <option value="Cheque">Cheque</option>
                    <option value="bKash / Nagad MFS">bKash / Nagad MFS</option>
                  </select>
                </label>

                <label className="form-field">
                  <span>Reference / Transaction ID</span>
                  <input
                    type="text"
                    placeholder="e.g. TRX-904821"
                    value={payForm.reference}
                    onChange={e => setPayForm(f => ({ ...f, reference: e.target.value }))}
                  />
                </label>

                <label className="form-field full-width">
                  <span>Remarks</span>
                  <textarea
                    rows={2}
                    placeholder="Optional payment note..."
                    value={payForm.remarks}
                    onChange={e => setPayForm(f => ({ ...f, remarks: e.target.value }))}
                  />
                </label>
              </div>
              <div className="modal-foot">
                <button type="button" className="btn btn-secondary" onClick={() => setDisburseTarget(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={savingPayment}>
                  {savingPayment ? <Loader2 size={16} className="spin" /> : <Check size={16} />}
                  Confirm Disbursement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
