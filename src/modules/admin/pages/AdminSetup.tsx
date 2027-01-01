import { useState, useEffect } from 'react'
import {
  Building2, Calendar, Clock, DollarSign, Shield, Plus,
  Pencil, Trash2, CheckCircle2, AlertCircle, Save, X, Search,
  Briefcase, CheckSquare, Settings2, RefreshCw, Upload, Image as ImageIcon
} from 'lucide-react'
import { useAuth } from '../../../platform/useAuth'
import { Tag } from 'antd'
import {
  adminSetupApi, OrganizationSettings, AttendancePolicy,
  Holiday, LeavePolicy, SalaryGrade, SalaryStructure, resolveBackendUrl
} from '../../../services/api'
import { confirmAction, useCurrency } from '../../../design-system'
import { useBranding } from '../../../core/branding/BrandingContext'

type TabKey = 'organization' | 'attendance' | 'holidays' | 'leaves' | 'salary'

const SECTION_META: Record<TabKey, { eyebrow: string; title: string; subtitle: string }> = {
  organization: {
    eyebrow: 'SYSTEM CONFIGURATION · ORGANIZATION',
    title: 'Organization Settings',
    subtitle: 'Company profile, legal registration, timezone, fiscal year, and working schedule.'
  },
  attendance: {
    eyebrow: 'SYSTEM CONFIGURATION · SHIFTS & RULES',
    title: 'Attendance Policies & Shifts',
    subtitle: 'Shift timings, grace periods, overtime thresholds, and late deduction rules.'
  },
  holidays: {
    eyebrow: 'SYSTEM CONFIGURATION · CALENDAR',
    title: 'Holiday Calendar',
    subtitle: 'Official public holidays, festival observances, and company-wide off days.'
  },
  leaves: {
    eyebrow: 'SYSTEM CONFIGURATION · ENTITLEMENTS',
    title: 'Leave Policies Setup',
    subtitle: 'Annual leave quotas, carry-forward limits, and approval rules.'
  },
  salary: {
    eyebrow: 'SYSTEM CONFIGURATION · COMPENSATION',
    title: 'Salary Grades & Structures',
    subtitle: 'Pay grades, basic salary bands, allowances, and deduction templates.'
  }
}

