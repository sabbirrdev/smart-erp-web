import { useState, useEffect } from 'react'
import {
  CreditCard, Plus, Edit3, Trash2, Check, X,
  Loader2, CheckCircle2, AlertCircle, RefreshCw,
  Sliders, Users, Settings2
} from 'lucide-react'
import {
  adminSetupApi, hrmApi, SalaryGrade, SalaryStructure, BackendEmployee
} from '../../../../services/api'
import { Button, Space, Tag } from 'antd'
import type { ColumnDef } from '@tanstack/react-table'
import { AppCard, AppTable, Money, confirmAction, notifyWarning, useCurrency } from '../../../../design-system'

type ActiveTab = 'structures' | 'grades' | 'assign'

export default function PayrollSetup() {
  const { activeCurrency, formatMoney } = useCurrency()
  const [activeTab, setActiveTab] = useState<ActiveTab>('structures')
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null)

  // Data states
  const [salaryStructures, setSalaryStructures] = useState<SalaryStructure[]>([])
  const [salaryGrades, setSalaryGrades] = useState<SalaryGrade[]>([])
  const [employees, setEmployees] = useState<BackendEmployee[]>([])

  // Modal states
  const [structureModalOpen, setStructureModalOpen] = useState(false)
  const [editingStructureId, setEditingStructureId] = useState<number | null>(null)
  const [structureForm, setStructureForm] = useState<Partial<SalaryStructure>>({
    name: '',
    code: '',
    gradeId: undefined,
    basicSalary: 30000,
    houseRentPercent: 50,
    medicalAllowance: 3000,
    transportAllowance: 2500,
    otherAllowances: 1500,
    taxDeductionPercent: 5,
    taxDeductionBasis: 'BASIC',
    providentFundPercent: 8,
    pfDeductionBasis: 'BASIC',
    workingDaysPerMonth: 26,
    lateDeductionEnabled: true,
    latesPerDayDeduction: 3,
    absentDeductionEnabled: true,
    deductionDayBasis: 'BASIC',
    overtimeEnabled: true,
    overtimeHourlyRate: 0,
    effectiveDate: new Date().toISOString().split('T')[0]
  })

  const [gradeModalOpen, setGradeModalOpen] = useState(false)
  const [editingGradeId, setEditingGradeId] = useState<number | null>(null)
  const [gradeForm, setGradeForm] = useState<Partial<SalaryGrade>>({
    name: '',
    code: '',
    basicMin: 20000,
    basicMax: 40000,
    grossMin: 35000,
    grossMax: 70000,
    description: ''
  })

  // Assign Salary Modal
  const [assignSalaryModalOpen, setAssignSalaryModalOpen] = useState(false)
  const [assignForm, setAssignForm] = useState<{ employeeId: number; structureId: number }>({
    employeeId: 0,
    structureId: 0
  })

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3500)
  }

  const loadAll = () => {
    setLoading(true)
    Promise.allSettled([
      adminSetupApi.getSalaryStructures().then(res =>
        setSalaryStructures((res || []).slice().sort((a, b) => (a.code || '').localeCompare(b.code || '')))
      ),
      adminSetupApi.getSalaryGrades().then(res => setSalaryGrades(res || [])),
      hrmApi.getEmployees().then(res =>
        setEmployees(
          (res || []).slice().sort((a, b) =>
            (a.empCode || '').localeCompare(b.empCode || '') || (a.name || '').localeCompare(b.name || '')
          )
        )
      ),
    ]).finally(() => setLoading(false))
  }

  useEffect(() => {
    loadAll()
  }, [])

  // --- Salary Structure Handlers ---
  const handleOpenAddStructure = () => {
    setEditingStructureId(null)
    setStructureForm({
      name: '',
      code: `STR-${String(salaryStructures.length + 1).padStart(2, '0')}`,
      basicSalary: 30000,
      houseRentPercent: 50,
      medicalAllowance: 3000,
      transportAllowance: 2500,
      otherAllowances: 1500,
      taxDeductionPercent: 5,
      taxDeductionBasis: 'BASIC',
      providentFundPercent: 8,
      pfDeductionBasis: 'BASIC',
      workingDaysPerMonth: 26,
      lateDeductionEnabled: true,
      latesPerDayDeduction: 3,
      absentDeductionEnabled: true,
      deductionDayBasis: 'BASIC',
      overtimeEnabled: true,
      overtimeHourlyRate: 0,
      effectiveDate: new Date().toISOString().split('T')[0]
    })
    setStructureModalOpen(true)
  }

  const handleOpenEditStructure = (s: SalaryStructure) => {
    setEditingStructureId(s.id || null)
    setStructureForm({
      name: s.name,
      code: s.code,
      gradeId: s.gradeId,
      gradeName: s.gradeName,
      basicSalary: s.basicSalary,
      houseRentPercent: s.houseRentPercent,
      medicalAllowance: s.medicalAllowance,
      transportAllowance: s.transportAllowance,
      otherAllowances: s.otherAllowances,
      taxDeductionPercent: s.taxDeductionPercent,
      taxDeductionBasis: s.taxDeductionBasis || 'BASIC',
      providentFundPercent: s.providentFundPercent,
      pfDeductionBasis: s.pfDeductionBasis || 'BASIC',
      workingDaysPerMonth: s.workingDaysPerMonth ?? 26,
      lateDeductionEnabled: s.lateDeductionEnabled ?? true,
      latesPerDayDeduction: s.latesPerDayDeduction ?? 3,
      absentDeductionEnabled: s.absentDeductionEnabled ?? true,
      deductionDayBasis: s.deductionDayBasis || 'BASIC',
      overtimeEnabled: s.overtimeEnabled ?? true,
      overtimeHourlyRate: s.overtimeHourlyRate ?? 0,
      effectiveDate: s.effectiveDate
    })
    setStructureModalOpen(true)
  }

  const handleSaveStructure = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!structureForm.name?.trim() || !structureForm.code?.trim()) {
      notifyWarning('Structure Name and Code are required.')
      return
    }
    try {
      if (editingStructureId) {
        await adminSetupApi.updateSalaryStructure(editingStructureId, structureForm)
        showToast('Salary structure updated successfully')
      } else {
        await adminSetupApi.saveSalaryStructure(structureForm)
        showToast('Salary structure created successfully')
      }
      setStructureModalOpen(false)
      loadAll()
    } catch (err: any) {
      showToast(err.message || 'Failed to save salary structure', 'error')
    }
  }

  const handleDeleteStructure = async (id?: number) => {
    if (!id) return
    if (!(await confirmAction('Delete Salary Structure', 'Are you sure you want to delete this salary structure?', 'Delete', true))) return
    try {
      await adminSetupApi.deleteSalaryStructure(id)
      showToast('Salary structure deleted')
      loadAll()
    } catch (err: any) {
      showToast(err.message || 'Failed to delete structure', 'error')
    }
  }

  // --- Salary Grade Handlers ---
  const handleOpenAddGrade = () => {
    setEditingGradeId(null)
    setGradeForm({
      name: '',
      code: `GRD-${String(salaryGrades.length + 1).padStart(2, '0')}`,
      basicMin: 20000,
      basicMax: 40000,
      grossMin: 35000,
      grossMax: 70000,
      description: ''
    })
    setGradeModalOpen(true)
  }

  const handleOpenEditGrade = (g: SalaryGrade) => {
    setEditingGradeId(g.id || null)
    setGradeForm({
      name: g.name || g.gradeName,
      code: g.code || g.gradeCode,
      basicMin: g.basicMin || g.basicSalaryMin,
      basicMax: g.basicMax || g.basicSalaryMax,
      grossMin: g.grossMin || g.grossSalaryMin,
      grossMax: g.grossMax || g.grossSalaryMax,
      description: g.description
    })
    setGradeModalOpen(true)
  }

  const handleSaveGrade = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!gradeForm.name?.trim() || !gradeForm.code?.trim()) {
      notifyWarning('Grade Name and Code are required.')
      return
    }
    try {
      if (editingGradeId) {
        await adminSetupApi.updateSalaryGrade(editingGradeId, gradeForm)
        showToast('Salary grade updated successfully')
      } else {
        await adminSetupApi.saveSalaryGrade(gradeForm)
        showToast('Salary grade created successfully')
      }
      setGradeModalOpen(false)
      loadAll()
    } catch (err: any) {
      showToast(err.message || 'Failed to save grade', 'error')
    }
  }

  const handleDeleteGrade = async (id?: number) => {
    if (!id) return
    if (!(await confirmAction('Delete Salary Grade', 'Are you sure you want to delete this salary grade?', 'Delete', true))) return
    try {
      await adminSetupApi.deleteSalaryGrade(id)
      showToast('Salary grade deleted')
      loadAll()
    } catch (err: any) {
      showToast(err.message || 'Failed to delete grade', 'error')
    }
  }

  // --- Assign Salary Handler ---
  const handleSaveAssignSalary = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!assignForm.employeeId || !assignForm.structureId) {
      notifyWarning('Please select an employee and a salary structure.')
      return
    }
    try {
      await hrmApi.assignSalaryStructure(assignForm.employeeId, assignForm.structureId)
      showToast('Salary structure assigned to employee')
      setAssignSalaryModalOpen(false)
      loadAll()
    } catch (err: any) {
      showToast(err.message || 'Failed to assign salary structure', 'error')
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

      {/* Header */}
      <div className="page-heading">
        <div>
          <div className="eyebrow">HR SYSTEM CONFIGURATION</div>
          <h1>Commercial Payroll &amp; Salary Setup</h1>
          <p>Configure dynamic salary grades, compensation breakdown structures, allowances and employee payroll assignments.</p>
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
          className={`btn ${activeTab === 'structures' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setActiveTab('structures')}
        >
          <CreditCard size={15} /> Salary Structures ({salaryStructures.length})
        </button>
        <button
          className={`btn ${activeTab === 'grades' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setActiveTab('grades')}
        >
          <Sliders size={15} /> Salary Grades ({salaryGrades.length})
        </button>
        <button
          className={`btn ${activeTab === 'assign' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setActiveTab('assign')}
        >
          <Users size={15} /> Employee Salary Assignment
        </button>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          TAB 1: SALARY STRUCTURES
      ───────────────────────────────────────────────────────────── */}
      {activeTab === 'structures' && (
        <AppCard
          title="Dynamic Salary Structures"
          extra={
            <Button type="primary" icon={<Plus size={14} />} onClick={handleOpenAddStructure}>
              Create Structure
            </Button>
          }
          styles={{ body: { padding: 0 } }}
        >
          <AppTable
            loading={loading}
            data={salaryStructures}
            emptyMessage="No salary structures configured yet. Click 'Create Structure' to get started."
            columns={[
              {
                accessorKey: 'name',
                header: 'Structure',
                cell: ({ row }) => (
                  <div>
                    <div style={{ fontWeight: 600 }}>{row.original.name}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--primary)', fontWeight: 500 }}>{row.original.code}</div>
                  </div>
                ),
              },
              {
                accessorKey: 'gradeName',
                header: 'Grade',
                cell: ({ row }) => <Tag>{row.original.gradeName || 'General Grade'}</Tag>,
              },
              {
                accessorKey: 'basicSalary',
                header: 'Basic Salary',
                cell: ({ row }) => <strong><Money amount={Number(row.original.basicSalary || 0)} from="USD" /></strong>,
              },
              {
                accessorKey: 'houseRentPercent',
                header: 'House Rent',
                cell: ({ row }) => {
                  const basic = Number(row.original.basicSalary || 0)
                  const hr = basic * (Number(row.original.houseRentPercent || 0) / 100)
                  return <span>{row.original.houseRentPercent}% (<Money amount={hr} from="USD" />)</span>
                },
              },
              {
                id: 'allowances',
                header: 'Total Allowances',
                enableSorting: false,
                cell: ({ row }) => {
                  const s = row.original
                  const basic = Number(s.basicSalary || 0)
                  const totalAllow =
                    basic * (Number(s.houseRentPercent || 0) / 100) +
                    Number(s.medicalAllowance || 0) +
                    Number(s.transportAllowance || 0) +
                    Number(s.otherAllowances || 0)
                  return <strong style={{ color: 'var(--success)' }}>+{formatMoney(totalAllow, 'USD')}</strong>
                },
              },
              {
                id: 'gross',
                header: 'Estimated Gross',
                enableSorting: false,
                cell: ({ row }) => {
                  const s = row.original
                  const basic = Number(s.basicSalary || 0)
                  const gross =
                    basic +
                    basic * (Number(s.houseRentPercent || 0) / 100) +
                    Number(s.medicalAllowance || 0) +
                    Number(s.transportAllowance || 0) +
                    Number(s.otherAllowances || 0)
                  return <strong style={{ color: 'var(--primary)' }}><Money amount={gross} from="USD" /></strong>
                },
              },
              {
                id: 'actions',
                header: 'Actions',
                enableSorting: false,
                cell: ({ row }) => (
                  <Space size={6}>
                    <Button size="small" icon={<Edit3 size={13} />} onClick={() => handleOpenEditStructure(row.original)}>
                      Edit
                    </Button>
                    <Button size="small" danger icon={<Trash2 size={13} />} onClick={() => handleDeleteStructure(row.original.id)}>
                      Delete
                    </Button>
                  </Space>
                ),
              },
            ] as ColumnDef<SalaryStructure, unknown>[]}
          />
        </AppCard>
      )}

      {/* ─────────────────────────────────────────────────────────────
          TAB 2: SALARY GRADES
      ───────────────────────────────────────────────────────────── */}
      {activeTab === 'grades' && (
        <section className="panel table-panel">
          <div className="data-toolbar">
            <div>
              <h3>Corporate Salary Grades</h3>
              <p>Configure grade tiers with minimum and maximum basic / gross salary ranges.</p>
            </div>
            <button className="btn btn-primary" onClick={handleOpenAddGrade}>
              <Plus size={16} /> Add Salary Grade
            </button>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>GRADE NAME &amp; CODE</th>
                  <th>BASIC SALARY RANGE</th>
                  <th>GROSS SALARY RANGE</th>
                  <th>DESCRIPTION</th>
                  <th style={{ textAlign: 'center' }}>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {salaryGrades.map(g => (
                  <tr key={g.id}>
                    <td>
                      <strong>{g.name || g.gradeName}</strong>
                      <small className="sub-cell" style={{ color: 'var(--primary)', fontWeight: 600 }}>{g.code || g.gradeCode}</small>
                    </td>
                    <td>
                      {formatMoney(Number(g.basicMin || g.basicSalaryMin || 0), 'USD')} — {formatMoney(Number(g.basicMax || g.basicSalaryMax || 0), 'USD')}
                    </td>
                    <td>
                      <strong style={{ color: 'var(--success)' }}>
                        {formatMoney(Number(g.grossMin || g.grossSalaryMin || 0), 'USD')} — {formatMoney(Number(g.grossMax || g.grossSalaryMax || 0), 'USD')}
                      </strong>
                    </td>
                    <td>{g.description || '—'}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px', justifyContent: 'center' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-compact"
                          onClick={() => handleOpenEditGrade(g)}
                        >
                          <Edit3 size={13} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-compact"
                          style={{ color: 'var(--danger)' }}
                          onClick={() => handleDeleteGrade(g.id)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ─────────────────────────────────────────────────────────────
          TAB 3: EMPLOYEE SALARY ASSIGNMENT
      ───────────────────────────────────────────────────────────── */}
      {activeTab === 'assign' && (
        <AppCard
          title="Employee Payroll & Structure Assignments"
          extra={
            <Button
              type="primary"
              icon={<CreditCard size={14} />}
              onClick={() => {
                if (employees.length > 0 && salaryStructures.length > 0) {
                  setAssignForm({
                    employeeId: employees[0].id || 0,
                    structureId: salaryStructures[0].id || 0
                  })
                }
                setAssignSalaryModalOpen(true)
              }}
            >
              Assign Salary Structure
            </Button>
          }
          styles={{ body: { padding: 0 } }}
        >
          <AppTable
            loading={loading}
            data={employees}
            columns={[
              {
                accessorKey: 'empCode',
                header: 'Emp Code',
                cell: ({ row }) => <code>{row.original.empCode}</code>,
              },
              {
                accessorKey: 'name',
                header: 'Employee',
                cell: ({ row }) => (
                  <div>
                    <div style={{ fontWeight: 600 }}>{row.original.name}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>{row.original.designation}</div>
                  </div>
                ),
              },
              {
                accessorKey: 'department',
                header: 'Department',
                cell: ({ row }) => <Tag>{row.original.department}</Tag>,
              },
              {
                accessorKey: 'salary',
                header: 'Current Salary',
                cell: ({ row }) => <strong><Money amount={Number(row.original.salary || 0)} from="USD" /></strong>,
              },
              {
                accessorKey: 'salaryStructureName',
                header: 'Assigned Structure',
                cell: ({ row }) =>
                  row.original.salaryStructureName ? (
                    <Tag color="green">{row.original.salaryStructureName}</Tag>
                  ) : (
                    <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>Default Flat Rate</span>
                  ),
              },
              {
                id: 'actions',
                header: 'Action',
                enableSorting: false,
                cell: ({ row }) => (
                  <Button
                    size="small"
                    icon={<Edit3 size={13} />}
                    onClick={() => {
                      setAssignForm({
                        employeeId: row.original.id || 0,
                        structureId: row.original.salaryStructureId || (salaryStructures[0]?.id || 0),
                      })
                      setAssignSalaryModalOpen(true)
                    }}
                  >
                    Change Structure
                  </Button>
                ),
              },
            ] as ColumnDef<BackendEmployee, unknown>[]}
          />
        </AppCard>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL: SALARY STRUCTURE
      ───────────────────────────────────────────────────────────── */}
      {structureModalOpen && (
        <div className="modal-backdrop">
          <div className="erp-modal modal-lg">
            <div className="modal-head">
              <div>
                <h2>{editingStructureId ? 'Update Salary Structure' : 'Create Salary Structure'}</h2>
                <p>Define salary allowances, house rent percentage and tax deductions.</p>
              </div>
              <button className="modal-close" onClick={() => setStructureModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveStructure}>
              <div className="modal-body form-grid">
                <label className="form-field">
                  <span>Structure Name *</span>
                  <input
                    required
                    placeholder="e.g. Executive Corporate Structure"
                    value={structureForm.name || ''}
                    onChange={e => setStructureForm({ ...structureForm, name: e.target.value })}
                  />
                </label>

                <label className="form-field">
                  <span>Structure Code *</span>
                  <input
                    required
                    placeholder="e.g. STR-EXEC"
                    value={structureForm.code || ''}
                    onChange={e => setStructureForm({ ...structureForm, code: e.target.value })}
                  />
                </label>

                <label className="form-field">
                  <span>Link to Salary Grade</span>
                  <select
                    value={structureForm.gradeId || ''}
                    onChange={e => {
                      const gid = e.target.value ? Number(e.target.value) : undefined
                      const g = salaryGrades.find(x => x.id === gid)
                      setStructureForm({
                        ...structureForm,
                        gradeId: gid,
                        gradeName: g?.name || g?.gradeName
                      })
                    }}
                  >
                    <option value="">-- No Specific Grade --</option>
                    {salaryGrades.map(g => (
                      <option key={g.id} value={g.id}>
                        {g.name || g.gradeName} ({g.code || g.gradeCode})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="form-field">
                  <span>Base Monthly Salary ({activeCurrency.symbol}) *</span>
                  <input
                    type="number"
                    required
                    value={structureForm.basicSalary || 0}
                    onChange={e => setStructureForm({ ...structureForm, basicSalary: Number(e.target.value) })}
                  />
                </label>

                <label className="form-field">
                  <span>House Rent Percentage (%) *</span>
                  <input
                    type="number"
                    required
                    value={structureForm.houseRentPercent || 0}
                    onChange={e => setStructureForm({ ...structureForm, houseRentPercent: Number(e.target.value) })}
                  />
                </label>

                <label className="form-field">
                  <span>Medical Allowance ({activeCurrency.symbol})</span>
                  <input
                    type="number"
                    value={structureForm.medicalAllowance || 0}
                    onChange={e => setStructureForm({ ...structureForm, medicalAllowance: Number(e.target.value) })}
                  />
                </label>

                <label className="form-field">
                  <span>Transport Allowance ({activeCurrency.symbol})</span>
                  <input
                    type="number"
                    value={structureForm.transportAllowance || 0}
                    onChange={e => setStructureForm({ ...structureForm, transportAllowance: Number(e.target.value) })}
                  />
                </label>

                <label className="form-field">
                  <span>Other Allowances ({activeCurrency.symbol})</span>
                  <input
                    type="number"
                    value={structureForm.otherAllowances || 0}
                    onChange={e => setStructureForm({ ...structureForm, otherAllowances: Number(e.target.value) })}
                  />
                </label>

                <label className="form-field">
                  <span>Income Tax Deduction (%)</span>
                  <input
                    type="number"
                    step="0.1"
                    value={structureForm.taxDeductionPercent || 0}
                    onChange={e => setStructureForm({ ...structureForm, taxDeductionPercent: Number(e.target.value) })}
                  />
                </label>

                <label className="form-field">
                  <span>Tax Deduct On *</span>
                  <select
                    value={structureForm.taxDeductionBasis || 'BASIC'}
                    onChange={e => setStructureForm({ ...structureForm, taxDeductionBasis: e.target.value as 'BASIC' | 'GROSS' })}
                  >
                    <option value="BASIC">Basic Salary</option>
                    <option value="GROSS">Gross Salary (Basic + Allowances)</option>
                  </select>
                </label>

                <label className="form-field">
                  <span>Provident Fund (PF) Deduction (%)</span>
                  <input
                    type="number"
                    step="0.1"
                    value={structureForm.providentFundPercent || 0}
                    onChange={e => setStructureForm({ ...structureForm, providentFundPercent: Number(e.target.value) })}
                  />
                </label>

                <label className="form-field">
                  <span>PF Deduct On *</span>
                  <select
                    value={structureForm.pfDeductionBasis || 'BASIC'}
                    onChange={e => setStructureForm({ ...structureForm, pfDeductionBasis: e.target.value as 'BASIC' | 'GROSS' })}
                  >
                    <option value="BASIC">Basic Salary</option>
                    <option value="GROSS">Gross Salary (Basic + Allowances)</option>
                  </select>
                </label>

                <div className="form-field full-width" style={{ borderTop: '1px solid var(--border)', paddingTop: '12px', marginTop: '4px' }}>
                  <strong style={{ fontSize: '13px', color: 'var(--primary)' }}>Attendance, Late &amp; Overtime Salary Policy</strong>
                  <small style={{ display: 'block', color: 'var(--text-muted)' }}>Configure how monthly attendance, late arrivals, absences, and overtime affect payroll.</small>
                </div>

                <label className="form-field">
                  <span>Working Days / Month</span>
                  <input
                    type="number"
                    min="1"
                    max="31"
                    value={structureForm.workingDaysPerMonth ?? 26}
                    onChange={e => setStructureForm({ ...structureForm, workingDaysPerMonth: Number(e.target.value) })}
                  />
                </label>

                <label className="form-field">
                  <span>Late / Absent Daily Rate Basis</span>
                  <select
                    value={structureForm.deductionDayBasis || 'BASIC'}
                    onChange={e => setStructureForm({ ...structureForm, deductionDayBasis: e.target.value as 'BASIC' | 'GROSS' })}
                  >
                    <option value="BASIC">Basic Salary / Working Days</option>
                    <option value="GROSS">Gross Salary / Working Days</option>
                  </select>
                </label>

                <label className="form-field">
                  <span>Lates Equal 1 Day Deduction (0 = Off)</span>
                  <input
                    type="number"
                    min="0"
                    value={structureForm.lateDeductionEnabled === false ? 0 : (structureForm.latesPerDayDeduction ?? 3)}
                    onChange={e => {
                      const val = Number(e.target.value)
                      setStructureForm({
                        ...structureForm,
                        lateDeductionEnabled: val > 0,
                        latesPerDayDeduction: val
                      })
                    }}
                  />
                </label>

                <label className="form-field">
                  <span>Absent &amp; Unpaid Leave Deduction</span>
                  <select
                    value={structureForm.absentDeductionEnabled === false ? 'false' : 'true'}
                    onChange={e => setStructureForm({ ...structureForm, absentDeductionEnabled: e.target.value === 'true' })}
                  >
                    <option value="true">Enabled (Deduct 1 day per absent/unpaid leave)</option>
                    <option value="false">Disabled</option>
                  </select>
                </label>

                <label className="form-field">
                  <span>Overtime Pay</span>
                  <select
                    value={structureForm.overtimeEnabled === false ? 'false' : 'true'}
                    onChange={e => setStructureForm({ ...structureForm, overtimeEnabled: e.target.value === 'true' })}
                  >
                    <option value="true">Enabled (Add OT hours × rate)</option>
                    <option value="false">Disabled</option>
                  </select>
                </label>

                <label className="form-field">
                  <span>Overtime Hourly Rate ({activeCurrency.symbol})</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={structureForm.overtimeHourlyRate ?? 0}
                    onChange={e => setStructureForm({ ...structureForm, overtimeHourlyRate: Number(e.target.value) })}
                  />
                </label>
              </div>
              <div className="modal-foot">
                <button type="button" className="btn btn-secondary" onClick={() => setStructureModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  <Check size={16} /> Save Salary Structure
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL: SALARY GRADE
      ───────────────────────────────────────────────────────────── */}
      {gradeModalOpen && (
        <div className="modal-backdrop">
          <div className="erp-modal modal-md">
            <div className="modal-head">
              <div>
                <h2>{editingGradeId ? 'Edit Salary Grade' : 'Add Salary Grade'}</h2>
                <p>Define pay scale bands for organizational roles.</p>
              </div>
              <button className="modal-close" onClick={() => setGradeModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveGrade}>
              <div className="modal-body form-grid">
                <label className="form-field">
                  <span>Grade Name *</span>
                  <input
                    required
                    placeholder="e.g. Grade 1 - Executive Directorate"
                    value={gradeForm.name || ''}
                    onChange={e => setGradeForm({ ...gradeForm, name: e.target.value })}
                  />
                </label>

                <label className="form-field">
                  <span>Grade Code *</span>
                  <input
                    required
                    placeholder="e.g. GRD-01"
                    value={gradeForm.code || ''}
                    onChange={e => setGradeForm({ ...gradeForm, code: e.target.value })}
                  />
                </label>

                <label className="form-field">
                  <span>Minimum Basic Salary ({activeCurrency.symbol})</span>
                  <input
                    type="number"
                    value={gradeForm.basicMin || 0}
                    onChange={e => setGradeForm({ ...gradeForm, basicMin: Number(e.target.value) })}
                  />
                </label>

                <label className="form-field">
                  <span>Maximum Basic Salary ({activeCurrency.symbol})</span>
                  <input
                    type="number"
                    value={gradeForm.basicMax || 0}
                    onChange={e => setGradeForm({ ...gradeForm, basicMax: Number(e.target.value) })}
                  />
                </label>

                <label className="form-field">
                  <span>Minimum Gross Salary ({activeCurrency.symbol})</span>
                  <input
                    type="number"
                    value={gradeForm.grossMin || 0}
                    onChange={e => setGradeForm({ ...gradeForm, grossMin: Number(e.target.value) })}
                  />
                </label>

                <label className="form-field">
                  <span>Maximum Gross Salary ({activeCurrency.symbol})</span>
                  <input
                    type="number"
                    value={gradeForm.grossMax || 0}
                    onChange={e => setGradeForm({ ...gradeForm, grossMax: Number(e.target.value) })}
                  />
                </label>

                <label className="form-field full-width">
                  <span>Description</span>
                  <textarea
                    rows={2}
                    value={gradeForm.description || ''}
                    onChange={e => setGradeForm({ ...gradeForm, description: e.target.value })}
                  />
                </label>
              </div>
              <div className="modal-foot">
                <button type="button" className="btn btn-secondary" onClick={() => setGradeModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  <Check size={16} /> Save Salary Grade
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL: ASSIGN SALARY STRUCTURE
      ───────────────────────────────────────────────────────────── */}
      {assignSalaryModalOpen && (
        <div className="modal-backdrop">
          <div className="erp-modal modal-md">
            <div className="modal-head">
              <div>
                <h2>Assign Salary Structure</h2>
                <p>Link employee to standardized compensation model.</p>
              </div>
              <button className="modal-close" onClick={() => setAssignSalaryModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveAssignSalary}>
              <div className="modal-body form-grid">
                <label className="form-field full-width">
                  <span>Select Employee *</span>
                  <select
                    required
                    value={assignForm.employeeId}
                    onChange={e => setAssignForm({ ...assignForm, employeeId: Number(e.target.value) })}
                  >
                    <option value={0}>-- Choose Employee --</option>
                    {employees.map(e => (
                      <option key={e.id} value={e.id}>
                        {e.name} ({e.empCode}) - {e.department}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="form-field full-width">
                  <span>Select Salary Structure *</span>
                  <select
                    required
                    value={assignForm.structureId}
                    onChange={e => setAssignForm({ ...assignForm, structureId: Number(e.target.value) })}
                  >
                    <option value={0}>-- Choose Structure --</option>
                    {salaryStructures.map(s => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.code}) - Basic: {formatMoney(Number(s.basicSalary || 0), 'USD')}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="modal-foot">
                <button type="button" className="btn btn-secondary" onClick={() => setAssignSalaryModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  <Check size={16} /> Confirm Assignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
