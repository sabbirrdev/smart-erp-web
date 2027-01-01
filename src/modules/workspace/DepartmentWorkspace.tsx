import React, { useCallback, useEffect, useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { Button, Select, Tabs } from 'antd'
import { Building2, CheckSquare, FolderKanban, RefreshCw, Users } from 'lucide-react'
import {
  AppChart,
  AppKpiCard,
  AppPageHeader,
  AppPriorityBadge,
  AppStatusBadge,
  AppTable,
  formatDate,
  isOverdue,
  useTable,
  useTheme,
} from '../../design-system'
import {
  hrmApi,
  marketingApi,
  taskApi,
  type BackendEmployee,
  type BackendMarketingProject,
  type BackendTaskItem,
} from '../../services/api'
import { useRelationalDb } from '../../platform/useRelationalDb'

export const DepartmentWorkspace: React.FC = () => {
  const { tokens } = useTheme()
  const { departments } = useRelationalDb()
  const [selectedDept, setSelectedDept] = useState<string>('ALL')
  const [tasks, setTasks] = useState<BackendTaskItem[]>([])
  const [employees, setEmployees] = useState<BackendEmployee[]>([])
  const [projects, setProjects] = useState<BackendMarketingProject[]>([])
  const [loading, setLoading] = useState(false)

  const taskTable = useTable({ initialPageSize: 10 })
  const memberTable = useTable({ initialPageSize: 10 })

  const loadWorkspace = useCallback(async () => {
    setLoading(true)
    try {
      const [tRes, eRes, pRes] = await Promise.all([
        taskApi.getAll().catch(() => []),
        hrmApi.getEmployees().catch(() => []),
        marketingApi.getProjects().catch(() => []),
      ])
      setTasks(Array.isArray(tRes) ? tRes : [])
      setEmployees(Array.isArray(eRes) ? eRes : [])
      setProjects(Array.isArray(pRes) ? pRes : [])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadWorkspace()
  }, [loadWorkspace])

  const deptOptions = useMemo(() => {
    const names = new Set<string>()
    departments.forEach((d) => {
      if (d.name) names.add(d.name)
    })
    tasks.forEach((t) => {
      if (t.department) names.add(t.department)
    })
    employees.forEach((e) => {
      if (e.department) names.add(e.department)
    })
    return [
      { value: 'ALL', label: 'All Departments (Enterprise)' },
      ...Array.from(names)
        .sort()
        .map((n) => ({ value: n, label: n })),
    ]
  }, [departments, tasks, employees])

  const deptTasks = useMemo(() => {
    const base =
      selectedDept === 'ALL'
        ? tasks
        : tasks.filter((t) => (t.department || '').toLowerCase() === selectedDept.toLowerCase())
    const q = taskTable.search.trim().toLowerCase()
    if (!q) return base
    return base.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        (t.taskCode || '').toLowerCase().includes(q) ||
        (t.assignedEmployeeName || '').toLowerCase().includes(q)
    )
  }, [tasks, selectedDept, taskTable.search])

  const deptEmployees = useMemo(() => {
    const base =
      selectedDept === 'ALL'
        ? employees
        : employees.filter((e) => (e.department || '').toLowerCase() === selectedDept.toLowerCase())
    const q = memberTable.search.trim().toLowerCase()
    if (!q) return base
    return base.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.empCode.toLowerCase().includes(q) ||
        (e.designation || '').toLowerCase().includes(q)
    )
  }, [employees, selectedDept, memberTable.search])

  const completedTasks = deptTasks.filter((t) => (t.status || '').toUpperCase() === 'COMPLETED').length
  const overdueTasks = deptTasks.filter((t) => isOverdue(t.dueDate, t.status)).length

  // ECharts: Task Status Donut
  const statusChartOption = useMemo(() => {
    const counts: Record<string, number> = {}
    deptTasks.forEach((t) => {
      const s = (t.status || 'PENDING').toUpperCase()
      counts[s] = (counts[s] || 0) + 1
    })
    return {
      tooltip: { trigger: 'item' as const },
      legend: { bottom: 0 },
      series: [
        {
          name: 'Tasks',
          type: 'pie' as const,
          radius: ['46%', '72%'],
          center: ['50%', '44%'],
          data: Object.entries(counts).map(([name, value]) => ({ name, value })),
        },
      ],
    }
  }, [deptTasks])

  // ECharts: Priority Distribution Bar
  const priorityChartOption = useMemo(() => {
    const priorities = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']
    const counts = priorities.map(
      (p) => deptTasks.filter((t) => (t.priority || 'MEDIUM').toUpperCase() === p).length
    )
    return {
      tooltip: { trigger: 'axis' as const },
      xAxis: { type: 'category' as const, data: priorities },
      yAxis: { type: 'value' as const },
      series: [
        {
          name: 'Tasks',
          type: 'bar' as const,
          barWidth: 32,
          data: counts,
          itemStyle: { borderRadius: [4, 4, 0, 0] },
        },
      ],
    }
  }, [deptTasks])

  const taskColumns = useMemo<ColumnDef<BackendTaskItem, unknown>[]>(
    () => [
      {
        accessorKey: 'taskCode',
        header: 'Code',
        cell: ({ row }) => <strong>{row.original.taskCode || `TSK-${row.original.id}`}</strong>,
      },
      {
        accessorKey: 'title',
        header: 'Task Title',
      },
      {
        accessorKey: 'department',
        header: 'Department',
        cell: ({ row }) => row.original.department || '—',
      },
      {
        accessorKey: 'assignedEmployeeName',
        header: 'Assignee',
        cell: ({ row }) => row.original.assignedEmployeeName || 'Unassigned',
      },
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
        accessorKey: 'dueDate',
        header: 'Due Date',
        cell: ({ row }) => formatDate(row.original.dueDate),
      },
    ],
    []
  )

  const memberColumns = useMemo<ColumnDef<BackendEmployee, unknown>[]>(
    () => [
      { accessorKey: 'empCode', header: 'Emp Code' },
      { accessorKey: 'name', header: 'Employee Name' },
      { accessorKey: 'designation', header: 'Designation' },
      { accessorKey: 'department', header: 'Department' },
      { accessorKey: 'email', header: 'Email' },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => <AppStatusBadge status={row.original.status || 'ACTIVE'} />,
      },
    ],
    []
  )

  const projectColumns = useMemo<ColumnDef<BackendMarketingProject, unknown>[]>(
    () => [
      { accessorKey: 'projectNo', header: 'Project No' },
      { accessorKey: 'projectName', header: 'Project Name' },
      { accessorKey: 'buyerName', header: 'Buyer / Client' },
      { accessorKey: 'season', header: 'Season' },
      {
        accessorKey: 'targetDeliveryDate',
        header: 'Target Delivery',
        cell: ({ row }) => formatDate(row.original.targetDeliveryDate),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => <AppStatusBadge status={row.original.status || 'PLANNING'} />,
      },
    ],
    []
  )

  const pagedTasks = deptTasks.slice(
    (taskTable.page - 1) * taskTable.pageSize,
    taskTable.page * taskTable.pageSize
  )
  const pagedMembers = deptEmployees.slice(
    (memberTable.page - 1) * memberTable.pageSize,
    memberTable.page * memberTable.pageSize
  )

  return (
    <div>
      <AppPageHeader
        title="Department Workspace"
        subtitle="Unified departmental overview, tasks, projects, members, and analytics"
        breadcrumbs={[{ title: 'Workspace' }, { title: selectedDept === 'ALL' ? 'All Departments' : selectedDept }]}
        actions={
          <>
            <Select
              value={selectedDept}
              onChange={(v) => {
                setSelectedDept(v)
                taskTable.resetPagination()
                memberTable.resetPagination()
              }}
              style={{ width: 240 }}
              options={deptOptions}
            />
            <Button icon={<RefreshCw size={14} />} loading={loading} onClick={loadWorkspace}>
              Refresh
            </Button>
          </>
        }
      />

      <Tabs
        defaultActiveKey="overview"
        items={[
          {
            key: 'overview',
            label: 'Overview',
            children: (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                    gap: 12,
                  }}
                >
                  <AppKpiCard
                    label="Department Tasks"
                    value={deptTasks.length}
                    delta={`${completedTasks} completed`}
                    deltaTone="success"
                    icon={<CheckSquare size={15} />}
                  />
                  <AppKpiCard
                    label="Overdue Tasks"
                    value={overdueTasks}
                    delta={overdueTasks > 0 ? 'Requires attention' : 'On schedule'}
                    deltaTone={overdueTasks > 0 ? 'danger' : 'success'}
                    icon={<Building2 size={15} />}
                    accentColor={tokens.colors.danger}
                  />
                  <AppKpiCard
                    label="Active Members"
                    value={deptEmployees.length}
                    delta="Synced from HRM"
                    icon={<Users size={15} />}
                    accentColor={tokens.colors.accentTeal}
                  />
                  <AppKpiCard
                    label="Enterprise Projects"
                    value={projects.length}
                    delta="Active pipeline"
                    icon={<FolderKanban size={15} />}
                    accentColor={tokens.colors.primaryBlue}
                  />
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
                    gap: 16,
                  }}
                >
                  <AppChart
                    title="Task Status Distribution"
                    subtitle={selectedDept === 'ALL' ? 'All departments' : selectedDept}
                    option={statusChartOption}
                    empty={deptTasks.length === 0}
                    loading={loading}
                    exportFileName="department-task-status"
                  />
                  <AppChart
                    title="Priority Breakdown"
                    subtitle="Workload by task priority"
                    option={priorityChartOption}
                    empty={deptTasks.length === 0}
                    loading={loading}
                    exportFileName="department-task-priority"
                  />
                </div>
              </div>
            ),
          },
          {
            key: 'tasks',
            label: `Tasks (${deptTasks.length})`,
            children: (
              <AppTable
                columns={taskColumns}
                data={pagedTasks}
                loading={loading}
                searchValue={taskTable.search}
                onSearchChange={taskTable.setSearch}
                searchPlaceholder="Search department tasks..."
                page={taskTable.page}
                pageSize={taskTable.pageSize}
                total={deptTasks.length}
                onPageChange={taskTable.handlePageChange}
              />
            ),
          },
          {
            key: 'projects',
            label: `Projects (${projects.length})`,
            children: (
              <AppTable
                columns={projectColumns}
                data={projects}
                loading={loading}
                emptyMessage="No active projects found"
              />
            ),
          },
          {
            key: 'members',
            label: `Members (${deptEmployees.length})`,
            children: (
              <AppTable
                columns={memberColumns}
                data={pagedMembers}
                loading={loading}
                searchValue={memberTable.search}
                onSearchChange={memberTable.setSearch}
                searchPlaceholder="Search members..."
                page={memberTable.page}
                pageSize={memberTable.pageSize}
                total={deptEmployees.length}
                onPageChange={memberTable.handlePageChange}
              />
            ),
          },
        ]}
      />
    </div>
  )
}

export default DepartmentWorkspace
