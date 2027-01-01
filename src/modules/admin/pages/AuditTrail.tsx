import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { Button, DatePicker, Descriptions, Select, Space, Tag } from 'antd'
import type { Dayjs } from 'dayjs'
import { Activity, CheckCircle2, Eye, RefreshCw, RotateCcw, ShieldCheck, Wallet } from 'lucide-react'
import {
  AppCard,
  AppDrawer,
  AppKpiCard,
  AppPageHeader,
  AppStatusBadge,
  AppTable,
  notifyError,
  useTheme,
} from '../../../design-system'
import { auditApi, type SysAuditLog } from '../../../services/api'

const { RangePicker } = DatePicker

const ACTION_TAG_COLOR: Record<string, string> = {
  APPROVE: 'green',
  DISBURSEMENT: 'green',
  TASK_COMPLETE: 'green',
  CREATE: 'blue',
  TASK_CREATE: 'blue',
  EMPLOYEE_CREATE: 'blue',
  USER_CREATE: 'blue',
  ROLE_CREATE: 'geekblue',
  ROLE_UPDATE: 'geekblue',
  ROLE_ASSIGN: 'purple',
  REJECT: 'red',
  DELETE: 'red',
  ROLE_DELETE: 'red',
  USER_DELETE: 'red',
}

