import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import {
  Button,
  Col,
  DatePicker,
  Form,
  Input,
  Popconfirm,
  Row,
  Segmented,
  Select,
  Space,
  Table,
  Tag,
  TimePicker,
} from 'antd'
import dayjs from 'dayjs'
import {
  Check,
  Download,
  History,
  LogIn,
  LogOut,
  MapPin,
  Plus,
  RefreshCw,
  X,
} from 'lucide-react'
import {
  AppCard,
  AppDrawer,
  AppModal,
  AppPageHeader,
  AppStatusBadge,
  AppTable,
  confirmAction,
  notifyError,
  notifySuccess,
  notifyWarning,
  useTheme,
} from '../../../../design-system'
import {
  hrmApi,
  taskApi,
  type AttendancePunchLog,
  type BackendAttendance,
  type BackendEmployee,
  type BackendTaskItem,
} from '../../../../services/api'
import { useAuth } from '../../../../platform/useAuth'
import { useRelationalDb } from '../../../../platform/useRelationalDb'
import { exportDailyAttendancePdf } from '../../../../shared/utils/pdfExport'

export default function Attendance() {
  const { currentUser, assignedRoles, can } = useAuth()
  const { tokens } = useTheme()
  const { departments } = useRelationalDb()
  const isAdminUser =
    currentUser?.userTypeId === 0 ||
    currentUser?.userTypeId === 1 ||
    currentUser?.userTypeName === 'ADMIN' ||
    assignedRoles.some((r) => r.userRoleMaster?.name === 'ROLE_ADMIN' || r.userRoleMaster?.code === 'SUPER_ADMIN')
  const isApprover = isAdminUser || can.approve('/hrm/attendance') || can.edit('/hrm/attendance')

  const format12HourTime = (raw?: string | null) => {
    if (!raw || raw === '—') return '—'
    const trimmed = raw.trim()
    if (/(AM|PM)$/i.test(trimmed)) return trimmed.toUpperCase()
    const parsed = dayjs(trimmed, ['HH:mm:ss', 'HH:mm'], true)
    return parsed.isValid() ? parsed.format('hh:mm A') : trimmed
  }

  const [activeTab, setActiveTab] = useState<'punches' | 'daily' | 'manual'>('punches')
  const [datePreset, setDatePreset] = useState<'today' | 'yesterday' | 'last7' | 'month' | 'custom'>('today')
  const [dateRange, setDateRange] = useState<[string, string]>(() => {
    const t = dayjs().format('YYYY-MM-DD')
    return [t, t]
  })
  const selectedDate = dateRange[1]
  const [records, setRecords] = useState<BackendAttendance[]>([])
  const [punchHistory, setPunchHistory] = useState<AttendancePunchLog[]>([])
  const [employees, setEmployees] = useState<BackendEmployee[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [currentTime, setCurrentTime] = useState(() => new Date())

  const [deptFilter, setDeptFilter] = useState<string>('ALL')
  const [approvalFilter, setApprovalFilter] = useState<string>('ALL')
  const [manualDrawerOpen, setManualDrawerOpen] = useState(false)
  const [manualForm] = Form.useForm()
  const [activeTaskBlock, setActiveTaskBlock] = useState<BackendTaskItem | null>(null)

  const [punchModalOpen, setPunchModalOpen] = useState(false)
  const [selectedPunchRecord, setSelectedPunchRecord] = useState<BackendAttendance | null>(null)
  const [modalPunchLogs, setModalPunchLogs] = useState<AttendancePunchLog[]>([])
  const [loadingPunches, setLoadingPunches] = useState(false)

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const applyPreset = (preset: 'today' | 'yesterday' | 'last7' | 'month' | 'custom') => {
    setDatePreset(preset)
    const now = dayjs()
    if (preset === 'today') {
      const d = now.format('YYYY-MM-DD')
      setDateRange([d, d])
    } else if (preset === 'yesterday') {
      const d = now.subtract(1, 'day').format('YYYY-MM-DD')
      setDateRange([d, d])
    } else if (preset === 'last7') {
      setDateRange([now.subtract(6, 'day').format('YYYY-MM-DD'), now.format('YYYY-MM-DD')])
    } else if (preset === 'month') {
      setDateRange([now.startOf('month').format('YYYY-MM-DD'), now.format('YYYY-MM-DD')])
    }
  }

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [fromDate, toDate] = dateRange
      const [attData, punchData, empData] = await Promise.all([
        hrmApi.getAttendance({ fromDate, toDate }).catch(() => []),
        hrmApi.getPunchHistory(fromDate, toDate).catch(() => []),
        hrmApi.getEmployees().catch(() => []),
      ])
      setRecords(attData || [])
      setPunchHistory(punchData || [])
      setEmployees(empData || [])
    } finally {
      setLoading(false)
    }
  }, [dateRange])

  useEffect(() => {
    loadData()
  }, [loadData])

  const employeeNameMap = useMemo(() => {
    const map = new Map<number, BackendEmployee>()
    employees.forEach((e) => {
      if (e.id) map.set(e.id, e)
    })
    return map
  }, [employees])

  const currentEmployee = useMemo(() => {
    const uname = currentUser?.username?.toLowerCase() || ''
    const dname = currentUser?.displayName?.toLowerCase() || ''
    return (
      employees.find(
        (e) =>
          (e.empCode && e.empCode.toLowerCase() === uname) ||
          (e.name && e.name.toLowerCase() === dname) ||
          (e.name && e.name.toLowerCase() === uname)
      ) || null
    )
  }, [employees, currentUser])

  const myTodayRecord = useMemo(() => {
    const todayStr = dayjs().format('YYYY-MM-DD')
    const uname = currentUser?.username?.toLowerCase() || ''
    const dname = currentUser?.displayName?.toLowerCase() || ''
    return (
      records.find(
        (r) =>
          r.attDate === todayStr &&
          ((currentEmployee?.id && r.employeeId === currentEmployee.id) ||
            (r.empCode && r.empCode.toLowerCase() === uname) ||
            (r.employeeName && r.employeeName.toLowerCase() === dname))
      ) || null
    )
  }, [records, currentEmployee, currentUser])

  const getOptionalGeoLocation = (): Promise<{ latitude?: number; longitude?: number }> =>
    new Promise((resolve) => {
      if (!navigator.geolocation) {
        resolve({})
        return
      }
      navigator.geolocation.getCurrentPosition(
        (pos) =>
          resolve({
            latitude: Number(pos.coords.latitude.toFixed(7)),
            longitude: Number(pos.coords.longitude.toFixed(7)),
          }),
        () => resolve({}),
        { enableHighAccuracy: true, timeout: 2500, maximumAge: 60000 }
      )
    })

  const handleCheckIn = async () => {
    if (myTodayRecord?.currentlyIn) {
      notifyWarning('You are already checked in.')
      return
    }
    const todayStr = dayjs().format('YYYY-MM-DD')
    const ok = await confirmAction(
      'Confirm Check In?',
      `Clock in for ${todayStr} at ${dayjs(currentTime).format('hh:mm:ss A')}?`,
      'Check In'
    )
    if (!ok) return
    setSaving(true)
    try {
      const geo = await getOptionalGeoLocation()
      await hrmApi.checkIn({
        employeeId: currentEmployee?.id,
        empCode: currentEmployee?.empCode || currentUser?.username,
        employeeName: currentEmployee?.name || currentUser?.displayName || currentUser?.username || 'Employee',
        attDate: todayStr,
        checkInTime: dayjs(currentTime).format('hh:mm A'),
        location: currentEmployee?.location || 'Office / HQ',
        entryMode: 'WebSite',
        biometricType: 'WEB',
        latitude: geo.latitude,
        longitude: geo.longitude,
      })
      notifySuccess('Checked in successfully')
      loadData()
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Check-in failed')
    } finally {
      setSaving(false)
    }
  }

  const handleCheckOut = async () => {
    const todayStr = dayjs().format('YYYY-MM-DD')
    const targetName = currentEmployee?.name || currentUser?.displayName || currentUser?.username
    const targetCode = currentEmployee?.empCode || currentUser?.username
    try {
      const runningTasks = await taskApi.getActiveRunning(targetName, targetCode).catch(() => [])
      if (runningTasks && runningTasks.length > 0) {
        setActiveTaskBlock(runningTasks[0])
        return
      }
    } catch {
      // allow checkout
    }

    const ok = await confirmAction(
      'Confirm Check Out?',
      `Clock out for ${todayStr} at ${dayjs(currentTime).format('hh:mm:ss A')}?`,
      'Check Out'
    )
    if (!ok) return
    setSaving(true)
    try {
      const geo = await getOptionalGeoLocation()
      await hrmApi.checkOut({
        attendanceId: myTodayRecord?.id,
        employeeId: currentEmployee?.id,
        empCode: targetCode,
        attDate: todayStr,
        checkOutTime: dayjs(currentTime).format('hh:mm A'),
        biometricType: 'WEB',
        latitude: geo.latitude,
        longitude: geo.longitude,
      })
      notifySuccess('Checked out successfully')
      loadData()
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Check-out failed')
    } finally {
      setSaving(false)
    }
  }

  const handlePauseTaskAndCheckOut = async () => {
    if (!activeTaskBlock?.id) return
    const todayStr = dayjs().format('YYYY-MM-DD')
    setSaving(true)
    try {
      await taskApi.endTask(activeTaskBlock.id, false)
      setActiveTaskBlock(null)
      await hrmApi.checkOut({
        attendanceId: myTodayRecord?.id,
        employeeId: currentEmployee?.id,
        empCode: currentEmployee?.empCode || currentUser?.username,
        attDate: todayStr,
        checkOutTime: dayjs(currentTime).format('hh:mm A'),
        biometricType: 'WEB',
      })
      notifySuccess('Active task paused and checked out')
      loadData()
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Failed to pause task & check out')
    } finally {
      setSaving(false)
    }
  }

  const openManualDrawer = () => {
    const availableEmps = isApprover ? employees : currentEmployee ? [currentEmployee] : employees
    const firstEmp = availableEmps[0]
    manualForm.resetFields()
    manualForm.setFieldsValue({
      employeeId: firstEmp?.id,
      attDate: dayjs(selectedDate),
      checkIn: dayjs('09:00', 'HH:mm'),
      checkOut: dayjs('18:00', 'HH:mm'),
      location: firstEmp?.location || 'Head Office',
      remarks: '',
    })
    setManualDrawerOpen(true)
  }

  const handleSaveManual = async () => {
    try {
      const vals = await manualForm.validateFields()
      const emp = employees.find((e) => e.id === vals.employeeId) || currentEmployee
      if (!emp) {
        notifyError('Select an employee')
        return
      }
      const ok = await confirmAction(
        'Submit Manual / Special Duty Attendance?',
        `Submit manual attendance for ${emp.name} on ${dayjs(vals.attDate).format('YYYY-MM-DD')}?`,
        'Submit'
      )
      if (!ok) return

      setSaving(true)
      await hrmApi.saveAttendance({
        employeeId: emp.id,
        employeeName: emp.name,
        empCode: emp.empCode,
        department: emp.department,
        attDate: dayjs(vals.attDate).format('YYYY-MM-DD'),
        checkIn: vals.checkIn ? dayjs(vals.checkIn).format('hh:mm A') : '09:00 AM',
        checkOut: vals.checkOut ? dayjs(vals.checkOut).format('hh:mm A') : '06:00 PM',
        location: vals.location || emp.location || 'Office',
        status: 'Present',
        entryMode: 'Manual',
        approvalStatus: 'Pending',
        remarks: vals.remarks,
      })
      notifySuccess('Submitted for approval')
      setManualDrawerOpen(false)
      setActiveTab('manual')
      loadData()
    } catch (err) {
      if (err instanceof Error) notifyError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleApproval = async (rec: BackendAttendance, decision: 'Approved' | 'Rejected') => {
    if (!rec.id) return
    const ok = await confirmAction(
      `${decision === 'Approved' ? 'Approve' : 'Reject'} Attendance?`,
      `${decision} ${rec.entryMode || 'Manual'} entry for ${rec.employeeName} (${rec.attDate})?`,
      decision,
      decision === 'Rejected'
    )
    if (!ok) return
    try {
      await hrmApi.updateAttendanceStatus(rec.id, decision, currentUser?.displayName || currentUser?.username)
      notifySuccess(`Attendance ${decision.toLowerCase()}`)
      loadData()
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Approval update failed')
    }
  }

  const openPunchHistory = async (rec: BackendAttendance) => {
    if (!rec.id) return
    setSelectedPunchRecord(rec)
    setPunchModalOpen(true)
    setLoadingPunches(true)
    try {
      const logs = await hrmApi.getPunchLogs(rec.id)
      setModalPunchLogs(logs || [])
    } catch {
      setModalPunchLogs([])
    } finally {
      setLoadingPunches(false)
    }
  }

  const renderLocationLink = (lat?: number, lng?: number) => {
    if (lat != null && lng != null) {
      return (
        <a
          href={`https://www.google.com/maps?q=${lat},${lng}`}
          target="_blank"
          rel="noopener noreferrer"
          title={`Open Map (${lat.toFixed(5)}, ${lng.toFixed(5)})`}
          style={{ display: 'inline-flex', alignItems: 'center', color: tokens.colors.primaryBlue }}
        >
          <MapPin size={15} />
        </a>
      )
    }
    return <span style={{ fontSize: 12, color: tokens.colors.textMuted }}>undefined</span>
  }

  const renderDeviceBadge = (punchType: string, biometricType?: string, deviceId?: string) => {
    const isIn = punchType === 'IN'
    const label = deviceId
      ? `${biometricType || 'DEVICE'} (${deviceId})`
      : `WEB (${isIn ? 'CHECK IN' : 'CHECK OUT'})`
    return (
      <Tag color={isIn ? 'cyan' : 'red'} style={{ fontWeight: 600, borderRadius: 999, margin: 0 }}>
        {label}
      </Tag>
    )
  }

  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      if (deptFilter !== 'ALL' && r.department !== deptFilter) return false
      if (approvalFilter !== 'ALL' && (r.approvalStatus || 'Approved') !== approvalFilter) return false
      return true
    })
  }, [records, deptFilter, approvalFilter])

  const filteredPunchHistory = useMemo(() => {
    if (deptFilter === 'ALL') return punchHistory
    return punchHistory.filter((p) => {
      const empById = employeeNameMap.get(p.employeeId)
      const empByCode = p.empCode
        ? employees.find((e) => e.empCode && e.empCode.toLowerCase() === p.empCode?.toLowerCase())
        : undefined
      const dept = empById?.department || empByCode?.department
      return dept === deptFilter
    })
  }, [punchHistory, deptFilter, employeeNameMap, employees])

  const manualAndSpecialRecords = useMemo(() => {
    return filteredRecords.filter(
      (r) =>
        (r.entryMode && (r.entryMode.toLowerCase().includes('manual') || r.entryMode.toLowerCase().includes('special'))) ||
        r.approvalStatus === 'Pending' ||
        r.approvalStatus === 'Rejected'
    )
  }, [filteredRecords])

  const punchColumns = useMemo<ColumnDef<AttendancePunchLog, unknown>[]>(
    () => [
      {
        accessorKey: 'empCode',
        header: 'EMPLOYEE CODE',
        cell: ({ row }) => <code>{row.original.empCode || employeeNameMap.get(row.original.employeeId)?.empCode || `EMP-${row.original.employeeId}`}</code>,
      },
      {
        id: 'employeeName',
        header: 'EMPLOYEE NAME',
        cell: ({ row }) => <strong>{employeeNameMap.get(row.original.employeeId)?.name || row.original.empCode || 'Employee'}</strong>,
      },
      { accessorKey: 'attDate', header: 'DATE' },
      {
        accessorKey: 'punchTime',
        header: 'PUNCH TIME',
        cell: ({ row }) => <span>{format12HourTime(row.original.punchTime)}</span>,
      },
      {
        accessorKey: 'punchType',
        header: 'IN / OUT',
        cell: ({ row }) => <span>{row.original.punchType === 'IN' ? 'In' : 'Out'}</span>,
      },
      {
        accessorKey: 'entryMode',
        header: 'PUNCH TYPE',
        cell: ({ row }) => <span>{row.original.biometricType && row.original.biometricType !== 'WEB' ? row.original.biometricType : 'WebSite'}</span>,
      },
      {
        id: 'device',
        header: 'DEVICE',
        cell: ({ row }) => renderDeviceBadge(row.original.punchType, row.original.biometricType, row.original.deviceId),
      },
      {
        id: 'location',
        header: 'LOCATION',
        cell: ({ row }) => renderLocationLink(row.original.latitude, row.original.longitude),
      },
    ],
    [employeeNameMap, tokens]
  )

  const dailyColumns = useMemo<ColumnDef<BackendAttendance, unknown>[]>(
    () => [
      { accessorKey: 'empCode', header: 'CODE', cell: ({ row }) => <code>{row.original.empCode || '—'}</code> },
      { accessorKey: 'employeeName', header: 'EMPLOYEE NAME', cell: ({ row }) => <strong>{row.original.employeeName}</strong> },
      { accessorKey: 'attDate', header: 'DATE' },
      { accessorKey: 'checkIn', header: 'CHECK-IN', cell: ({ row }) => format12HourTime(row.original.checkIn) },
      { accessorKey: 'checkOut', header: 'CHECK-OUT', cell: ({ row }) => format12HourTime(row.original.checkOut) },
      { accessorKey: 'workHours', header: 'WORK HOURS', cell: ({ row }) => row.original.workHours || '—' },
      {
        id: 'geoLocation',
        header: 'LOCATION',
        cell: ({ row }) => renderLocationLink(row.original.latitude, row.original.longitude),
      },
      {
        accessorKey: 'punchCount',
        header: 'PUNCHES',
        cell: ({ row }) => {
          const count = row.original.punchCount ?? (row.original.checkOut ? 2 : row.original.checkIn ? 1 : 0)
          return (
            <Button size="small" icon={<History size={12} />} onClick={() => openPunchHistory(row.original)}>
              {count} {count === 1 ? 'Punch' : 'Punches'}
            </Button>
          )
        },
      },
      { accessorKey: 'status', header: 'STATUS', cell: ({ row }) => <AppStatusBadge status={row.original.status} /> },
      {
        accessorKey: 'approvalStatus',
        header: 'APPROVAL',
        cell: ({ row }) => {
          const isManual =
            (row.original.entryMode || '').toLowerCase().includes('manual') ||
            (row.original.entryMode || '').toLowerCase().includes('special') ||
            row.original.approvalStatus === 'Pending' ||
            row.original.approvalStatus === 'Rejected'
          return isManual ? <AppStatusBadge status={row.original.approvalStatus || 'Pending'} /> : <Tag color="green">Auto</Tag>
        },
      },
    ],
    [tokens]
  )

  const manualColumns = useMemo<ColumnDef<BackendAttendance, unknown>[]>(
    () => [
      { accessorKey: 'employeeName', header: 'EMPLOYEE', cell: ({ row }) => <strong>{row.original.employeeName}</strong> },
      { accessorKey: 'attDate', header: 'DATE' },
      {
        id: 'window',
        header: 'IN / OUT',
        cell: ({ row }) => `${format12HourTime(row.original.checkIn)} → ${format12HourTime(row.original.checkOut)}`,
      },
      { accessorKey: 'manualReason', header: 'DUTY / REASON', cell: ({ row }) => row.original.manualReason || 'Manual Adjustment' },
      { accessorKey: 'status', header: 'STATUS', cell: ({ row }) => <AppStatusBadge status={row.original.status} /> },
      {
        accessorKey: 'approvalStatus',
        header: 'APPROVAL',
        cell: ({ row }) => <AppStatusBadge status={row.original.approvalStatus || 'Pending'} />,
      },
      {
        id: 'actions',
        header: 'ACTION',
        enableSorting: false,
        cell: ({ row }) => {
          const isSelf =
            (currentEmployee?.id && row.original.employeeId === currentEmployee.id) ||
            (row.original.empCode && row.original.empCode.toLowerCase() === (currentUser?.username || '').toLowerCase())
          return isApprover && !isSelf && row.original.approvalStatus !== 'Approved' ? (
            <Space size={6}>
              <Button size="small" type="primary" icon={<Check size={12} />} onClick={() => handleApproval(row.original, 'Approved')}>
                Approve
              </Button>
              {row.original.approvalStatus !== 'Rejected' && (
                <Popconfirm title="Reject this attendance record?" onConfirm={() => handleApproval(row.original, 'Rejected')}>
                  <Button size="small" danger icon={<X size={12} />}>
                    Reject
                  </Button>
                </Popconfirm>
              )}
            </Space>
          ) : (
            <span style={{ fontSize: 11, color: tokens.colors.textSecondary }}>
              {row.original.approvedBy ? `By ${row.original.approvedBy}` : isSelf ? 'Self-approval blocked' : '—'}
            </span>
          )
        },
      },
    ],
    [tokens, isApprover, currentEmployee, currentUser]
  )

  const liveClockLabel = dayjs(currentTime).format('DD/MM/YYYY hh:mm:ss A')

  return (
    <div className="page-stack">
      <AppPageHeader
        title="Attendance Information"
        subtitle="Machine / WebSite / Mobile"
        breadcrumbs={[{ title: 'HRM' }, { title: 'Attendance' }]}
        actions={
          <Space wrap size={8}>
            <Button
              type="primary"
              icon={<LogIn size={14} />}
              loading={saving}
              disabled={!!myTodayRecord?.currentlyIn}
              onClick={handleCheckIn}
              style={{ background: tokens.colors.success, borderColor: tokens.colors.success }}
            >
              Check In · {liveClockLabel}
            </Button>
            <Button
              danger
              type="primary"
              icon={<LogOut size={14} />}
              loading={saving}
              disabled={!myTodayRecord?.currentlyIn}
              onClick={handleCheckOut}
            >
              Check Out · {liveClockLabel}
            </Button>
            <Button icon={<Plus size={14} />} onClick={openManualDrawer}>
              Manual Entry
            </Button>
            {isApprover && (
              <Button icon={<Download size={14} />} onClick={() => exportDailyAttendancePdf(`${dateRange[0]}_to_${dateRange[1]}`, filteredRecords)}>
                Export PDF
              </Button>
            )}
            <Button icon={<RefreshCw size={14} />} loading={loading} onClick={loadData} />
          </Space>
        }
      />

      <AppCard styles={{ body: { padding: '12px 16px 16px' } }}>
        <Segmented
          value={activeTab}
          onChange={(v) => setActiveTab(v as 'punches' | 'daily' | 'manual')}
          style={{ marginBottom: 12 }}
          options={[
            { value: 'punches', label: `Punch History (${filteredPunchHistory.length})` },
            { value: 'daily', label: `Daily Summary (${filteredRecords.length})` },
            { value: 'manual', label: `Manual Approvals (${manualAndSpecialRecords.length})` },
          ]}
        />

        {activeTab === 'punches' && (
          <AppTable
            columns={punchColumns}
            data={filteredPunchHistory}
            loading={loading}
            searchPlaceholder="Search code, name, date, device..."
            filters={
              <Space size={8} wrap>
                <Select
                  value={datePreset}
                  onChange={applyPreset}
                  style={{ width: 135 }}
                  options={[
                    { value: 'today', label: 'Today' },
                    { value: 'yesterday', label: 'Yesterday' },
                    { value: 'last7', label: 'Last 7 Days' },
                    { value: 'month', label: 'This Month' },
                    { value: 'custom', label: 'Custom Range' },
                  ]}
                />
                <DatePicker.RangePicker
                  value={[dayjs(dateRange[0]), dayjs(dateRange[1])]}
                  onChange={(vals) => {
                    if (vals && vals[0] && vals[1]) {
                      setDatePreset('custom')
                      setDateRange([vals[0].format('YYYY-MM-DD'), vals[1].format('YYYY-MM-DD')])
                    }
                  }}
                  format="DD/MM/YYYY"
                  allowClear={false}
                />
                {isApprover && (
                  <Select
                    value={deptFilter}
                    onChange={setDeptFilter}
                    style={{ width: 165 }}
                    options={[
                      { value: 'ALL', label: 'All Departments' },
                      ...departments.map((d) => ({ value: d.name, label: d.name })),
                    ]}
                  />
                )}
              </Space>
            }
          />
        )}

        {activeTab === 'daily' && (
          <AppTable
            columns={dailyColumns}
            data={filteredRecords}
            loading={loading}
            searchPlaceholder="Search employee, code, date..."
            filters={
              <Space size={8} wrap>
                <Select
                  value={datePreset}
                  onChange={applyPreset}
                  style={{ width: 135 }}
                  options={[
                    { value: 'today', label: 'Today' },
                    { value: 'yesterday', label: 'Yesterday' },
                    { value: 'last7', label: 'Last 7 Days' },
                    { value: 'month', label: 'This Month' },
                    { value: 'custom', label: 'Custom Range' },
                  ]}
                />
                <DatePicker.RangePicker
                  value={[dayjs(dateRange[0]), dayjs(dateRange[1])]}
                  onChange={(vals) => {
                    if (vals && vals[0] && vals[1]) {
                      setDatePreset('custom')
                      setDateRange([vals[0].format('YYYY-MM-DD'), vals[1].format('YYYY-MM-DD')])
                    }
                  }}
                  format="DD/MM/YYYY"
                  allowClear={false}
                />
                {isApprover && (
                  <Select
                    value={deptFilter}
                    onChange={setDeptFilter}
                    style={{ width: 165 }}
                    options={[
                      { value: 'ALL', label: 'All Departments' },
                      ...departments.map((d) => ({ value: d.name, label: d.name })),
                    ]}
                  />
                )}
              </Space>
            }
          />
        )}

        {activeTab === 'manual' && (
          <AppTable
            columns={manualColumns}
            data={manualAndSpecialRecords}
            loading={loading}
            searchPlaceholder="Search employee, reason..."
            filters={
              <Space size={8} wrap>
                {isApprover && (
                  <Select
                    value={deptFilter}
                    onChange={setDeptFilter}
                    style={{ width: 165 }}
                    options={[
                      { value: 'ALL', label: 'All Departments' },
                      ...departments.map((d) => ({ value: d.name, label: d.name })),
                    ]}
                  />
                )}
                <Select
                  value={approvalFilter}
                  onChange={setApprovalFilter}
                  style={{ width: 165 }}
                  options={[
                    { value: 'ALL', label: 'All Approval States' },
                    { value: 'Approved', label: 'Approved Only' },
                    { value: 'Pending', label: 'Pending Approval' },
                    { value: 'Rejected', label: 'Rejected' },
                  ]}
                />
              </Space>
            }
          />
        )}
      </AppCard>

      {/* Manual & Special Duty Drawer */}
      <AppDrawer
        open={manualDrawerOpen}
        onClose={() => setManualDrawerOpen(false)}
        title="Manual Attendance & Special Duty"
        width={520}
        footer={
          <Space style={{ justifyContent: 'flex-end', width: '100%' }}>
            <Button onClick={() => setManualDrawerOpen(false)}>Cancel</Button>
            <Button type="primary" loading={saving} onClick={handleSaveManual}>
              Submit for Approval
            </Button>
          </Space>
        }
      >
        <Form form={manualForm} layout="vertical">
          <Form.Item name="employeeId" label="Employee" rules={[{ required: true }]}>
            <Select
              showSearch
              optionFilterProp="label"
              disabled={!isApprover && !!currentEmployee}
              options={(isApprover ? employees : currentEmployee ? [currentEmployee] : employees).map((e) => ({
                value: e.id,
                label: `${e.name} (${e.empCode || `EMP-${e.id}`})`,
              }))}
            />
          </Form.Item>
          <Form.Item name="attDate" label="Date" rules={[{ required: true }]}>
            <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
          </Form.Item>
          <Row gutter={12}>
            <Col xs={12}>
              <Form.Item name="checkIn" label="Check-In" rules={[{ required: true }]}>
                <TimePicker use12Hours format="hh:mm A" style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={12}>
              <Form.Item name="checkOut" label="Check-Out" rules={[{ required: true }]}>
                <TimePicker use12Hours format="hh:mm A" style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="location" label="Location">
            <Input placeholder="Office / Client Site / Port" />
          </Form.Item>
          <Form.Item name="remarks" label="Remarks">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </AppDrawer>

      {/* Active Task Gate Modal */}
      <AppModal
        open={!!activeTaskBlock}
        onCancel={() => setActiveTaskBlock(null)}
        title="Active Task Timer Running"
        footer={
          <Space>
            <Button onClick={() => setActiveTaskBlock(null)}>Keep Working</Button>
            <Button type="primary" danger loading={saving} onClick={handlePauseTaskAndCheckOut}>
              Pause Task &amp; Check Out
            </Button>
          </Space>
        }
      >
        <p style={{ margin: 0 }}>
          Active task timer running for <strong>{activeTaskBlock?.title || activeTaskBlock?.taskCode}</strong>. Pause before checking out?
        </p>
      </AppModal>

      {/* Decorated Punch History Modal Table */}
      <AppModal
        open={punchModalOpen}
        onCancel={() => setPunchModalOpen(false)}
        title={`Punch History · ${selectedPunchRecord?.employeeName || ''} (${selectedPunchRecord?.attDate || ''})`}
        width={680}
        footer={null}
      >
        <Table
          size="small"
          rowKey={(r) => String(r.id ?? `${r.punchType}-${r.punchTime}`)}
          loading={loadingPunches}
          dataSource={modalPunchLogs}
          pagination={false}
          columns={[
            { title: 'DATE', dataIndex: 'attDate', key: 'attDate' },
            { title: 'PUNCH TIME', dataIndex: 'punchTime', key: 'punchTime', render: (v: string) => format12HourTime(v) },
            { title: 'IN / OUT', dataIndex: 'punchType', key: 'punchType', render: (v: string) => (v === 'IN' ? 'In' : 'Out') },
            {
              title: 'DEVICE',
              key: 'device',
              render: (_: unknown, r: AttendancePunchLog) => renderDeviceBadge(r.punchType, r.biometricType, r.deviceId),
            },
            {
              title: 'LOCATION',
              key: 'location',
              render: (_: unknown, r: AttendancePunchLog) => renderLocationLink(r.latitude, r.longitude),
            },
          ]}
        />
      </AppModal>
    </div>
  )
}
