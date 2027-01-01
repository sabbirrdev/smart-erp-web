import { useEffect, useMemo, useState } from 'react'
import {
  Plus, Search, Mail, Phone, Building2, UserCheck, Users,
  ShieldAlert, X, Check, Loader2, Edit3, Trash2, Power,
  FileSpreadsheet, Award, CreditCard, Shield, AlertCircle
} from 'lucide-react'
import Avatar from '../../../../components/Avatar'
import { Button, Select, Space } from 'antd'
import type { ColumnDef } from '@tanstack/react-table'
import type { EChartsOption } from 'echarts'
import { AppCard, AppChart, AppKpiCard, AppPageHeader, AppStatusBadge, AppTable, Money, confirmAction, notifyWarning, useCurrency, useTheme } from '../../../../design-system'
import {
  hrmApi, adminSetupApi, BackendEmployee, SalaryStructure, LeavePolicy,
  EmployeeLeaveLedger, BackendDesignation
} from '../../../../services/api'
import { useAuth } from '../../../../platform/useAuth'

export default function Employees() {
  const { can } = useAuth()
  const { tokens } = useTheme()
  const { activeCurrency } = useCurrency()
  const [employees, setEmployees] = useState<BackendEmployee[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [department, setDepartment] = useState('All departments')
  const [statusFilter, setStatusFilter] = useState('All')
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null)

  // Modals state
  const [employeeModalOpen, setEmployeeModalOpen] = useState(false)
  const [editingEmployeeId, setEditingEmployeeId] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)

  // Salary Structure Assignment Modal
  const [salaryModalOpen, setSalaryModalOpen] = useState(false)
  const [selectedEmpForSalary, setSelectedEmpForSalary] = useState<BackendEmployee | null>(null)
  const [salaryStructures, setSalaryStructures] = useState<SalaryStructure[]>([])
  const [selectedStructureId, setSelectedStructureId] = useState<number | ''>('')
  const [assigningSalary, setAssigningSalary] = useState(false)

  // Leave Policy Assignment Modal
  const [leaveModalOpen, setLeaveModalOpen] = useState(false)
  const [selectedEmpForLeave, setSelectedEmpForLeave] = useState<BackendEmployee | null>(null)
  const [leavePolicies, setLeavePolicies] = useState<LeavePolicy[]>([])
  const [selectedPolicyId, setSelectedPolicyId] = useState<number | ''>('')
  const [targetYear, setTargetYear] = useState<number>(new Date().getFullYear())
  const [assigningLeave, setAssigningLeave] = useState(false)

  // Leave Balances View Modal
  const [balanceModalOpen, setBalanceModalOpen] = useState(false)
  const [selectedEmpForBalance, setSelectedEmpForBalance] = useState<BackendEmployee | null>(null)
  const [empBalances, setEmpBalances] = useState<EmployeeLeaveLedger[]>([])
  const [loadingBalances, setLoadingBalances] = useState(false)

  // Designations Independent Master List
  const [designations, setDesignations] = useState<BackendDesignation[]>([])

  // Form state
  const initialFormState: Partial<BackendEmployee> = {
    empCode: '',
    name: '',
    nid: '',
    phone: '',
    email: '',
    address: '',
    department: '',
    designation: '',
    joiningDate: new Date().toISOString().split('T')[0],
    location: '',
    salary: 0,
    status: 'Active',
    gender: 'Male',
    bloodGroup: 'B+'
  }
  const [formData, setFormData] = useState<Partial<BackendEmployee>>(initialFormState)

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3500)
  }

  const loadEmployees = () => {
    setLoading(true)
    hrmApi.getEmployees()
      .then(data => {
        if (data) setEmployees(data)
      })
      .catch(err => {
        console.error('Failed to load employees', err)
        showToast(err.message || 'Failed to load employees', 'error')
      })
      .finally(() => setLoading(false))
  }

  const loadSalaryStructures = () => {
    adminSetupApi.getSalaryStructures()
      .then(res => setSalaryStructures(res || []))
      .catch(err => console.error('Failed to load structures', err))
  }

  const loadLeavePolicies = () => {
    adminSetupApi.getLeavePolicies()
      .then(res => setLeavePolicies(res || []))
      .catch(err => console.error('Failed to load leave policies', err))
  }

  const loadDesignations = () => {
    hrmApi.getDesignations()
      .then(res => setDesignations(res || []))
      .catch(err => console.error('Failed to load designations', err))
  }

  useEffect(() => {
    loadEmployees()
    loadSalaryStructures()
    loadLeavePolicies()
    loadDesignations()
  }, [])

  const departmentsList = useMemo(() => {
    const set = new Set(employees.map(e => e.department).filter(Boolean))
    return ['All departments', ...Array.from(set)]
  }, [employees])

  const filtered = useMemo(() => {
    return employees.filter(e => {
      const matchQuery =
        (e.name || '').toLowerCase().includes(query.toLowerCase()) ||
        (e.empCode || '').toLowerCase().includes(query.toLowerCase()) ||
        (e.designation || '').toLowerCase().includes(query.toLowerCase()) ||
        (e.phone || '').toLowerCase().includes(query.toLowerCase()) ||
        (e.nid || '').toLowerCase().includes(query.toLowerCase())

      const matchDept = department === 'All departments' || e.department === department
      const matchStatus = statusFilter === 'All' || e.status === statusFilter
      return matchQuery && matchDept && matchStatus
    })
  }, [employees, query, department, statusFilter])

  const stats = useMemo(() => {
    const total = employees.length
    const active = employees.filter(e => e.status === 'Active').length
    const inactive = employees.filter(e => e.status === 'Inactive' || e.status === 'Resigned' || e.status === 'Suspended').length
    const onLeave = employees.filter(e => e.status === 'On Leave').length
    const depts = new Set(employees.map(e => e.department)).size
    return { total, active, inactive, onLeave, depts }
  }, [employees])

  // Open Add Modal
  const handleOpenAdd = () => {
    setEditingEmployeeId(null)
    setFormData({
      ...initialFormState,
      empCode: `EMP-${String(employees.length + 1).padStart(3, '0')}`
    })
    setEmployeeModalOpen(true)
  }

  // Open Edit Modal
  const handleOpenEdit = (emp: BackendEmployee) => {
    setEditingEmployeeId(emp.id || null)
    setFormData({
      empCode: emp.empCode,
      name: emp.name,
      nid: emp.nid || '',
      phone: emp.phone || '',
      email: emp.email || '',
      address: emp.address || '',
      department: emp.department,
      designation: emp.designation,
      joiningDate: emp.joiningDate || new Date().toISOString().split('T')[0],
      location: emp.location || '',
      salary: emp.salary ?? 0,
      status: emp.status || 'Active',
      gender: emp.gender || 'Male',
      bloodGroup: emp.bloodGroup || 'B+',
      salaryStructureId: emp.salaryStructureId,
      salaryStructureName: emp.salaryStructureName,
      leavePolicyId: emp.leavePolicyId
    })
    setEmployeeModalOpen(true)
  }

  // Handle Save (Create or Update)
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()

    // Mandatory validations
    if (!formData.name?.trim()) {
      notifyWarning('Full Legal Name is mandatory.')
      return
    }
    if (!formData.empCode?.trim()) {
      notifyWarning('Employee ID / Code is mandatory.')
      return
    }
    if (!formData.nid?.trim()) {
      notifyWarning('National ID (NID) is mandatory.')
      return
    }
    if (!formData.phone?.trim()) {
      notifyWarning('Phone Number is mandatory.')
      return
    }
    if (!formData.address?.trim()) {
      notifyWarning('Present Address is mandatory.')
      return
    }

    setSaving(true)
    try {
      if (editingEmployeeId) {
        await hrmApi.updateEmployee(editingEmployeeId, formData)
        showToast(`Employee ${formData.name} updated successfully!`)
      } else {
        await hrmApi.saveEmployee(formData)
        showToast(`Employee ${formData.name} created successfully!`)
      }
      setEmployeeModalOpen(false)
      loadEmployees()
    } catch (err: any) {
      showToast(err.message || 'Failed to save employee', 'error')
    } finally {
      setSaving(false)
    }
  }

  // Toggle Active/Inactive status
  const handleToggleStatus = async (emp: BackendEmployee) => {
    if (!emp.id) return
    const newStatus = emp.status === 'Active' ? 'Inactive' : 'Active'
    try {
      await hrmApi.toggleEmployeeStatus(emp.id, newStatus)
      showToast(`Employee ${emp.name} marked as ${newStatus}`)
      loadEmployees()
    } catch (err: any) {
      showToast(err.message || 'Failed to update employee status', 'error')
    }
  }

  // Soft delete employee
  const handleDelete = async (emp: BackendEmployee) => {
    if (!emp.id) return
    if (!(await confirmAction('Deactivate Employee', `Are you sure you want to deactivate/delete employee "${emp.name}" (${emp.empCode})?`, 'Deactivate', true))) return
    try {
      await hrmApi.deleteEmployee(emp.id)
      showToast(`Employee ${emp.name} deleted successfully`)
      loadEmployees()
    } catch (err: any) {
      showToast(err.message || 'Failed to delete employee', 'error')
    }
  }

  // Open Salary Structure Assign Modal
  const handleOpenSalaryAssign = (emp: BackendEmployee) => {
    setSelectedEmpForSalary(emp)
    setSelectedStructureId(emp.salaryStructureId || '')
    setSalaryModalOpen(true)
  }

  // Submit Salary Assignment
  const handleAssignSalary = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedEmpForSalary?.id || !selectedStructureId) {
      notifyWarning('Please select a valid salary structure.')
      return
    }
    setAssigningSalary(true)
    try {
      await hrmApi.assignSalaryStructure(selectedEmpForSalary.id, Number(selectedStructureId))
      showToast(`Salary structure assigned to ${selectedEmpForSalary.name}`)
      setSalaryModalOpen(false)
      loadEmployees()
    } catch (err: any) {
      showToast(err.message || 'Failed to assign salary structure', 'error')
    } finally {
      setAssigningSalary(false)
    }
  }

  // Open Leave Policy Assign Modal
  const handleOpenLeaveAssign = (emp: BackendEmployee) => {
    setSelectedEmpForLeave(emp)
    setSelectedPolicyId(emp.leavePolicyId || '')
    setTargetYear(new Date().getFullYear())
    setLeaveModalOpen(true)
  }

  // Submit Leave Policy Assignment
  const handleAssignLeavePolicy = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedEmpForLeave?.id || !selectedPolicyId) {
      notifyWarning('Please select a valid leave policy.')
      return
    }
    setAssigningLeave(true)
    try {
      await hrmApi.assignLeavePolicy(selectedEmpForLeave.id, Number(selectedPolicyId), targetYear)
      showToast(`Leave policy assigned and leave count credited for ${selectedEmpForLeave.name}`)
      setLeaveModalOpen(false)
      loadEmployees()
    } catch (err: any) {
      showToast(err.message || 'Failed to assign leave policy', 'error')
    } finally {
      setAssigningLeave(false)
    }
  }

  // View Leave Balances
  const handleViewBalances = async (emp: BackendEmployee) => {
    if (!emp.id) return
    setSelectedEmpForBalance(emp)
    setBalanceModalOpen(true)
    setLoadingBalances(true)
    try {
      const data = await hrmApi.getLeaveBalance(emp.id)
      setEmpBalances(data || [])
    } catch (err: any) {
      showToast(err.message || 'Failed to load leave balances', 'error')
    } finally {
      setLoadingBalances(false)
    }
  }

  return (
    <div className="page-stack">
      {toast && (
        <div className={`erp-toast ${toast.type === 'error' ? 'toast-error' : ''}`}>
          {toast.type === 'error' ? <AlertCircle size={16} /> : <UserCheck size={16} />}
          <span>{toast.message}</span>
        </div>
      )}

      <AppPageHeader
        title="Employee Directory & HR Central"
        subtitle="Personnel records, department distribution, salary structures, and leave policy assignments"
        breadcrumbs={[{ title: 'HRM' }, { title: 'Employees' }]}
        actions={
          <Space>
            <Button onClick={loadEmployees} loading={loading}>Refresh</Button>
            <Button type="primary" icon={<Plus size={15} />} onClick={handleOpenAdd}>
              Add New Employee
            </Button>
          </Space>
        }
      />

      {/* Quick Stats Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
        <AppKpiCard label="Total Registered Staff" value={stats.total} delta="Active personnel directory" icon={<Users size={16} />} />
        <AppKpiCard label="Active Employees" value={stats.active} delta="Currently on payroll" deltaTone="success" icon={<UserCheck size={16} />} accentColor={tokens.colors.success} />
        <AppKpiCard label="Inactive / On Leave" value={stats.inactive + stats.onLeave} delta={`${stats.onLeave} on leave, ${stats.inactive} inactive`} deltaTone="warning" icon={<ShieldAlert size={16} />} accentColor={tokens.colors.warning} />
        <AppKpiCard label="Functional Units" value={stats.depts} delta="Corporate departments" icon={<Building2 size={16} />} accentColor={tokens.colors.accentTeal} />
      </div>

      {/* Department Distribution Chart (Apache ECharts) */}
      <AppChart
        title="Employee Distribution by Department"
        subtitle="Headcount across organizational units"
        height={210}
        loading={loading}
        empty={employees.length === 0}
        exportFileName="hrm-employee-distribution"
        option={(() => {
          const counts: Record<string, number> = {}
          employees.forEach(e => {
            const d = e.department || 'Unassigned'
            counts[d] = (counts[d] || 0) + 1
          })
          return {
            tooltip: { trigger: 'axis' },
            xAxis: { type: 'category', data: Object.keys(counts) },
            yAxis: { type: 'value' },
            series: [
              {
                name: 'Employees',
                type: 'bar',
                barMaxWidth: 36,
                data: Object.values(counts),
                itemStyle: { color: tokens.colors.primaryNavy, borderRadius: [4, 4, 0, 0] },
              },
            ],
          } as EChartsOption
        })()}
      />

      {/* All Employee Records (AntD Card + TanStack Table) */}
      <AppCard title={`All Employee Records (${filtered.length})`} styles={{ body: { padding: 0 } }}>
        <AppTable
          loading={loading}
          data={filtered}
          searchValue={query}
          onSearchChange={setQuery}
          searchPlaceholder="Search name, Code, NID, Phone, Role..."
          emptyMessage="No employee records match the search filter."
          filters={
            <Space wrap>
              <Select
                value={department}
                onChange={setDepartment}
                style={{ width: 190 }}
                options={departmentsList.map(x => ({ value: x, label: x }))}
              />
              <Select
                value={statusFilter}
                onChange={setStatusFilter}
                style={{ width: 150 }}
                options={[
                  { value: 'All', label: 'All Statuses' },
                  { value: 'Active', label: 'Active' },
                  { value: 'Inactive', label: 'Inactive' },
                  { value: 'On Leave', label: 'On Leave' },
                  { value: 'Probationary', label: 'Probationary' },
                  { value: 'Resigned', label: 'Resigned' },
                ]}
              />
            </Space>
          }
          columns={[
            {
              accessorKey: 'name',
              header: 'Employee',
              cell: ({ row }) => {
                const e = row.original
                const initials = (e.name || 'U').split(' ').map(s => s[0]).join('').slice(0, 2).toUpperCase()
                return (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Avatar initials={initials} color={e.status === 'Active' ? 'violet' : 'neutral'} />
                    <div>
                      <div style={{ fontWeight: 600, color: tokens.colors.text }}>{e.name}</div>
                      <div style={{ fontSize: 12, color: tokens.colors.primaryBlue, fontWeight: 500 }}>
                        {e.empCode} · {e.designation}
                      </div>
                    </div>
                  </div>
                )
              },
            },
            {
              accessorKey: 'department',
              header: 'Department',
              cell: ({ row }) => (
                <div>
                  <div style={{ fontWeight: 500 }}>{row.original.department}</div>
                  <div style={{ fontSize: 11.5, color: tokens.colors.textSecondary }}>{row.original.category || 'Staff'}</div>
                </div>
              ),
            },
            {
              accessorKey: 'phone',
              header: 'Contact & NID',
              cell: ({ row }) => (
                <div style={{ fontSize: 12.5 }}>
                  <div>{row.original.phone || '—'}</div>
                  <div style={{ fontSize: 11.5, color: tokens.colors.textSecondary }}>NID: {row.original.nid || '—'}</div>
                </div>
              ),
            },
            {
              accessorKey: 'salary',
              header: 'Salary & Policy',
              cell: ({ row }) => {
                const e = row.original
                return (
                  <div>
                    <div style={{ fontWeight: 700 }}><Money amount={Number(e.salary || 0)} from="USD" /></div>
                    <div style={{ fontSize: 11.5, color: tokens.colors.textSecondary }}>
                      {e.salaryStructureName || 'Default 60/40 Split'}
                    </div>
                    <Button
                      type="link"
                      size="small"
                      style={{ padding: 0, height: 'auto', fontSize: 11.5 }}
                      onClick={() => handleOpenSalaryAssign(e)}
                    >
                      Assign Payroll
                    </Button>
                  </div>
                )
              },
            },
            {
              id: 'leavePolicy',
              header: 'Leave Quota',
              enableSorting: false,
              cell: ({ row }) => (
                <Space direction="vertical" size={2}>
                  <Button size="small" icon={<Award size={12} />} onClick={() => handleViewBalances(row.original)}>
                    Balances
                  </Button>
                  <Button
                    type="link"
                    size="small"
                    style={{ padding: 0, height: 'auto', fontSize: 11.5 }}
                    onClick={() => handleOpenLeaveAssign(row.original)}
                  >
                    + Leave Policy
                  </Button>
                </Space>
              ),
            },
            {
              accessorKey: 'status',
              header: 'Status',
              cell: ({ row }) => <AppStatusBadge status={row.original.status || 'Active'} />,
            },
            {
              id: 'actions',
              header: 'Actions',
              enableSorting: false,
              cell: ({ row }) => {
                const e = row.original
                const isEmpActive = e.status === 'Active'
                return (
                  <Space size={4}>
                    <Button size="small" icon={<Edit3 size={13} />} onClick={() => handleOpenEdit(e)} title="Edit Employee" />
                    <Button
                      size="small"
                      type={isEmpActive ? 'default' : 'primary'}
                      danger={isEmpActive}
                      icon={<Power size={13} />}
                      onClick={() => handleToggleStatus(e)}
                      title={isEmpActive ? 'Deactivate' : 'Activate'}
                    />
                    <Button size="small" danger icon={<Trash2 size={13} />} onClick={() => handleDelete(e)} title="Delete Employee" />
                  </Space>
                )
              },
            },
          ] as ColumnDef<BackendEmployee, unknown>[]}
        />
      </AppCard>

      {/* ─────────────────────────────────────────────────────────────
          1. CREATE / EDIT EMPLOYEE MODAL (WITH MANDATORY FIELDS)
      ───────────────────────────────────────────────────────────── */}
      {employeeModalOpen && (
        <div className="modal-backdrop">
          <div className="erp-modal modal-lg">
            <div className="modal-head">
              <div>
                <h2>{editingEmployeeId ? 'Update Employee Profile' : 'Register New Employee'}</h2>
                <p>Complete personnel onboarding form. Fields marked with * are mandatory.</p>
              </div>
              <button className="modal-close" onClick={() => setEmployeeModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body form-grid">
                {/* Employee Code */}
                <label className="form-field">
                  <span>Employee ID / Code *</span>
                  <input
                    required
                    placeholder="e.g. EMP-001"
                    value={formData.empCode || ''}
                    onChange={e => setFormData({ ...formData, empCode: e.target.value })}
                  />
                </label>

                {/* Full Name */}
                <label className="form-field">
                  <span>Full Legal Name *</span>
                  <input
                    required
                    placeholder="e.g. Tanvir Hossain"
                    value={formData.name || ''}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                  />
                </label>

                {/* Mandatory NID */}
                <label className="form-field">
                  <span style={{ fontWeight: 700, color: 'var(--primary)' }}>National ID (NID) *</span>
                  <input
                    required
                    placeholder="e.g. 19942691234567890"
                    value={formData.nid || ''}
                    onChange={e => setFormData({ ...formData, nid: e.target.value })}
                  />
                </label>

                {/* Mandatory Mobile Phone */}
                <label className="form-field">
                  <span style={{ fontWeight: 700, color: 'var(--primary)' }}>Phone Number *</span>
                  <input
                    required
                    placeholder="e.g. +880 1712-345678"
                    value={formData.phone || ''}
                    onChange={e => setFormData({ ...formData, phone: e.target.value })}
                  />
                </label>

                {/* Mandatory Present Address */}
                <label className="form-field full-width">
                  <span style={{ fontWeight: 700, color: 'var(--primary)' }}>Present / Permanent Address *</span>
                  <textarea
                    required
                    rows={2}
                    placeholder="e.g. House 42, Road 11, Sector 4, Uttara, Dhaka-1230"
                    value={formData.address || ''}
                    onChange={e => setFormData({ ...formData, address: e.target.value })}
                  />
                </label>

                {/* Email Address */}
                <label className="form-field">
                  <span>Official Email</span>
                  <input
                    type="email"
                    placeholder="tanvir@msrtechnologiesbd.com"
                    value={formData.email || ''}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                  />
                </label>

                {/* Department */}
                <label className="form-field">
                  <span>Department *</span>
                  <select
                    value={formData.department}
                    onChange={e => setFormData({ ...formData, department: e.target.value })}
                  >
                    <option value="Executive Suite">Executive Suite</option>
                    <option value="Operations Directorate">Operations Directorate</option>
                    <option value="Marketing & CRM">Marketing &amp; CRM</option>
                    <option value="Design Studio">Design Studio</option>
                    <option value="Product Development">Product Development</option>
                    <option value="Production & Manufacturing">Production &amp; Manufacturing</option>
                    <option value="Logistics & Supply Chain">Logistics &amp; Supply Chain</option>
                    <option value="Finance & Accounts">Finance &amp; Accounts</option>
                    <option value="Information Technology">Information Technology</option>
                  </select>
                </label>

                {/* Designation - Dynamic Independent Selection */}
                <label className="form-field">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>Designation / Role *</span>
                    <button
                      type="button"
                      className="btn btn-link btn-compact"
                      style={{ fontSize: '11.5px', padding: 0, color: 'var(--primary)', fontWeight: 600 }}
                      onClick={async () => {
                        const newName = prompt('Enter New Designation Title (e.g. Lead Merchandiser):')
                        if (newName && newName.trim()) {
                          try {
                            const created = await hrmApi.saveDesignation({
                              name: newName.trim(),
                              code: `DES-${String(designations.length + 1).padStart(3, '0')}`,
                              department: formData.department
                            })
                            loadDesignations()
                            setFormData(prev => ({ ...prev, designation: created.name }))
                            showToast(`Designation "${created.name}" created and assigned!`)
                          } catch (err: any) {
                            showToast(err.message || 'Failed to create designation', 'error')
                          }
                        }
                      }}
                    >
                      + Add New
                    </button>
                  </div>
                  <select
                    required
                    value={formData.designation || ''}
                    onChange={e => setFormData({ ...formData, designation: e.target.value })}
                  >
                    <option value="">-- Choose Designation --</option>
                    {designations.map(d => (
                      <option key={d.id || d.code} value={d.name}>
                        {d.name} {d.department ? `(${d.department})` : ''}
                      </option>
                    ))}
                  </select>
                </label>

                {/* Work Location */}
                <label className="form-field">
                  <span>Work Location</span>
                  <input
                    placeholder="e.g. Head Office (Dhaka)"
                    value={formData.location || ''}
                    onChange={e => setFormData({ ...formData, location: e.target.value })}
                  />
                </label>

                {/* Salary Policy / Structure */}
                <label className="form-field">
                  <span>Salary Policy / Structure</span>
                  <select
                    value={formData.salaryStructureId || ''}
                    onChange={e => {
                      const sid = e.target.value ? Number(e.target.value) : undefined
                      const st = salaryStructures.find(x => x.id === sid)
                      setFormData({
                        ...formData,
                        salaryStructureId: sid,
                        salaryStructureName: st?.name || undefined,
                        salary: st?.basicSalary ?? formData.salary,
                      })
                    }}
                  >
                    <option value="">Default 60/40 Split (Manual Base)</option>
                    {salaryStructures.map(s => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.code})
                      </option>
                    ))}
                  </select>
                </label>

                {/* Base Monthly Salary */}
                <label className="form-field">
                  <span>Base Monthly Salary ({activeCurrency.symbol})</span>
                  <input
                    type="number"
                    value={formData.salary || 0}
                    onChange={e => setFormData({ ...formData, salary: Number(e.target.value) })}
                  />
                </label>

                {/* Joining Date */}
                <label className="form-field">
                  <span>Joining Date</span>
                  <input
                    type="date"
                    value={formData.joiningDate || ''}
                    onChange={e => setFormData({ ...formData, joiningDate: e.target.value })}
                  />
                </label>

                {/* Gender */}
                <label className="form-field">
                  <span>Gender</span>
                  <select
                    value={formData.gender || 'Male'}
                    onChange={e => setFormData({ ...formData, gender: e.target.value })}
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </label>

                {/* Blood Group */}
                <label className="form-field">
                  <span>Blood Group</span>
                  <select
                    value={formData.bloodGroup || 'B+'}
                    onChange={e => setFormData({ ...formData, bloodGroup: e.target.value })}
                  >
                    <option value="A+">A+</option>
                    <option value="A-">A-</option>
                    <option value="B+">B+</option>
                    <option value="B-">B-</option>
                    <option value="O+">O+</option>
                    <option value="O-">O-</option>
                    <option value="AB+">AB+</option>
                    <option value="AB-">AB-</option>
                  </select>
                </label>

                {/* Status */}
                <label className="form-field">
                  <span>Employment Status</span>
                  <select
                    value={formData.status}
                    onChange={e => setFormData({ ...formData, status: e.target.value })}
                  >
                    <option value="Active">Active (On Duty)</option>
                    <option value="Inactive">Inactive / Suspended</option>
                    <option value="Probationary">Probationary</option>
                    <option value="On Leave">On Leave</option>
                    <option value="Contractual">Contractual</option>
                    <option value="Resigned">Resigned</option>
                  </select>
                </label>
              </div>

              <div className="modal-foot">
                <button type="button" className="btn btn-secondary" onClick={() => setEmployeeModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? <Loader2 size={16} className="spin" /> : <Check size={16} />}
                  {editingEmployeeId ? 'Update Employee' : 'Register Employee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          2. ASSIGN SALARY STRUCTURE MODAL
      ───────────────────────────────────────────────────────────── */}
      {salaryModalOpen && selectedEmpForSalary && (
        <div className="modal-backdrop">
          <div className="erp-modal modal-md">
            <div className="modal-head">
              <div>
                <h2>Assign Dynamic Salary Structure</h2>
                <p>Assign structured payroll grade &amp; breakdown to <strong>{selectedEmpForSalary.name}</strong> ({selectedEmpForSalary.empCode})</p>
              </div>
              <button className="modal-close" onClick={() => setSalaryModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleAssignSalary}>
              <div className="modal-body form-grid">
                <label className="form-field full-width">
                  <span>Select Salary Structure *</span>
                  <select
                    required
                    value={selectedStructureId}
                    onChange={e => setSelectedStructureId(e.target.value ? Number(e.target.value) : '')}
                  >
                    <option value="">-- Choose Salary Structure --</option>
                    {salaryStructures.map(s => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.code}) - Basic: ${Number(s.basicSalary || 0).toLocaleString()}
                      </option>
                    ))}
                  </select>
                </label>

                {selectedStructureId && (
                  <div className="full-width" style={{ background: 'var(--panel-bg-alt, #f8f9fa)', padding: '14px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                    {(() => {
                      const st = salaryStructures.find(x => x.id === Number(selectedStructureId))
                      if (!st) return null
                      const basic = Number(st.basicSalary || 0)
                      const houseRent = basic * (Number(st.houseRentPercent || 0) / 100)
                      const medical = Number(st.medicalAllowance || 0)
                      const transport = Number(st.transportAllowance || 0)
                      const other = Number(st.otherAllowances || 0)
                      const totalAllow = houseRent + medical + transport + other
                      const gross = basic + totalAllow
                      return (
                        <div style={{ fontSize: '13px' }}>
                          <h4 style={{ marginBottom: '8px', color: 'var(--text-primary)' }}>Structure Breakdown: {st.name}</h4>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                            <div>Basic Salary: <strong>${basic.toLocaleString()}</strong></div>
                            <div>House Rent ({st.houseRentPercent}%): <strong>${houseRent.toLocaleString()}</strong></div>
                            <div>Medical Allowance: <strong>${medical.toLocaleString()}</strong></div>
                            <div>Transport Allowance: <strong>${transport.toLocaleString()}</strong></div>
                            <div>Other Allowances: <strong>${other.toLocaleString()}</strong></div>
                            <div>Estimated Gross: <strong style={{ color: 'var(--success)' }}>${gross.toLocaleString()}</strong></div>
                          </div>
                        </div>
                      )
                    })()}
                  </div>
                )}
              </div>
              <div className="modal-foot">
                <button type="button" className="btn btn-secondary" onClick={() => setSalaryModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={assigningSalary}>
                  {assigningSalary ? <Loader2 size={16} className="spin" /> : <Check size={16} />}
                  Confirm Assignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          3. ASSIGN LEAVE POLICY MODAL
      ───────────────────────────────────────────────────────────── */}
      {leaveModalOpen && selectedEmpForLeave && (
        <div className="modal-backdrop">
          <div className="erp-modal modal-md">
            <div className="modal-head">
              <div>
                <h2>Assign Leave Policy &amp; Quota</h2>
                <p>Assign leave entitlement and credit leave quota to <strong>{selectedEmpForLeave.name}</strong></p>
              </div>
              <button className="modal-close" onClick={() => setLeaveModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleAssignLeavePolicy}>
              <div className="modal-body form-grid">
                <label className="form-field full-width">
                  <span>Select Leave Policy *</span>
                  <select
                    required
                    value={selectedPolicyId}
                    onChange={e => setSelectedPolicyId(e.target.value ? Number(e.target.value) : '')}
                  >
                    <option value="">-- Choose Leave Policy --</option>
                    {leavePolicies.map(lp => (
                      <option key={lp.id} value={lp.id}>
                        {lp.name} ({lp.leaveType}) - {lp.annualEntitlement} Days/Year
                      </option>
                    ))}
                  </select>
                </label>

                <label className="form-field">
                  <span>Calendar Year *</span>
                  <input
                    type="number"
                    required
                    value={targetYear}
                    onChange={e => setTargetYear(Number(e.target.value))}
                  />
                </label>

                {selectedPolicyId && (
                  <div className="full-width" style={{ background: 'var(--primary-light)', padding: '12px 14px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                    {(() => {
                      const pol = leavePolicies.find(x => x.id === Number(selectedPolicyId))
                      if (!pol) return null
                      return (
                        <div style={{ fontSize: '13px' }}>
                          <strong>Policy Details:</strong> {pol.name}
                          <div>Type: <strong>{pol.leaveType}</strong></div>
                          <div>Annual Quota: <strong>{pol.annualEntitlement} days</strong></div>
                          <div>Max Consecutive Days: <strong>{pol.maxConsecutiveDays || 'Unlimited'}</strong></div>
                          <div>Carry Forward Allowed: <strong>{pol.carryForwardAllowed ? `Yes (Max ${pol.carryForwardMax} days)` : 'No'}</strong></div>
                        </div>
                      )
                    })()}
                  </div>
                )}
              </div>
              <div className="modal-foot">
                <button type="button" className="btn btn-secondary" onClick={() => setLeaveModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={assigningLeave}>
                  {assigningLeave ? <Loader2 size={16} className="spin" /> : <Check size={16} />}
                  Assign Policy &amp; Credit Ledger
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          4. LEAVE BALANCE VIEWER MODAL
      ───────────────────────────────────────────────────────────── */}
      {balanceModalOpen && selectedEmpForBalance && (
        <div className="modal-backdrop">
          <div className="erp-modal modal-md">
            <div className="modal-head">
              <div>
                <h2>Leave Balance Ledger</h2>
                <p>Available leave balances for <strong>{selectedEmpForBalance.name}</strong> ({selectedEmpForBalance.empCode})</p>
              </div>
              <button className="modal-close" onClick={() => setBalanceModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              {loadingBalances ? (
                <div style={{ padding: '2rem', textAlign: 'center' }}>
                  <Loader2 size={24} className="spin" style={{ margin: '0 auto 0.5rem' }} />
                  Loading balance ledger...
                </div>
              ) : empBalances.length === 0 ? (
                <div style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                  No leave ledger has been allocated yet for this employee.
                  <div style={{ marginTop: '10px' }}>
                    <button
                      className="btn btn-primary btn-compact"
                      onClick={() => {
                        setBalanceModalOpen(false)
                        handleOpenLeaveAssign(selectedEmpForBalance)
                      }}
                    >
                      Assign Leave Policy Now
                    </button>
                  </div>
                </div>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left', fontSize: '12px' }}>
                      <th style={{ padding: '8px' }}>LEAVE TYPE</th>
                      <th style={{ padding: '8px' }}>ENTITLED</th>
                      <th style={{ padding: '8px' }}>USED</th>
                      <th style={{ padding: '8px' }}>AVAILABLE</th>
                    </tr>
                  </thead>
                  <tbody>
                    {empBalances.map(b => (
                      <tr key={b.id || b.leaveType} style={{ borderBottom: '1px solid var(--border)', fontSize: '13px' }}>
                        <td style={{ padding: '8px', fontWeight: 600 }}>{b.leaveType}</td>
                        <td style={{ padding: '8px' }}>{b.entitledDays} days</td>
                        <td style={{ padding: '8px', color: 'var(--danger)' }}>{b.usedDays} days</td>
                        <td style={{ padding: '8px' }}>
                          <span className={`badge ${Number(b.balanceDays) > 0 ? 'badge-success' : 'badge-danger'}`} style={{ fontWeight: 700 }}>
                            {b.balanceDays} days left
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <div className="modal-foot">
              <button type="button" className="btn btn-secondary" onClick={() => setBalanceModalOpen(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