export default function AuditTrail() {
  const { tokens } = useTheme()

  const [logs, setLogs] = useState<SysAuditLog[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(15)
  const [loading, setLoading] = useState(false)

  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [moduleFilter, setModuleFilter] = useState<string | undefined>(undefined)
  const [actionFilter, setActionFilter] = useState<string | undefined>(undefined)
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined)
  const [dateRange, setDateRange] = useState<[Dayjs | null, Dayjs | null] | null>(null)

  const [modules, setModules] = useState<string[]>([])
  const [actions, setActions] = useState<string[]>([])
  const [stats, setStats] = useState({ total: 0, security: 0, approvals: 0, payroll: 0 })
  const [selectedLog, setSelectedLog] = useState<SysAuditLog | null>(null)

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search)
      setPage(1)
    }, 300)
    return () => clearTimeout(t)
  }, [search])

  const loadLogs = useCallback(async () => {
    setLoading(true)
    try {
      const fromDate = dateRange?.[0] ? dateRange[0].format('YYYY-MM-DD') : undefined
      const toDate = dateRange?.[1] ? dateRange[1].format('YYYY-MM-DD') : undefined
      const res = await auditApi.getLogsPage({
        module: moduleFilter,
        action: actionFilter,
        status: statusFilter,
        search: debouncedSearch || undefined,
        fromDate,
        toDate,
        page,
        size: pageSize,
      })
      setLogs(res.content || [])
      setTotal(res.totalElements || 0)
      if (Array.isArray(res.modules)) setModules(res.modules)
      if (Array.isArray(res.actions)) setActions(res.actions)
      if (res.stats) setStats(res.stats)
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Failed to load audit logs')
    } finally {
      setLoading(false)
    }
  }, [moduleFilter, actionFilter, statusFilter, debouncedSearch, dateRange, page, pageSize])

  useEffect(() => {
    loadLogs()
  }, [loadLogs])

  const resetFilters = () => {
    setSearch('')
    setDebouncedSearch('')
    setModuleFilter(undefined)
    setActionFilter(undefined)
    setStatusFilter(undefined)
    setDateRange(null)
    setPage(1)
  }

  const columns = useMemo<ColumnDef<SysAuditLog, unknown>[]>(
    () => [
      {
        accessorKey: 'entryDate',
        header: 'Timestamp',
        cell: ({ row }) => (
          <span style={{ fontSize: 12, color: tokens.colors.textSecondary, whiteSpace: 'nowrap' }}>
            {row.original.entryDate ? new Date(row.original.entryDate).toLocaleString() : '—'}
          </span>
        ),
      },
      {
        accessorKey: 'performedBy',
        header: 'Actor / Role',
        cell: ({ row }) => (
          <div>
            <strong>{row.original.performedBy}</strong>
            {row.original.userRole && (
              <div style={{ fontSize: 11, color: tokens.colors.textSecondary }}>{row.original.userRole}</div>
            )}
          </div>
        ),
      },
      {
        accessorKey: 'moduleName',
        header: 'Module',
        cell: ({ row }) => <Tag>{row.original.moduleName}</Tag>,
      },
      {
        accessorKey: 'actionType',
        header: 'Action',
        cell: ({ row }) => (
          <Tag color={ACTION_TAG_COLOR[row.original.actionType] || 'default'}>
            {row.original.actionType}
          </Tag>
        ),
      },
      {
        accessorKey: 'entityName',
        header: 'Entity',
        cell: ({ row }) => (
          <span style={{ fontSize: 12 }}>
            {row.original.entityName || '—'}
            {row.original.entityId ? <code> #{row.original.entityId}</code> : null}
          </span>
        ),
      },
      {
        accessorKey: 'description',
        header: 'Summary',
        cell: ({ row }) => (
          <span
            style={{
              display: 'inline-block',
              maxWidth: 320,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              fontSize: 12,
            }}
            title={row.original.description || ''}
          >
            {row.original.description || '—'}
          </span>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => <AppStatusBadge status={row.original.status || 'SUCCESS'} />,
      },
      {
        id: 'actions',
        header: 'Inspect',
        enableSorting: false,
        cell: ({ row }) => (
          <Button size="small" icon={<Eye size={13} />} onClick={() => setSelectedLog(row.original)}>
            Details
          </Button>
        ),
      },
    ],
    [tokens]
  )

  return (
    <div className="page-stack">
      <AppPageHeader
        title="System Audit Trail"
        subtitle="Server-paginated governance & activity register across every module, permission change, and financial transaction"
        breadcrumbs={[{ title: 'Administration' }, { title: 'Audit Trail' }]}
        actions={
          <Space>
            <Button icon={<RotateCcw size={14} />} onClick={resetFilters}>
              Reset Filters
            </Button>
            <Button icon={<RefreshCw size={14} />} onClick={loadLogs}>
              Refresh
            </Button>
          </Space>
        }
      />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
        <AppKpiCard label="Total Audit Events" value={stats.total.toLocaleString()} icon={<Activity size={16} />} accentColor={tokens.colors.primaryNavy} />
        <AppKpiCard label="Security & RBAC" value={stats.security.toLocaleString()} icon={<ShieldCheck size={16} />} accentColor={tokens.colors.accentTeal} />
        <AppKpiCard label="Approval Decisions" value={stats.approvals.toLocaleString()} icon={<CheckCircle2 size={16} />} accentColor={tokens.colors.success} />
        <AppKpiCard label="Payroll Events" value={stats.payroll.toLocaleString()} icon={<Wallet size={16} />} accentColor={tokens.colors.warning} />
      </div>

      <AppCard styles={{ body: { padding: '0' } }}>
        <AppTable
          columns={columns}
          data={logs}
          loading={loading}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search actor, entity, description, IP..."
          page={page}
          pageSize={pageSize}
          total={total}
          onPageChange={(p, ps) => {
            setPage(ps !== pageSize ? 1 : p)
            setPageSize(ps)
          }}
          filters={
            <Space size={8} wrap>
              <RangePicker
                value={dateRange}
                onChange={(vals) => {
                  setDateRange(vals)
                  setPage(1)
                }}
                format="YYYY-MM-DD"
                allowClear
              />
              <Select
                allowClear
                showSearch
                placeholder="All Modules"
                value={moduleFilter}
                onChange={(v) => {
                  setModuleFilter(v)
                  setPage(1)
                }}
                style={{ width: 170 }}
                options={modules.map((m) => ({ value: m, label: m }))}
              />
              <Select
                allowClear
                showSearch
                placeholder="All Actions"
                value={actionFilter}
                onChange={(v) => {
                  setActionFilter(v)
                  setPage(1)
                }}
                style={{ width: 165 }}
                options={actions.map((a) => ({ value: a, label: a }))}
              />
              <Select
                allowClear
                placeholder="All Statuses"
                value={statusFilter}
                onChange={(v) => {
                  setStatusFilter(v)
                  setPage(1)
                }}
                style={{ width: 135 }}
                options={[
                  { value: 'SUCCESS', label: 'SUCCESS' },
                  { value: 'FAILED', label: 'FAILED' },
                  { value: 'WARNING', label: 'WARNING' },
                ]}
              />
            </Space>
          }
        />
      </AppCard>

      <AppDrawer
        open={!!selectedLog}
        onClose={() => setSelectedLog(null)}
        title={`Audit Event #${selectedLog?.id || ''}`}
        width={560}
      >
        {selectedLog && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <Descriptions bordered size="small" column={1}>
              <Descriptions.Item label="Timestamp">
                {selectedLog.entryDate ? new Date(selectedLog.entryDate).toLocaleString() : '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Performed By">
                {selectedLog.performedBy} ({selectedLog.userRole || 'User'})
              </Descriptions.Item>
              <Descriptions.Item label="Module / Action">
                <Tag>{selectedLog.moduleName}</Tag>{' '}
                <Tag color={ACTION_TAG_COLOR[selectedLog.actionType] || 'default'}>{selectedLog.actionType}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Entity">
                {selectedLog.entityName || '—'} {selectedLog.entityId ? `#${selectedLog.entityId}` : ''}
              </Descriptions.Item>
              <Descriptions.Item label="IP Address">{selectedLog.ipAddress || '—'}</Descriptions.Item>
              <Descriptions.Item label="Status">
                <AppStatusBadge status={selectedLog.status || 'SUCCESS'} />
              </Descriptions.Item>
              <Descriptions.Item label="Description">{selectedLog.description || '—'}</Descriptions.Item>
            </Descriptions>

            {(selectedLog.oldValue || selectedLog.newValue) && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <AppCard title="Previous Value">
                  <pre style={{ margin: 0, fontSize: 11, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                    {selectedLog.oldValue || '—'}
                  </pre>
                </AppCard>
                <AppCard title="New Value">
                  <pre style={{ margin: 0, fontSize: 11, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                    {selectedLog.newValue || '—'}
                  </pre>
                </AppCard>
              </div>
            )}
          </div>
        )}
      </AppDrawer>
    </div>
  )
}
