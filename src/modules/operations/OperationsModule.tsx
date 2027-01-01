import { useState, useMemo, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import type { ColumnDef } from '@tanstack/react-table'
import type { EChartsOption } from 'echarts'
import { App as AntdApp, Button, Form, Input, Select, Space } from 'antd'
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Gauge,
  Plus,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react'
import {
  AppCard,
  AppChart,
  AppDrawer,
  AppKpiCard,
  AppModal,
  AppPageHeader,
  AppPriorityBadge,
  AppStatusBadge,
  AppTable,
  formatDate,
  useTable,
  useTheme,
} from '../../design-system'
import { useAuth } from '../../platform/useAuth'
import { useRelationalDb } from '../../platform/useRelationalDb'
import { operationsApi, BackendOperationalActivity } from '../../services/api'

const MODULE_ROUTES: Record<string, string> = {
  Marketing: '/marketing',
  Design: '/design',
  Development: '/development',
  Production: '/production',
  Logistics: '/logistics',
  Finance: '/finance',
  HRM: '/hrm/employees',
}

export default function OperationsModule() {
  const { message } = AntdApp.useApp()
  const { tokens } = useTheme()
  const { can } = useAuth()
  const { departments } = useRelationalDb()
  const navigate = useNavigate()

  const [activities, setActivities] = useState<BackendOperationalActivity[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedDept, setSelectedDept] = useState('ALL')
  const [selectedStatus, setSelectedStatus] = useState('ALL')
  const [selectedModule, setSelectedModule] = useState('ALL')
  const table = useTable({ initialPageSize: 15 })

  const [createDrawerOpen, setCreateDrawerOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [createForm] = Form.useForm()

  const [activeItem, setActiveItem] = useState<BackendOperationalActivity | null>(null)
  const [newStatus, setNewStatus] = useState('')
  const [followUpNote, setFollowUpNote] = useState('')
  const [updating, setUpdating] = useState(false)

  const loadActivities = useCallback(() => {
    setLoading(true)
    operationsApi
      .getActivities(selectedDept, selectedStatus, selectedModule)
      .then((data) => {
        if (data) setActivities(data)
      })
      .catch(() => {
        message.error('Could not fetch operations from server')
      })
      .finally(() => setLoading(false))
  }, [selectedDept, selectedStatus, selectedModule, message])

  useEffect(() => {
    loadActivities()
  }, [loadActivities])

  const filteredActivities = useMemo(() => {
    const q = table.search.trim().toLowerCase()
    if (!q) return activities
    return activities.filter(
      (act) =>
        (act.title || '').toLowerCase().includes(q) ||
        (act.activityCode || '').toLowerCase().includes(q) ||
        (act.referenceNo || '').toLowerCase().includes(q) ||
        (act.assignedEmployeeName || '').toLowerCase().includes(q) ||
        (act.departmentName || '').toLowerCase().includes(q)
    )
  }, [activities, table.search])

  const stats = useMemo(() => {
    const total = activities.length
    const critical = activities.filter((a) => a.priority === 'Critical' && a.status !== 'Completed').length
    const inProgress = activities.filter((a) => a.status === 'In Progress').length
    const completed = activities.filter((a) => a.status === 'Completed').length
    const blocked = activities.filter((a) => a.status === 'Blocked').length
    return { total, critical, inProgress, completed, blocked }
  }, [activities])

  const deptChartOption = useMemo<EChartsOption>(() => {
    const counts: Record<string, number> = {}
    activities.forEach((a) => {
      const dept = a.departmentName || a.targetModule || 'General'
      counts[dept] = (counts[dept] || 0) + 1
    })
    return {
      tooltip: { trigger: 'axis' },
      xAxis: { type: 'category', data: Object.keys(counts) },
      yAxis: { type: 'value' },
      series: [
        {
          name: 'Activities',
          type: 'bar',
          barMaxWidth: 32,
          data: Object.values(counts),
          itemStyle: { color: tokens.colors.primaryBlue, borderRadius: [4, 4, 0, 0] },
        },
      ],
    }
  }, [activities, tokens])

  const statusChartOption = useMemo<EChartsOption>(() => {
    const counts: Record<string, number> = {}
    activities.forEach((a) => {
      const s = a.status || 'Pending'
      counts[s] = (counts[s] || 0) + 1
    })
    return {
      tooltip: { trigger: 'item' },
      legend: { bottom: 0 },
      series: [
        {
          name: 'Status',
          type: 'pie',
          radius: ['46%', '70%'],
          center: ['50%', '43%'],
          data: Object.entries(counts).map(([name, value]) => ({ name, value })),
        },
      ],
    }
  }, [activities])

  const handleCreate = async () => {
    try {
      const vals = await createForm.validateFields()
      setSubmitting(true)
      const saved = await operationsApi.saveActivity(vals)
      message.success(`Operational activity ${saved.activityCode || ''} registered`)
      setCreateDrawerOpen(false)
      createForm.resetFields()
      loadActivities()
    } catch (err: unknown) {
      if (err instanceof Error) message.error(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleUpdateStatus = async () => {
    if (!activeItem?.id) return
    setUpdating(true)
    try {
      await operationsApi.updateStatus(activeItem.id, newStatus, followUpNote)
      message.success(`Activity ${activeItem.activityCode} updated to ${newStatus}`)
      setActiveItem(null)
      setFollowUpNote('')
      loadActivities()
    } catch (err: unknown) {
      message.error(err instanceof Error ? err.message : 'Failed to update status')
    } finally {
      setUpdating(false)
    }
  }

  const columns = useMemo<ColumnDef<BackendOperationalActivity, unknown>[]>(
    () => [
      {
        accessorKey: 'activityCode',
        header: 'Code',
        cell: ({ row }) => <code>{row.original.activityCode || `OPS-${row.original.id}`}</code>,
      },
      {
        accessorKey: 'title',
        header: 'Activity',
        cell: ({ row }) => (
          <div>
            <div style={{ fontWeight: 500 }}>{row.original.title}</div>
            <div style={{ fontSize: 12, color: tokens.colors.textSecondary }}>
              {row.original.activityType} · {row.original.referenceNo || 'No Ref'}
            </div>
          </div>
        ),
      },
      { accessorKey: 'departmentName', header: 'Department' },
      {
        accessorKey: 'targetModule',
        header: 'Module',
        cell: ({ row }) =>
          row.original.targetModule && MODULE_ROUTES[row.original.targetModule] ? (
            <Button
              type="link"
              size="small"
              style={{ padding: 0 }}
              icon={<ArrowUpRight size={13} />}
              iconPosition="end"
              onClick={(e) => {
                e.stopPropagation()
                navigate(MODULE_ROUTES[row.original.targetModule!])
              }}
            >
              {row.original.targetModule}
            </Button>
          ) : (
            <span>{row.original.targetModule || '—'}</span>
          ),
      },
      { accessorKey: 'assignedEmployeeName', header: 'Owner', cell: ({ row }) => row.original.assignedEmployeeName || '—' },
      {
        accessorKey: 'priority',
        header: 'Priority',
        cell: ({ row }) => <AppPriorityBadge priority={row.original.priority} />,
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => <AppStatusBadge status={row.original.status} />,
      },
      {
        accessorKey: 'deadline',
        header: 'Deadline',
        cell: ({ row }) => formatDate(row.original.deadline),
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) =>
          can.edit('/operations') ? (
            <Button
              size="small"
              onClick={() => {
                setActiveItem(row.original)
                setNewStatus(row.original.status || 'In Progress')
                setFollowUpNote(row.original.followUpNotes || '')
              }}
            >
              Update
            </Button>
          ) : null,
      },
    ],
    [tokens, can, navigate]
  )

  const pagedActivities = filteredActivities.slice(
    (table.page - 1) * table.pageSize,
    table.page * table.pageSize
  )

  return (
    <div className="page-stack">
      <AppPageHeader
        title="Operations Management (CD)"
        subtitle="Cross-department coordination, daily standups, milestone handoffs, and blocker escalations"
        breadcrumbs={[{ title: 'Executive' }, { title: 'Daily Operations' }]}
        actions={
          <Space>
            <Button icon={<RotateCcw size={14} />} loading={loading} onClick={loadActivities}>
              Refresh
            </Button>
            {can.insert('/operations') && (
              <Button type="primary" icon={<Plus size={14} />} onClick={() => setCreateDrawerOpen(true)}>
                Record Activity
              </Button>
            )}
          </Space>
        }
      />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12 }}>
        <AppKpiCard label="Total Operations" value={stats.total} icon={<Gauge size={16} />} />
        <AppKpiCard
          label="In Progress"
          value={stats.inProgress}
          icon={<Clock size={16} />}
          accentColor={tokens.colors.primaryBlue}
        />
        <AppKpiCard
          label="Critical Open"
          value={stats.critical}
          deltaTone={stats.critical > 0 ? 'danger' : 'success'}
          icon={<ShieldAlert size={16} />}
          accentColor={tokens.colors.danger}
        />
        <AppKpiCard
          label="Blocked"
          value={stats.blocked}
          deltaTone={stats.blocked > 0 ? 'warning' : 'success'}
          icon={<AlertTriangle size={16} />}
          accentColor={tokens.colors.warning}
        />
        <AppKpiCard
          label="Completed"
          value={stats.completed}
          deltaTone="success"
          icon={<CheckCircle2 size={16} />}
          accentColor={tokens.colors.success}
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 16 }}>
        <AppChart
          title="Department Workload"
          subtitle="Operational activities by department"
          option={deptChartOption}
          height={240}
          loading={loading}
          empty={activities.length === 0}
          exportFileName="operations-dept-workload"
        />
        <AppChart
          title="Activity Status Breakdown"
          subtitle="Live execution progress"
          option={statusChartOption}
          height={240}
          loading={loading}
          empty={activities.length === 0}
          exportFileName="operations-status"
        />
      </div>

      <AppCard title="Operational Activity Register" styles={{ body: { padding: 0 } }}>
        <AppTable
          columns={columns}
          data={pagedActivities}
          loading={loading}
          searchValue={table.search}
          onSearchChange={table.setSearch}
          searchPlaceholder="Search activities, codes, owners..."
          page={table.page}
          pageSize={table.pageSize}
          total={filteredActivities.length}
          onPageChange={table.handlePageChange}
          filters={
            <Space wrap>
              <Select
                value={selectedDept}
                onChange={setSelectedDept}
                style={{ width: 170 }}
                options={[
                  { value: 'ALL', label: 'All Departments' },
                  ...departments.map((d) => ({ value: d.name, label: d.name })),
                ]}
              />
              <Select
                value={selectedStatus}
                onChange={setSelectedStatus}
                style={{ width: 150 }}
                options={[
                  { value: 'ALL', label: 'All Statuses' },
                  { value: 'Pending', label: 'Pending' },
                  { value: 'In Progress', label: 'In Progress' },
                  { value: 'Under Review', label: 'Under Review' },
                  { value: 'Blocked', label: 'Blocked' },
                  { value: 'Completed', label: 'Completed' },
                ]}
              />
              <Select
                value={selectedModule}
                onChange={setSelectedModule}
                style={{ width: 150 }}
                options={[
                  { value: 'ALL', label: 'All Modules' },
                  ...Object.keys(MODULE_ROUTES).map((m) => ({ value: m, label: m })),
                ]}
              />
            </Space>
          }
        />
      </AppCard>

      <AppDrawer
        open={createDrawerOpen}
        onClose={() => setCreateDrawerOpen(false)}
        title="Record Operational Activity"
        footer={
          <Space style={{ justifyContent: 'flex-end', width: '100%' }}>
            <Button onClick={() => setCreateDrawerOpen(false)}>Cancel</Button>
            <Button type="primary" loading={submitting} onClick={handleCreate}>
              Save Activity
            </Button>
          </Space>
        }
      >
        <Form
          form={createForm}
          layout="vertical"
          initialValues={{
            activityType: 'Daily Sync',
            targetModule: 'Production',
            departmentName: 'Operations Directorate',
            priority: 'High',
            status: 'In Progress',
            deadline: new Date(Date.now() + 86400000).toISOString().split('T')[0],
          }}
        >
          <Form.Item name="title" label="Activity Title" rules={[{ required: true }]}>
            <Input placeholder="e.g., Line-4 Bottleneck Review" />
          </Form.Item>
          <Form.Item name="activityType" label="Activity Type">
            <Select
              options={[
                { value: 'Daily Sync', label: 'Daily Sync' },
                { value: 'Milestone Handoff', label: 'Milestone Handoff' },
                { value: 'Escalation', label: 'Blocker Escalation' },
                { value: 'Audit Follow-up', label: 'Audit Follow-up' },
              ]}
            />
          </Form.Item>
          <Form.Item name="departmentName" label="Department">
            <Select
              options={[
                { value: 'Operations Directorate', label: 'Operations Directorate' },
                ...departments.map((d) => ({ value: d.name, label: d.name })),
              ]}
            />
          </Form.Item>
          <Form.Item name="targetModule" label="Target Module">
            <Select options={Object.keys(MODULE_ROUTES).map((m) => ({ value: m, label: m }))} />
          </Form.Item>
          <Form.Item name="assignedEmployeeName" label="Assigned Owner">
            <Input placeholder="Employee name" />
          </Form.Item>
          <Form.Item name="priority" label="Priority">
            <Select
              options={[
                { value: 'Low', label: 'Low' },
                { value: 'Medium', label: 'Medium' },
                { value: 'High', label: 'High' },
                { value: 'Critical', label: 'Critical' },
              ]}
            />
          </Form.Item>
          <Form.Item name="deadline" label="Deadline">
            <Input type="date" />
          </Form.Item>
          <Form.Item name="description" label="Description" rules={[{ required: true }]}>
            <Input.TextArea rows={3} placeholder="Describe operational issue or handoff" />
          </Form.Item>
        </Form>
      </AppDrawer>

      <AppModal
        open={Boolean(activeItem)}
        onCancel={() => setActiveItem(null)}
        title={`Update Activity · ${activeItem?.activityCode || ''}`}
        onOk={handleUpdateStatus}
        confirmLoading={updating}
        okText="Save Status"
      >
        <Form layout="vertical">
          <Form.Item label="Status">
            <Select
              value={newStatus}
              onChange={setNewStatus}
              options={[
                { value: 'Pending', label: 'Pending' },
                { value: 'In Progress', label: 'In Progress' },
                { value: 'Under Review', label: 'Under Review' },
                { value: 'Blocked', label: 'Blocked' },
                { value: 'Completed', label: 'Completed' },
              ]}
            />
          </Form.Item>
          <Form.Item label="Follow-up Notes">
            <Input.TextArea
              rows={3}
              value={followUpNote}
              onChange={(e) => setFollowUpNote(e.target.value)}
              placeholder="Add resolution or coordination notes"
            />
          </Form.Item>
        </Form>
      </AppModal>
    </div>
  )
}