export default function AdminSetup({ section }: { section?: TabKey }) {
  const { can, currentUser, assignedRoles } = useAuth()
  const { refreshBranding } = useBranding()
  const [activeTab, setActiveTab] = useState<TabKey>(section || 'organization')
  const [logoUploading, setLogoUploading] = useState(false)

  const isAdminUser =
    currentUser?.userTypeName?.toUpperCase().includes('ADMIN') ||
    assignedRoles.some((r) => r.userRoleMaster?.name?.toUpperCase().includes('ADMIN')) ||
    can.edit('/admin/setup/organization')

  useEffect(() => {
    if (section) setActiveTab(section)
  }, [section])
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null)
  const { activeCurrency } = useCurrency()
  const [loading, setLoading] = useState(false)

  // State (populated from PostgreSQL backend)
  const [orgSettings, setOrgSettings] = useState<OrganizationSettings>({
    companyName: '',
    companyCode: '',
    legalName: '',
    taxId: '',
    email: '',
    phone: '',
    website: '',
    address: '',
    timeZone: 'Asia/Dhaka (UTC+6)',
    fiscalYear: 'July - June',
    currency: 'BDT',
    dateFormat: 'YYYY-MM-DD',
    workingDays: 'Sunday,Monday,Tuesday,Wednesday,Thursday',
    weeklyHolidays: 'Friday,Saturday',
    officeStartTime: '09:00',
    officeEndTime: '18:00',
    defaultDailyHours: 8.0
  })

  const [attendancePolicies, setAttendancePolicies] = useState<AttendancePolicy[]>([])
  const [holidays, setHolidays] = useState<Holiday[]>([])
  const [leavePolicies, setLeavePolicies] = useState<LeavePolicy[]>([])
  const [salaryGrades, setSalaryGrades] = useState<SalaryGrade[]>([])
  const [salaryStructures, setSalaryStructures] = useState<SalaryStructure[]>([])

  // Modals
  const [attModalOpen, setAttModalOpen] = useState(false)
  const [editingAtt, setEditingAtt] = useState<Partial<AttendancePolicy> | null>(null)

  const [holidayModalOpen, setHolidayModalOpen] = useState(false)
  const [editingHoliday, setEditingHoliday] = useState<Partial<Holiday> | null>(null)

  const [leaveModalOpen, setLeaveModalOpen] = useState(false)
  const [editingLeave, setEditingLeave] = useState<Partial<LeavePolicy> | null>(null)

  const [gradeModalOpen, setGradeModalOpen] = useState(false)
  const [editingGrade, setEditingGrade] = useState<Partial<SalaryGrade> | null>(null)

  const [structureModalOpen, setStructureModalOpen] = useState(false)
  const [editingStructure, setEditingStructure] = useState<Partial<SalaryStructure> | null>(null)

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3500)
  }

  const loadAll = () => {
    setLoading(true)
    Promise.allSettled([
      adminSetupApi.getOrganizationSettings().then(res => { if (res) setOrgSettings(res) }),
      adminSetupApi.getAttendancePolicies().then(res => setAttendancePolicies(res || [])),
      adminSetupApi.getHolidays().then(res => setHolidays(res || [])),
      adminSetupApi.getLeavePolicies().then(res => setLeavePolicies(res || [])),
      adminSetupApi.getSalaryGrades().then(res => setSalaryGrades(res || [])),
      adminSetupApi.getSalaryStructures().then(res => setSalaryStructures(res || []))
    ]).finally(() => setLoading(false))
  }

  useEffect(() => {
    loadAll()
  }, [])

  // --- Org Settings Handlers ---
  const handleSaveOrgSettings = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const saved = await adminSetupApi.saveOrganizationSettings(orgSettings)
      setOrgSettings(saved)
      showToast('Organization settings saved successfully')
    } catch (err: any) {
      showToast(err.message || 'Failed to save organization settings', 'error')
    }
  }

  // --- Attendance Policy Handlers ---
  const handleSaveAttendancePolicy = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingAtt?.name || !editingAtt?.code) {
      showToast('Name and Policy Code are required', 'error')
      return
    }
    try {
      await adminSetupApi.saveAttendancePolicy(editingAtt)
      showToast('Attendance policy saved successfully')
      setAttModalOpen(false)
      setEditingAtt(null)
      adminSetupApi.getAttendancePolicies().then(res => setAttendancePolicies(res || []))
    } catch (err: any) {
      showToast(err.message || 'Failed to save policy', 'error')
    }
  }

  const handleDeleteAttendancePolicy = async (id: number) => {
    if (!(await confirmAction('Deactivate Attendance Policy', 'Are you sure you want to deactivate this attendance policy?', 'Deactivate', true))) return
    try {
      await adminSetupApi.deleteAttendancePolicy(id)
      showToast('Policy deactivated')
      adminSetupApi.getAttendancePolicies().then(res => setAttendancePolicies(res || []))
    } catch (err: any) {
      showToast('Failed to delete policy', 'error')
    }
  }

  // --- Holiday Handlers ---
  const handleSaveHoliday = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingHoliday?.name || !editingHoliday?.holidayDate) {
      showToast('Holiday name and date are required', 'error')
      return
    }
    try {
      await adminSetupApi.saveHoliday(editingHoliday)
      showToast('Holiday saved successfully')
      setHolidayModalOpen(false)
      setEditingHoliday(null)
      adminSetupApi.getHolidays().then(res => setHolidays(res || []))
    } catch (err: any) {
      showToast(err.message || 'Failed to save holiday', 'error')
    }
  }

  const handleDeleteHoliday = async (id: number) => {
    if (!(await confirmAction('Delete Holiday', 'Are you sure you want to delete this holiday record?', 'Delete', true))) return
    try {
      await adminSetupApi.deleteHoliday(id)
      showToast('Holiday deleted')
      adminSetupApi.getHolidays().then(res => setHolidays(res || []))
    } catch (err: any) {
      showToast('Failed to delete holiday', 'error')
    }
  }

  // --- Leave Policy Handlers ---
  const handleSaveLeavePolicy = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingLeave?.name || !editingLeave?.leaveType) {
      showToast('Policy name and leave category are required', 'error')
      return
    }
    try {
      await adminSetupApi.saveLeavePolicy(editingLeave)
      showToast('Leave policy saved successfully')
      setLeaveModalOpen(false)
      setEditingLeave(null)
      adminSetupApi.getLeavePolicies().then(res => setLeavePolicies(res || []))
    } catch (err: any) {
      showToast(err.message || 'Failed to save leave policy', 'error')
    }
  }

  const handleDeleteLeavePolicy = async (id: number) => {
    if (!(await confirmAction('Deactivate Leave Policy', 'Are you sure you want to deactivate this leave policy?', 'Deactivate', true))) return
    try {
      await adminSetupApi.deleteLeavePolicy(id)
      showToast('Leave policy deactivated')
      adminSetupApi.getLeavePolicies().then(res => setLeavePolicies(res || []))
    } catch (err: any) {
      showToast('Failed to delete policy', 'error')
    }
  }

  // --- Salary Grade Handlers ---
  const handleSaveGrade = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingGrade?.name || !editingGrade?.code) {
      showToast('Grade name and code are required', 'error')
      return
    }
    try {
      await adminSetupApi.saveSalaryGrade(editingGrade)
      showToast('Salary grade saved')
      setGradeModalOpen(false)
      setEditingGrade(null)
      adminSetupApi.getSalaryGrades().then(res => setSalaryGrades(res || []))
    } catch (err: any) {
      showToast(err.message || 'Failed to save grade', 'error')
    }
  }

  const handleDeleteGrade = async (id: number) => {
    if (!(await confirmAction('Deactivate Salary Grade', 'Deactivate this salary grade?', 'Deactivate', true))) return
    try {
      await adminSetupApi.deleteSalaryGrade(id)
      showToast('Salary grade deactivated')
      adminSetupApi.getSalaryGrades().then(res => setSalaryGrades(res || []))
    } catch (err: any) {
      showToast('Failed to delete grade', 'error')
    }
  }

  // --- Salary Structure Handlers ---
  const handleSaveStructure = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingStructure?.name || !editingStructure?.code) {
      showToast('Structure name and code are required', 'error')
      return
    }
    try {
      await adminSetupApi.saveSalaryStructure(editingStructure)
      showToast('Salary structure saved')
      setStructureModalOpen(false)
      setEditingStructure(null)
      adminSetupApi.getSalaryStructures().then(res => setSalaryStructures(res || []))
    } catch (err: any) {
      showToast(err.message || 'Failed to save salary structure', 'error')
    }
  }

  const handleDeleteStructure = async (id: number) => {
    if (!(await confirmAction('Deactivate Salary Structure', 'Deactivate this salary structure?', 'Deactivate', true))) return
    try {
      await adminSetupApi.deleteSalaryStructure(id)
      showToast('Salary structure deactivated')
      adminSetupApi.getSalaryStructures().then(res => setSalaryStructures(res || []))
    } catch (err: any) {
      showToast('Failed to delete salary structure', 'error')
    }
  }

  return (
    <div className="page-stack">
      {/* Toast Notification */}
      {toast && (
        <div className={`erp-toast ${toast.type === 'error' ? 'toast-error' : ''}`}>
          {toast.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Page Header */}
      <div className="module-heading">
        <div>
          <div className="eyebrow">{SECTION_META[activeTab].eyebrow}</div>
          <h1>{SECTION_META[activeTab].title}</h1>
          <p>{SECTION_META[activeTab].subtitle}</p>
        </div>
        <div className="module-actions">
          <button className="btn btn-light" onClick={loadAll} title="Reload configurations">
            <RefreshCw size={14} className={loading ? 'spin' : ''} /> Reload
          </button>
        </div>
      </div>

      {/* Tabs (shown only when accessed without a dedicated sidebar route) */}
      {!section && (
        <div className="tab-bar">
        <button
          className={`tab-btn ${activeTab === 'organization' ? 'active' : ''}`}
          onClick={() => setActiveTab('organization')}
        >
          <Building2 size={16} /> Organization Profile
        </button>
        <button
          className={`tab-btn ${activeTab === 'attendance' ? 'active' : ''}`}
          onClick={() => setActiveTab('attendance')}
        >
          <Clock size={16} /> Attendance Policies &amp; Shifts ({attendancePolicies.length})
        </button>
        <button
          className={`tab-btn ${activeTab === 'holidays' ? 'active' : ''}`}
          onClick={() => setActiveTab('holidays')}
        >
          <Calendar size={16} /> Holiday Calendar ({holidays.length})
        </button>
        <button
          className={`tab-btn ${activeTab === 'leaves' ? 'active' : ''}`}
          onClick={() => setActiveTab('leaves')}
        >
          <CheckSquare size={16} /> Leave Policies ({leavePolicies.length})
        </button>
        <button
          className={`tab-btn ${activeTab === 'salary' ? 'active' : ''}`}
          onClick={() => setActiveTab('salary')}
        >
          <DollarSign size={16} /> Salary &amp; Payroll Rules ({salaryStructures.length})
        </button>
      </div>
      )}

      {/* ────────────────────────────────────────────────────────────── */}
      {/* 1. ORGANIZATION SETUP TAB                                      */}
      {/* ────────────────────────────────────────────────────────────── */}
      {activeTab === 'organization' && (
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h3>Organization Information &amp; Working Baseline</h3>
              <p>Core enterprise parameters, timezone, working days, and default operating hours.</p>
            </div>
          </div>

          <div
            style={{
              margin: '1.25rem 1.5rem 0',
              padding: '1rem 1.25rem',
              borderRadius: 10,
              border: '1px solid var(--border)',
              background: 'var(--bg-secondary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '1rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: 10,
                  border: '1px solid var(--border)',
                  background: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                  flexShrink: 0,
                }}
              >
                {orgSettings.logoUrl ? (
                  <img
                    src={resolveBackendUrl(orgSettings.logoUrl) || undefined}
                    alt="Company Logo"
                    style={{ width: '100%', height: '100%', objectFit: 'contain', padding: 4 }}
                  />
                ) : (
                  <ImageIcon size={26} style={{ color: 'var(--text-muted)' }} />
                )}
              </div>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-primary)' }}>
                  Company Logo (Login, Sidebar Drawer &amp; Reports)
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                  PNG, JPG, WEBP, or SVG. Stored on backend and displayed across login, navigation drawer, and exported PDF reports.
                </div>
                {!isAdminUser && (
                  <div style={{ fontSize: 12, color: 'var(--danger)', marginTop: 4 }}>
                    Administrator access required to upload or change the company logo.
                  </div>
                )}
              </div>
            </div>

            {isAdminUser && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <label
                  className="btn btn-primary"
                  style={{ cursor: logoUploading ? 'not-allowed' : 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}
                >
                  <Upload size={15} />
                  <span>{logoUploading ? 'Uploading...' : orgSettings.logoUrl ? 'Change Logo' : 'Upload Logo'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    disabled={logoUploading}
                    style={{ display: 'none' }}
                    onChange={async (e) => {
                      const file = e.target.files?.[0]
                      e.target.value = ''
                      if (!file) return
                      setLogoUploading(true)
                      try {
                        const updated = await adminSetupApi.uploadOrganizationLogo(file)
                        setOrgSettings(updated)
                        await refreshBranding()
                        showToast('Company logo updated successfully.')
                      } catch (err) {
                        showToast(err instanceof Error ? err.message : 'Failed to upload logo', 'error')
                      } finally {
                        setLogoUploading(false)
                      }
                    }}
                  />
                </label>
                {orgSettings.logoUrl && (
                  <button
                    type="button"
                    className="btn btn-light"
                    disabled={logoUploading}
                    onClick={async () => {
                      setLogoUploading(true)
                      try {
                        const updated = await adminSetupApi.removeOrganizationLogo()
                        setOrgSettings(updated)
                        await refreshBranding()
                        showToast('Company logo removed.')
                      } catch (err) {
                        showToast(err instanceof Error ? err.message : 'Failed to remove logo', 'error')
                      } finally {
                        setLogoUploading(false)
                      }
                    }}
                  >
                    <Trash2 size={15} /> Remove
                  </button>
                )}
              </div>
            )}
          </div>

          <form onSubmit={handleSaveOrgSettings} className="form-grid" style={{ padding: '1.5rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.25rem' }}>
            <label className="form-field">
              <span>Company Legal Name *</span>
              <input
                required
                value={orgSettings.companyName || ''}
                onChange={e => setOrgSettings({ ...orgSettings, companyName: e.target.value })}
              />
            </label>

            <label className="form-field">
              <span>Company Code</span>
              <input
                value={orgSettings.companyCode || ''}
                onChange={e => setOrgSettings({ ...orgSettings, companyCode: e.target.value })}
              />
            </label>

            <label className="form-field">
              <span>Tax / BIN Number</span>
              <input
                value={orgSettings.taxId || ''}
                onChange={e => setOrgSettings({ ...orgSettings, taxId: e.target.value })}
              />
            </label>

            <label className="form-field">
              <span>Official Email</span>
              <input
                type="email"
                value={orgSettings.email || ''}
                onChange={e => setOrgSettings({ ...orgSettings, email: e.target.value })}
              />
            </label>

            <label className="form-field">
              <span>Phone</span>
              <input
                value={orgSettings.phone || ''}
                onChange={e => setOrgSettings({ ...orgSettings, phone: e.target.value })}
              />
            </label>

            <label className="form-field">
              <span>Website</span>
              <input
                value={orgSettings.website || ''}
                onChange={e => setOrgSettings({ ...orgSettings, website: e.target.value })}
              />
            </label>

            <label className="form-field" style={{ gridColumn: '1 / -1' }}>
              <span>Registered Headquarters Address</span>
              <input
                value={orgSettings.address || ''}
                onChange={e => setOrgSettings({ ...orgSettings, address: e.target.value })}
              />
            </label>

            <label className="form-field">
              <span>Time Zone</span>
              <select
                value={orgSettings.timeZone || 'Asia/Dhaka (UTC+6)'}
                onChange={e => setOrgSettings({ ...orgSettings, timeZone: e.target.value })}
              >
                <option value="Asia/Dhaka (UTC+6)">Asia/Dhaka (UTC+6)</option>
                <option value="UTC">UTC / GMT</option>
                <option value="Asia/Dubai (UTC+4)">Asia/Dubai (UTC+4)</option>
                <option value="Europe/London (GMT/BST)">Europe/London</option>
                <option value="America/New_York (EST)">America/New_York (EST)</option>
              </select>
            </label>

            <label className="form-field">
              <span>Fiscal Year</span>
              <select
                value={orgSettings.fiscalYear || 'July - June'}
                onChange={e => setOrgSettings({ ...orgSettings, fiscalYear: e.target.value })}
              >
                <option value="July - June">July - June (Bangladesh Std)</option>
                <option value="January - December">January - December (Calendar Year)</option>
                <option value="April - March">April - March</option>
              </select>
            </label>

            <label className="form-field">
              <span>Operating Currency</span>
              <select
                value={orgSettings.currency || 'USD'}
                onChange={e => setOrgSettings({ ...orgSettings, currency: e.target.value })}
              >
                <option value="USD">USD ($) - US Dollar</option>
                <option value="BDT">BDT (৳) - Bangladeshi Taka</option>
                <option value="EUR">EUR (€) - Euro</option>
                <option value="GBP">GBP (£) - British Pound</option>
              </select>
            </label>

            <label className="form-field">
              <span>Standard Daily Required Hours</span>
              <input
                type="number"
                step="0.5"
                value={orgSettings.defaultDailyHours || 8}
                onChange={e => setOrgSettings({ ...orgSettings, defaultDailyHours: parseFloat(e.target.value) || 8 })}
              />
            </label>

            <label className="form-field">
              <span>Default Office Start Time</span>
              <input
                type="time"
                value={orgSettings.officeStartTime || '09:00'}
                onChange={e => setOrgSettings({ ...orgSettings, officeStartTime: e.target.value })}
              />
            </label>

            <label className="form-field">
              <span>Default Office Closing Time</span>
              <input
                type="time"
                value={orgSettings.officeEndTime || '18:00'}
                onChange={e => setOrgSettings({ ...orgSettings, officeEndTime: e.target.value })}
              />
            </label>

            <div className="form-field" style={{ gridColumn: '1 / -1' }}>
              <span>Working Days (Click to toggle)</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, paddingTop: 4 }}>
                {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map(day => {
                  const selectedDays = (orgSettings.workingDays || 'Sunday,Monday,Tuesday,Wednesday,Thursday')
                    .split(',')
                    .map(d => d.trim())
                    .filter(Boolean)
                  const isWorking = selectedDays.includes(day)
                  return (
                    <Tag.CheckableTag
                      key={day}
                      checked={isWorking}
                      onChange={checked => {
                        const allDays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
                        const nextWorking = checked
                          ? allDays.filter(d => selectedDays.includes(d) || d === day)
                          : selectedDays.filter(d => d !== day)
                        const nextHolidays = allDays.filter(d => !nextWorking.includes(d))
                        setOrgSettings({
                          ...orgSettings,
                          workingDays: nextWorking.join(','),
                          weeklyHolidays: nextHolidays.join(','),
                        })
                      }}
                      style={{
                        padding: '4px 12px',
                        fontSize: 13,
                        borderRadius: 6,
                        border: '1px solid var(--border)',
                      }}
                    >
                      {day}
                    </Tag.CheckableTag>
                  )
                })}
              </div>
            </div>

            <div className="form-field" style={{ gridColumn: '1 / -1' }}>
              <span>Weekly Holidays (Auto-synced from non-working days)</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, paddingTop: 4 }}>
                {(orgSettings.weeklyHolidays || 'Friday,Saturday')
                  .split(',')
                  .map(d => d.trim())
                  .filter(Boolean)
                  .map(day => (
                    <Tag key={day} color="orange">
                      {day}
                    </Tag>
                  ))}
              </div>
            </div>

            <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
              <button type="submit" className="btn btn-primary">
                <Save size={16} /> Save Organization Baseline
              </button>
            </div>
          </form>
        </section>
      )}

      {/* ────────────────────────────────────────────────────────────── */}
      {/* 2. ATTENDANCE POLICIES TAB                                     */}
      {/* ────────────────────────────────────────────────────────────── */}
      {activeTab === 'attendance' && (
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h3>Dynamic Attendance &amp; Shift Policies</h3>
              <p>Configure start time, closing time, grace periods, overtime rules, and break deduction policies.</p>
            </div>
            <button
              className="btn btn-primary"
              onClick={() => {
                setEditingAtt({
                  name: '',
                  code: `POL-${Date.now() % 10000}`,
                  startTime: '09:00',
                  endTime: '18:00',
                  requiredHours: 8.0,
                  gracePeriodMinutes: 15,
                  lateThresholdMinutes: 45,
                  earlyDepartureThresholdMinutes: 30,
                  breakDurationMinutes: 60,
                  deductBreak: true,
                  halfDayHours: 4.5,
                  minimumWorkingHours: 4.0,
                  overtimeEligible: true,
                  overtimeMinMinutes: 30,
                  missingCheckoutPolicy: 'Mark Incomplete'
                })
                setAttModalOpen(true)
              }}
            >
              <Plus size={16} /> Create Policy
            </button>
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>CODE</th>
                  <th>POLICY NAME</th>
                  <th>SHIFT HOURS</th>
                  <th>REQ. HOURS</th>
                  <th>GRACE PERIOD</th>
                  <th>BREAK DEDUCTION</th>
                  <th>OVERTIME</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {attendancePolicies.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: '3rem' }}>
                      <Clock size={36} style={{ margin: '0 auto 10px', color: 'var(--text-muted)' }} />
                      <b>No attendance policies defined</b>
                      <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>Click &ldquo;Create Policy&rdquo; to add shift rules.</p>
                    </td>
                  </tr>
                ) : (
                  attendancePolicies.map(p => (
                    <tr key={p.id}>
                      <td><code>{p.code}</code></td>
                      <td><b>{p.name}</b></td>
                      <td><span className="badge badge-neutral">{p.startTime} – {p.endTime}</span></td>
                      <td><strong>{p.requiredHours} hrs</strong></td>
                      <td>{p.gracePeriodMinutes} mins</td>
                      <td>{p.deductBreak ? `${p.breakDurationMinutes} mins deducted` : 'None'}</td>
                      <td>
                        {p.overtimeEligible ? (
                          <span className="badge badge-success">Eligible (&gt;{p.overtimeMinMinutes}m)</span>
                        ) : (
                          <span className="badge badge-neutral">No OT</span>
                        )}
                      </td>
                      <td>
                        <div className="row-actions">
                          <button
                            title="Edit Policy"
                            onClick={() => {
                              setEditingAtt(p)
                              setAttModalOpen(true)
                            }}
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            title="Deactivate Policy"
                            onClick={() => p.id && handleDeleteAttendancePolicy(p.id)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ────────────────────────────────────────────────────────────── */}
      {/* 3. HOLIDAY CALENDAR TAB                                        */}
      {/* ────────────────────────────────────────────────────────────── */}
      {activeTab === 'holidays' && (
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h3>Enterprise Holiday Calendar</h3>
              <p>National, religious, and company holidays automatically factored into attendance and payroll.</p>
            </div>
            <button
              className="btn btn-primary"
              onClick={() => {
                setEditingHoliday({
                  name: '',
                  holidayDate: new Date().toISOString().split('T')[0],
                  holidayType: 'National',
                  recurring: true,
                  description: ''
                })
                setHolidayModalOpen(true)
              }}
            >
              <Plus size={16} /> Add Holiday
            </button>
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>DATE</th>
                  <th>HOLIDAY NAME</th>
                  <th>TYPE</th>
                  <th>SCOPE</th>
                  <th>RECURRING</th>
                  <th>DESCRIPTION</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {holidays.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '3rem' }}>
                      <Calendar size={36} style={{ margin: '0 auto 10px', color: 'var(--text-muted)' }} />
                      <b>No holidays scheduled</b>
                      <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>Add company or national holidays for the calendar year.</p>
                    </td>
                  </tr>
                ) : (
                  holidays.map(h => (
                    <tr key={h.id}>
                      <td><strong>{h.holidayDate}</strong></td>
                      <td><b>{h.name}</b></td>
                      <td>
                        <span className={`badge ${h.holidayType === 'National' ? 'badge-primary' : 'badge-neutral'}`}>
                          {h.holidayType}
                        </span>
                      </td>
                      <td>{h.departmentName || 'Company-Wide'}</td>
                      <td>{h.recurring ? 'Yes (Annual)' : 'One-time'}</td>
                      <td><small>{h.description || '—'}</small></td>
                      <td>
                        <div className="row-actions">
                          <button
                            title="Edit"
                            onClick={() => {
                              setEditingHoliday(h)
                              setHolidayModalOpen(true)
                            }}
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            title="Delete"
                            onClick={() => h.id && handleDeleteHoliday(h.id)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ────────────────────────────────────────────────────────────── */}
      {/* 4. LEAVE POLICIES TAB                                          */}
      {/* ────────────────────────────────────────────────────────────── */}
      {activeTab === 'leaves' && (
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h3>Leave Entitlement Policies</h3>
              <p>Configure annual allowances, carry-forward limits, probation restrictions, and approval requirements.</p>
            </div>
            <button
              className="btn btn-primary"
              onClick={() => {
                setEditingLeave({
                  name: '',
                  leaveType: 'Annual',
                  annualEntitlement: 14,
                  maxConsecutiveDays: 5,
                  carryForwardAllowed: true,
                  carryForwardMax: 7,
                  probationAllowed: false,
                  noticeDaysRequired: 3,
                  halfDayAllowed: true,
                  requiresApproval: true,
                  description: ''
                })
                setLeaveModalOpen(true)
              }}
            >
              <Plus size={16} /> Create Leave Policy
            </button>
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>POLICY NAME</th>
                  <th>LEAVE TYPE</th>
                  <th>ANNUAL DAYS</th>
                  <th>MAX CONSECUTIVE</th>
                  <th>CARRY FORWARD</th>
                  <th>PROBATION ALLOWED</th>
                  <th>APPROVAL REQ.</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {leavePolicies.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: '3rem' }}>
                      <CheckSquare size={36} style={{ margin: '0 auto 10px', color: 'var(--text-muted)' }} />
                      <b>No leave policies defined</b>
                      <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>Click &ldquo;Create Leave Policy&rdquo; to add entitlements.</p>
                    </td>
                  </tr>
                ) : (
                  leavePolicies.map(lp => (
                    <tr key={lp.id}>
                      <td><b>{lp.name}</b></td>
                      <td><span className="badge badge-neutral">{lp.leaveType}</span></td>
                      <td><strong>{lp.annualEntitlement} Days</strong></td>
                      <td>{lp.maxConsecutiveDays || 'Unlimited'} Days</td>
                      <td>{lp.carryForwardAllowed ? `Up to ${lp.carryForwardMax} Days` : 'No'}</td>
                      <td>{lp.probationAllowed ? 'Yes' : 'No'}</td>
                      <td>{lp.requiresApproval ? 'Yes' : 'Auto'}</td>
                      <td>
                        <div className="row-actions">
                          <button
                            title="Edit"
                            onClick={() => {
                              setEditingLeave(lp)
                              setLeaveModalOpen(true)
                            }}
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            title="Delete"
                            onClick={() => lp.id && handleDeleteLeavePolicy(lp.id)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ────────────────────────────────────────────────────────────── */}
      {/* 5. SALARY & PAYROLL RULES TAB                                  */}
      {/* ────────────────────────────────────────────────────────────── */}
      {activeTab === 'salary' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Salary Grades */}
          <section className="panel">
            <div className="panel-heading">
              <div>
                <h3>Salary Grades</h3>
                <p>Grade bands defining minimum and maximum basic pay tiers.</p>
              </div>
              <button
                className="btn btn-primary"
                onClick={() => {
                  setEditingGrade({
                    name: '',
                    code: `GRD-${salaryGrades.length + 1}`,
                    basicMin: 25000,
                    basicMax: 50000,
                    description: ''
                  })
                  setGradeModalOpen(true)
                }}
              >
                <Plus size={16} /> Add Salary Grade
              </button>
            </div>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>CODE</th>
                    <th>GRADE NAME</th>
                    <th>MIN BASIC</th>
                    <th>MAX BASIC</th>
                    <th>DESCRIPTION</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {salaryGrades.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: '2.5rem' }}>
                        No salary grades defined. Add grade bands to standardize employee compensations.
                      </td>
                    </tr>
                  ) : (
                    salaryGrades.map(g => (
                      <tr key={g.id}>
                        <td><code>{g.code}</code></td>
                        <td><b>{g.name}</b></td>
                        <td>${Number(g.basicMin || 0).toLocaleString()}</td>
                        <td>${Number(g.basicMax || 0).toLocaleString()}</td>
                        <td><small>{g.description || '—'}</small></td>
                        <td>
                          <div className="row-actions">
                            <button title="Edit" onClick={() => { setEditingGrade(g); setGradeModalOpen(true) }}>
                              <Pencil size={15} />
                            </button>
                            <button title="Delete" onClick={() => g.id && handleDeleteGrade(g.id)}>
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Salary Structures */}
          <section className="panel">
            <div className="panel-heading">
              <div>
                <h3>Salary Structures &amp; Formulae</h3>
                <p>Standardized breakdown percentages: House Rent, Medical, Conveyance, Tax &amp; Provident Fund.</p>
              </div>
              <button
                className="btn btn-primary"
                onClick={() => {
                  setEditingStructure({
                    name: '',
                    code: `STR-${salaryStructures.length + 1}`,
                    basicSalary: 30000,
                    houseRentPercent: 50,
                    medicalAllowance: 3000,
                    transportAllowance: 2000,
                    otherAllowances: 1000,
                    taxDeductionPercent: 0,
                    providentFundPercent: 5,
                    overtimeHourlyRate: 250,
                    effectiveDate: new Date().toISOString().split('T')[0]
                  })
                  setStructureModalOpen(true)
                }}
              >
                <Plus size={16} /> Add Salary Structure
              </button>
            </div>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>CODE</th>
                    <th>STRUCTURE NAME</th>
                    <th>BASIC SALARY</th>
                    <th>HOUSE RENT</th>
                    <th>ALLOWANCES (MED/TRANS)</th>
                    <th>DEDUCTIONS (TAX/PF)</th>
                    <th>OT RATE</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {salaryStructures.length === 0 ? (
                    <tr>
                      <td colSpan={8} style={{ textAlign: 'center', padding: '2.5rem' }}>
                        No salary structures defined. Create structured compensation plans for employee assignments.
                      </td>
                    </tr>
                  ) : (
                    salaryStructures.map(s => (
                      <tr key={s.id}>
                        <td><code>{s.code}</code></td>
                        <td><b>{s.name}</b></td>
                        <td><strong>${Number(s.basicSalary || 0).toLocaleString()}</strong></td>
                        <td>{s.houseRentPercent}% of basic</td>
                        <td>${Number(s.medicalAllowance || 0).toLocaleString()} / ${Number(s.transportAllowance || 0).toLocaleString()}</td>
                        <td>{s.taxDeductionPercent}% Tax, {s.providentFundPercent}% PF</td>
                        <td>${Number(s.overtimeHourlyRate || 0).toFixed(2)}/hr</td>
                        <td>
                          <div className="row-actions">
                            <button title="Edit" onClick={() => { setEditingStructure(s); setStructureModalOpen(true) }}>
                              <Pencil size={15} />
                            </button>
                            <button title="Delete" onClick={() => s.id && handleDeleteStructure(s.id)}>
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────── */}
      {/* MODAL: ATTENDANCE POLICY                                       */}
      {/* ────────────────────────────────────────────────────────────── */}
      {attModalOpen && editingAtt && (
        <div className="modal-backdrop">
          <div className="erp-modal modal-md">
            <div className="modal-head">
              <div>
                <h2>{editingAtt.id ? 'Edit Attendance Policy' : 'Create Attendance Policy'}</h2>
                <p>Configure working hours, thresholds and deduction policies.</p>
              </div>
              <button className="icon-btn" onClick={() => setAttModalOpen(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleSaveAttendancePolicy}>
              <div className="modal-body form-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <label className="form-field">
                  <span>Policy Name *</span>
                  <input
                    required
                    value={editingAtt.name || ''}
                    onChange={e => setEditingAtt({ ...editingAtt, name: e.target.value })}
                  />
                </label>
                <label className="form-field">
                  <span>Policy Code *</span>
                  <input
                    required
                    value={editingAtt.code || ''}
                    onChange={e => setEditingAtt({ ...editingAtt, code: e.target.value })}
                  />
                </label>
                <label className="form-field">
                  <span>Shift Start Time *</span>
                  <input
                    type="time"
                    required
                    value={editingAtt.startTime || '09:00'}
                    onChange={e => setEditingAtt({ ...editingAtt, startTime: e.target.value })}
                  />
                </label>
                <label className="form-field">
                  <span>Shift Closing Time *</span>
                  <input
                    type="time"
                    required
                    value={editingAtt.endTime || '18:00'}
                    onChange={e => setEditingAtt({ ...editingAtt, endTime: e.target.value })}
                  />
                </label>
                <label className="form-field">
                  <span>Required Daily Hours</span>
                  <input
                    type="number"
                    step="0.5"
                    value={editingAtt.requiredHours || 8.0}
                    onChange={e => setEditingAtt({ ...editingAtt, requiredHours: parseFloat(e.target.value) || 8.0 })}
                  />
                </label>
                <label className="form-field">
                  <span>Late Grace Period (Mins)</span>
                  <input
                    type="number"
                    value={editingAtt.gracePeriodMinutes || 15}
                    onChange={e => setEditingAtt({ ...editingAtt, gracePeriodMinutes: parseInt(e.target.value) || 0 })}
                  />
                </label>
                <label className="form-field">
                  <span>Break Duration (Mins)</span>
                  <input
                    type="number"
                    value={editingAtt.breakDurationMinutes || 60}
                    onChange={e => setEditingAtt({ ...editingAtt, breakDurationMinutes: parseInt(e.target.value) || 0 })}
                  />
                </label>
                <label className="form-field">
                  <span>Half-Day Minimum Hours</span>
                  <input
                    type="number"
                    step="0.5"
                    value={editingAtt.halfDayHours || 4.5}
                    onChange={e => setEditingAtt({ ...editingAtt, halfDayHours: parseFloat(e.target.value) || 4.5 })}
                  />
                </label>
                <label className="form-field">
                  <span>Deduct Break from Work Hours</span>
                  <select
                    value={editingAtt.deductBreak ? 'true' : 'false'}
                    onChange={e => setEditingAtt({ ...editingAtt, deductBreak: e.target.value === 'true' })}
                  >
                    <option value="true">Yes, Deduct Break Duration</option>
                    <option value="false">No, Inclusive of Break</option>
                  </select>
                </label>
                <label className="form-field">
                  <span>Overtime Eligible</span>
                  <select
                    value={editingAtt.overtimeEligible ? 'true' : 'false'}
                    onChange={e => setEditingAtt({ ...editingAtt, overtimeEligible: e.target.value === 'true' })}
                  >
                    <option value="true">Yes, Calculate Overtime</option>
                    <option value="false">No Overtime</option>
                  </select>
                </label>
              </div>
              <div className="modal-foot">
                <button type="button" className="btn btn-light" onClick={() => setAttModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary"><Save size={15} /> Save Policy</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────── */}
      {/* MODAL: HOLIDAY                                                 */}
      {/* ────────────────────────────────────────────────────────────── */}
      {holidayModalOpen && editingHoliday && (
        <div className="modal-backdrop">
          <div className="erp-modal modal-md">
            <div className="modal-head">
              <div>
                <h2>{editingHoliday.id ? 'Edit Holiday' : 'Add Holiday'}</h2>
                <p>Register official non-working calendar days.</p>
              </div>
              <button className="icon-btn" onClick={() => setHolidayModalOpen(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleSaveHoliday}>
              <div className="modal-body form-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <label className="form-field" style={{ gridColumn: '1 / -1' }}>
                  <span>Holiday Name *</span>
                  <input
                    required
                    value={editingHoliday.name || ''}
                    onChange={e => setEditingHoliday({ ...editingHoliday, name: e.target.value })}
                  />
                </label>
                <label className="form-field">
                  <span>Holiday Date *</span>
                  <input
                    type="date"
                    required
                    value={editingHoliday.holidayDate || ''}
                    onChange={e => setEditingHoliday({ ...editingHoliday, holidayDate: e.target.value })}
                  />
                </label>
                <label className="form-field">
                  <span>Holiday Type</span>
                  <select
                    value={editingHoliday.holidayType || 'National'}
                    onChange={e => setEditingHoliday({ ...editingHoliday, holidayType: e.target.value })}
                  >
                    <option value="National">National Holiday</option>
                    <option value="Religious">Religious Festival</option>
                    <option value="Company">Company Holiday</option>
                    <option value="Executive">Executive Day Off</option>
                  </select>
                </label>
                <label className="form-field">
                  <span>Recurring Every Year?</span>
                  <select
                    value={editingHoliday.recurring ? 'true' : 'false'}
                    onChange={e => setEditingHoliday({ ...editingHoliday, recurring: e.target.value === 'true' })}
                  >
                    <option value="true">Yes, Annual Recurring</option>
                    <option value="false">No, Specific to this year</option>
                  </select>
                </label>
                <label className="form-field" style={{ gridColumn: '1 / -1' }}>
                  <span>Description / Notes</span>
                  <textarea
                    rows={2}
                    value={editingHoliday.description || ''}
                    onChange={e => setEditingHoliday({ ...editingHoliday, description: e.target.value })}
                  />
                </label>
              </div>
              <div className="modal-foot">
                <button type="button" className="btn btn-light" onClick={() => setHolidayModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary"><Save size={15} /> Save Holiday</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────── */}
      {/* MODAL: LEAVE POLICY                                            */}
      {/* ────────────────────────────────────────────────────────────── */}
      {leaveModalOpen && editingLeave && (
        <div className="modal-backdrop">
          <div className="erp-modal modal-md">
            <div className="modal-head">
              <div>
                <h2>{editingLeave.id ? 'Edit Leave Policy' : 'Create Leave Policy'}</h2>
                <p>Define annual quotas and approval guidelines for leave categories.</p>
              </div>
              <button className="icon-btn" onClick={() => setLeaveModalOpen(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleSaveLeavePolicy}>
              <div className="modal-body form-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <label className="form-field">
                  <span>Policy Name *</span>
                  <input
                    required
                    value={editingLeave.name || ''}
                    onChange={e => setEditingLeave({ ...editingLeave, name: e.target.value })}
                  />
                </label>
                <label className="form-field">
                  <span>Leave Category *</span>
                  <select
                    value={editingLeave.leaveType || 'Annual'}
                    onChange={e => setEditingLeave({ ...editingLeave, leaveType: e.target.value })}
                  >
                    <option value="Annual">Annual / Earned Leave</option>
                    <option value="Casual">Casual / Personal Leave</option>
                    <option value="Sick">Medical / Sick Leave</option>
                    <option value="Maternity">Maternity Leave</option>
                    <option value="Paternity">Paternity Leave</option>
                    <option value="Unpaid">Unpaid Leave</option>
                    <option value="Special">Special Leave</option>
                  </select>
                </label>
                <label className="form-field">
                  <span>Annual Quota (Days) *</span>
                  <input
                    type="number"
                    required
                    value={editingLeave.annualEntitlement || 14}
                    onChange={e => setEditingLeave({ ...editingLeave, annualEntitlement: parseInt(e.target.value) || 0 })}
                  />
                </label>
                <label className="form-field">
                  <span>Max Consecutive Days</span>
                  <input
                    type="number"
                    value={editingLeave.maxConsecutiveDays || 5}
                    onChange={e => setEditingLeave({ ...editingLeave, maxConsecutiveDays: parseInt(e.target.value) || 0 })}
                  />
                </label>
                <label className="form-field">
                  <span>Carry Forward Allowed</span>
                  <select
                    value={editingLeave.carryForwardAllowed ? 'true' : 'false'}
                    onChange={e => setEditingLeave({ ...editingLeave, carryForwardAllowed: e.target.value === 'true' })}
                  >
                    <option value="true">Yes</option>
                    <option value="false">No (Lapse at year end)</option>
                  </select>
                </label>
                <label className="form-field">
                  <span>Max Carry Forward Days</span>
                  <input
                    type="number"
                    value={editingLeave.carryForwardMax || 0}
                    onChange={e => setEditingLeave({ ...editingLeave, carryForwardMax: parseInt(e.target.value) || 0 })}
                  />
                </label>
                <label className="form-field">
                  <span>Allowed During Probation?</span>
                  <select
                    value={editingLeave.probationAllowed ? 'true' : 'false'}
                    onChange={e => setEditingLeave({ ...editingLeave, probationAllowed: e.target.value === 'true' })}
                  >
                    <option value="true">Yes</option>
                    <option value="false">No</option>
                  </select>
                </label>
                <label className="form-field">
                  <span>Half-Day Allowed?</span>
                  <select
                    value={editingLeave.halfDayAllowed ? 'true' : 'false'}
                    onChange={e => setEditingLeave({ ...editingLeave, halfDayAllowed: e.target.value === 'true' })}
                  >
                    <option value="true">Yes</option>
                    <option value="false">No</option>
                  </select>
                </label>
              </div>
              <div className="modal-foot">
                <button type="button" className="btn btn-light" onClick={() => setLeaveModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary"><Save size={15} /> Save Policy</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────── */}
      {/* MODAL: SALARY GRADE                                            */}
      {/* ────────────────────────────────────────────────────────────── */}
      {gradeModalOpen && editingGrade && (
        <div className="modal-backdrop">
          <div className="erp-modal modal-md">
            <div className="modal-head">
              <div>
                <h2>{editingGrade.id ? 'Edit Salary Grade' : 'Add Salary Grade'}</h2>
                <p>Define pay scale bands.</p>
              </div>
              <button className="icon-btn" onClick={() => setGradeModalOpen(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleSaveGrade}>
              <div className="modal-body form-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <label className="form-field">
                  <span>Grade Name *</span>
                  <input
                    required
                    value={editingGrade.name || ''}
                    onChange={e => setEditingGrade({ ...editingGrade, name: e.target.value })}
                  />
                </label>
                <label className="form-field">
                  <span>Grade Code *</span>
                  <input
                    required
                    value={editingGrade.code || ''}
                    onChange={e => setEditingGrade({ ...editingGrade, code: e.target.value })}
                  />
                </label>
                <label className="form-field">
                  <span>Minimum Basic Pay ({activeCurrency.symbol})</span>
                  <input
                    type="number"
                    value={Number(editingGrade.basicMin) || 0}
                    onChange={e => setEditingGrade({ ...editingGrade, basicMin: parseFloat(e.target.value) || 0 })}
                  />
                </label>
                <label className="form-field">
                  <span>Maximum Basic Pay ({activeCurrency.symbol})</span>
                  <input
                    type="number"
                    value={Number(editingGrade.basicMax) || 0}
                    onChange={e => setEditingGrade({ ...editingGrade, basicMax: parseFloat(e.target.value) || 0 })}
                  />
                </label>
                <label className="form-field" style={{ gridColumn: '1 / -1' }}>
                  <span>Description</span>
                  <input
                    value={editingGrade.description || ''}
                    onChange={e => setEditingGrade({ ...editingGrade, description: e.target.value })}
                  />
                </label>
              </div>
              <div className="modal-foot">
                <button type="button" className="btn btn-light" onClick={() => setGradeModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary"><Save size={15} /> Save Grade</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────── */}
      {/* MODAL: SALARY STRUCTURE                                        */}
      {/* ────────────────────────────────────────────────────────────── */}
      {structureModalOpen && editingStructure && (
        <div className="modal-backdrop">
          <div className="erp-modal modal-md">
            <div className="modal-head">
              <div>
                <h2>{editingStructure.id ? 'Edit Salary Structure' : 'Add Salary Structure'}</h2>
                <p>Define salary formula and allowances.</p>
              </div>
              <button className="icon-btn" onClick={() => setStructureModalOpen(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleSaveStructure}>
              <div className="modal-body form-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <label className="form-field">
                  <span>Structure Name *</span>
                  <input
                    required
                    value={editingStructure.name || ''}
                    onChange={e => setEditingStructure({ ...editingStructure, name: e.target.value })}
                  />
                </label>
                <label className="form-field">
                  <span>Structure Code *</span>
                  <input
                    required
                    value={editingStructure.code || ''}
                    onChange={e => setEditingStructure({ ...editingStructure, code: e.target.value })}
                  />
                </label>
                <label className="form-field">
                  <span>Base Salary ({activeCurrency.symbol})</span>
                  <input
                    type="number"
                    value={Number(editingStructure.basicSalary) || 0}
                    onChange={e => setEditingStructure({ ...editingStructure, basicSalary: parseFloat(e.target.value) || 0 })}
                  />
                </label>
                <label className="form-field">
                  <span>House Rent (% of Basic)</span>
                  <input
                    type="number"
                    value={editingStructure.houseRentPercent || 50}
                    onChange={e => setEditingStructure({ ...editingStructure, houseRentPercent: parseFloat(e.target.value) || 0 })}
                  />
                </label>
                <label className="form-field">
                  <span>Medical Allowance ({activeCurrency.symbol})</span>
                  <input
                    type="number"
                    value={Number(editingStructure.medicalAllowance) || 0}
                    onChange={e => setEditingStructure({ ...editingStructure, medicalAllowance: parseFloat(e.target.value) || 0 })}
                  />
                </label>
                <label className="form-field">
                  <span>Transport Allowance ({activeCurrency.symbol})</span>
                  <input
                    type="number"
                    value={Number(editingStructure.transportAllowance) || 0}
                    onChange={e => setEditingStructure({ ...editingStructure, transportAllowance: parseFloat(e.target.value) || 0 })}
                  />
                </label>
                <label className="form-field">
                  <span>Tax Deduction (%)</span>
                  <input
                    type="number"
                    value={editingStructure.taxDeductionPercent || 0}
                    onChange={e => setEditingStructure({ ...editingStructure, taxDeductionPercent: parseFloat(e.target.value) || 0 })}
                  />
                </label>
                <label className="form-field">
                  <span>Provident Fund (%)</span>
                  <input
                    type="number"
                    value={editingStructure.providentFundPercent || 0}
                    onChange={e => setEditingStructure({ ...editingStructure, providentFundPercent: parseFloat(e.target.value) || 0 })}
                  />
                </label>
                <label className="form-field">
                  <span>Overtime Hourly Rate ({activeCurrency.symbol})</span>
                  <input
                    type="number"
                    value={Number(editingStructure.overtimeHourlyRate) || 0}
                    onChange={e => setEditingStructure({ ...editingStructure, overtimeHourlyRate: parseFloat(e.target.value) || 0 })}
                  />
                </label>
                <label className="form-field">
                  <span>Effective Date</span>
                  <input
                    type="date"
                    value={editingStructure.effectiveDate || ''}
                    onChange={e => setEditingStructure({ ...editingStructure, effectiveDate: e.target.value })}
                  />
                </label>
              </div>
              <div className="modal-foot">
                <button type="button" className="btn btn-light" onClick={() => setStructureModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary"><Save size={15} /> Save Structure</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
