import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Building2, CheckCircle2, Coins, Database, RefreshCw,
  Shield, ShieldCheck, Users
} from 'lucide-react'
import { Button, Col, Row, Select, Space, Tag } from 'antd'
import type { ColumnDef } from '@tanstack/react-table'
import type { EChartsOption } from 'echarts'
import {
  AppCard, AppChart, AppKpiCard, AppPageHeader, AppTable, useCurrency, useTheme
} from '../../../design-system'
import {
  adminSetupApi, appUserApi, auditApi, userRoleApi, workflowApi,
  type OrganizationSettings, type SysAuditLog, type WorkflowInstance
} from '../../../services/api'

type AppUserItem = Awaited<ReturnType<typeof appUserApi.getAll>>[number]
type UserRoleItem = Awaited<ReturnType<typeof userRoleApi.getAll>>[number]

export default function AdminDashboard() {
  const navigate = useNavigate()
  const { tokens } = useTheme()
  const { currencies, baseCurrency } = useCurrency()

  const [loading, setLoading] = useState(false)
  const [users, setUsers] = useState<AppUserItem[]>([])
  const [roles, setRoles] = useState<UserRoleItem[]>([])
  const [auditLogs, setAuditLogs] = useState<SysAuditLog[]>([])
  const [pendingWorkflows, setPendingWorkflows] = useState<WorkflowInstance[]>([])
  const [orgSettings, setOrgSettings] = useState<OrganizationSettings | null>(null)

  const loadAll = useCallback(async () => {
    setLoading(true)
    try {
      const [uRes, rRes, aRes, wRes, oRes] = await Promise.allSettled([
        appUserApi.getAll(),
        userRoleApi.getAll(),
        auditApi.getLogsPage({ page: 0, size: 25 }),
        workflowApi.getPending(),
        adminSetupApi.getOrganizationSettings(),
      ])
      if (uRes.status === 'fulfilled') setUsers(uRes.value || [])
      if (rRes.status === 'fulfilled') setRoles(rRes.value || [])
      if (aRes.status === 'fulfilled') setAuditLogs(aRes.value?.content || [])
      if (wRes.status === 'fulfilled') setPendingWorkflows(wRes.value || [])
      if (oRes.status === 'fulfilled') setOrgSettings(oRes.value || null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  const activeUsersCount = useMemo(
    () => users.filter(u => u.active !== false).length,
    [users]
  )

  const userTypeBreakdown = useMemo(() => {
    const map = new Map<string, number>()
    users.forEach(u => {
      const key = u.userTypeName || 'Standard User'
      map.set(key, (map.get(key) || 0) + 1)
    })
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }))
  }, [users])

  const auditByModule = useMemo(() => {
    const map = new Map<string, number>()
    auditLogs.forEach(log => {
      const key = log.moduleName || 'System'
      map.set(key, (map.get(key) || 0) + 1)
    })
    return Array.from(map.entries())
      .map(([module, count]) => ({ module, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8)
  }, [auditLogs])

  const [auditModuleFilter, setAuditModuleFilter] = useState<string>('ALL')
  const [auditStatusFilter, setAuditStatusFilter] = useState<string>('ALL')

  const filteredAuditLogs = useMemo(() => {
    return auditLogs.filter(log => {
      if (auditModuleFilter !== 'ALL' && log.moduleName !== auditModuleFilter) return false
      if (auditStatusFilter !== 'ALL' && (log.status || 'SUCCESS') !== auditStatusFilter) return false
      return true
    })
  }, [auditLogs, auditModuleFilter, auditStatusFilter])

  const auditColumns = useMemo<ColumnDef<SysAuditLog, unknown>[]>(() => [
    {
      accessorKey: 'entryDate',
      header: 'Timestamp',
      cell: ({ row }) => <small>{row.original.entryDate || '—'}</small>,
    },
    {
      accessorKey: 'moduleName',
      header: 'Module',
      cell: ({ row }) => <Tag color="blue">{row.original.moduleName}</Tag>,
    },
    {
      accessorKey: 'actionType',
      header: 'Action',
      cell: ({ row }) => <b>{row.original.actionType}</b>,
    },
    {
      accessorKey: 'performedBy',
      header: 'Actor',
      cell: ({ row }) => row.original.performedBy || 'System',
    },
    {
      accessorKey: 'description',
      header: 'Description',
      cell: ({ row }) => <small>{row.original.description}</small>,
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => (
        <Tag color={(row.original.status || 'SUCCESS') === 'SUCCESS' ? 'green' : 'red'}>
          {row.original.status || 'SUCCESS'}
        </Tag>
      ),
    },
  ], [])

  return (
    <div className="page-stack">
      <AppPageHeader
        title="System Administration Dashboard"
        subtitle="Identity governance, role permissions, multi-currency rates, organization setup, and security audit monitoring"
        breadcrumbs={[{ title: 'System & Access Control' }, { title: 'Admin Dashboard' }]}
        actions={
          <Space wrap>
            <Button icon={<RefreshCw size={14} />} loading={loading} onClick={loadAll}>
              Refresh
            </Button>
            <Button icon={<Users size={14} />} onClick={() => navigate('/admin/users')}>
              Users
            </Button>
            <Button icon={<Coins size={14} />} onClick={() => navigate('/admin/currencies')}>
              Currencies
            </Button>
            <Button type="primary" icon={<Shield size={14} />} onClick={() => navigate('/admin/audit')}>
              Audit Trail
            </Button>
          </Space>
        }
      />

      {/* Enterprise KPI Row */}
      <Row gutter={[12, 12]}>
        <Col xs={24} sm={12} lg={6}>
          <AppKpiCard
            label="Total System Users"
            value={users.length}
            delta={`${activeUsersCount} active accounts`}
            deltaTone="success"
            icon={<Users size={16} />}
            accentColor={tokens.colors.primaryBlue}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <AppKpiCard
            label="Configured Roles"
            value={roles.length}
            delta="RBAC permission templates"
            icon={<ShieldCheck size={16} />}
            accentColor={tokens.colors.accentTeal}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <AppKpiCard
            label="Active Currencies"
            value={currencies.length}
            delta={`Base: ${baseCurrency.code} (${baseCurrency.symbol})`}
            icon={<Coins size={16} />}
            accentColor={tokens.colors.success}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <AppKpiCard
            label="Pending Approvals"
            value={pendingWorkflows.length}
            delta="Workflow governance queue"
            deltaTone={pendingWorkflows.length > 0 ? 'warning' : 'success'}
            icon={<CheckCircle2 size={16} />}
            accentColor={tokens.colors.warning}
          />
        </Col>
      </Row>

      {/* Charts */}
      <Row gutter={[14, 14]}>
        <Col xs={24} lg={12}>
          <AppChart
            title="Audit Activity by Module"
            subtitle="Recent system events across ERP domains"
            height={250}
            loading={loading}
            empty={auditByModule.length === 0}
            exportFileName="admin-audit-modules"
            option={{
              tooltip: { trigger: 'axis' },
              xAxis: { type: 'category', data: auditByModule.map(a => a.module), axisLabel: { rotate: 15 } },
              yAxis: { type: 'value' },
              series: [
                {
                  name: 'Events',
                  type: 'bar',
                  barMaxWidth: 36,
                  itemStyle: { color: tokens.colors.primaryBlue, borderRadius: [4, 4, 0, 0] },
                  data: auditByModule.map(a => a.count),
                },
              ],
            } as EChartsOption}
          />
        </Col>
        <Col xs={24} lg={12}>
          <AppChart
            title="User Accounts by Type"
            subtitle="Distribution of registered ERP users"
            height={250}
            loading={loading}
            empty={userTypeBreakdown.length === 0}
            exportFileName="admin-user-types"
            option={{
              tooltip: { trigger: 'item' },
              legend: { bottom: 0 },
              series: [
                {
                  name: 'Users',
                  type: 'pie',
                  radius: ['45%', '70%'],
                  label: { show: true, formatter: '{b}: {c}' },
                  data: userTypeBreakdown,
                },
              ],
            } as EChartsOption}
          />
        </Col>
      </Row>

      {/* Organization Summary + Quick Administration */}
      <Row gutter={[14, 14]}>
        <Col xs={24} lg={12}>
          <AppCard
            title="Organization Profile & Configuration"
            extra={
              <Button size="small" icon={<Building2 size={13} />} onClick={() => navigate('/admin/setup/organization')}>
                Edit Settings
              </Button>
            }
          >
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, fontSize: 13 }}>
              <div>
                <div style={{ color: tokens.colors.textSecondary, fontSize: 11 }}>COMPANY NAME</div>
                <strong>{orgSettings?.companyName || 'Not Configured'}</strong>
              </div>
              <div>
                <div style={{ color: tokens.colors.textSecondary, fontSize: 11 }}>COMPANY CODE</div>
                <strong>{orgSettings?.companyCode || '—'}</strong>
              </div>
              <div>
                <div style={{ color: tokens.colors.textSecondary, fontSize: 11 }}>TIMEZONE</div>
                <strong>{orgSettings?.timeZone || '—'}</strong>
              </div>
              <div>
                <div style={{ color: tokens.colors.textSecondary, fontSize: 11 }}>FISCAL YEAR</div>
                <strong>{orgSettings?.fiscalYear || '—'}</strong>
              </div>
              <div>
                <div style={{ color: tokens.colors.textSecondary, fontSize: 11 }}>WORKING DAYS</div>
                <strong>{orgSettings?.workingDays || '—'}</strong>
              </div>
              <div>
                <div style={{ color: tokens.colors.textSecondary, fontSize: 11 }}>OFFICE HOURS</div>
                <strong>{orgSettings?.officeStartTime || '09:00'} – {orgSettings?.officeEndTime || '18:00'}</strong>
              </div>
            </div>
          </AppCard>
        </Col>

        <Col xs={24} lg={12}>
          <AppCard title="Governance & Master Data Controls">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
              <Button block icon={<Users size={14} />} onClick={() => navigate('/admin/users')}>
                User Management
              </Button>
              <Button block icon={<ShieldCheck size={14} />} onClick={() => navigate('/admin/roles')}>
                Role Permissions
              </Button>
              <Button block icon={<Database size={14} />} onClick={() => navigate('/admin/master-data')}>
                Master Data Registry
              </Button>
              <Button block icon={<Coins size={14} />} onClick={() => navigate('/admin/currencies')}>
                Currency Rates
              </Button>
              <Button block icon={<CheckCircle2 size={14} />} onClick={() => navigate('/workflow')}>
                Workflow Inbox ({pendingWorkflows.length})
              </Button>
              <Button block icon={<Shield size={14} />} onClick={() => navigate('/admin/audit')}>
                Security Audit Logs
              </Button>
            </div>
          </AppCard>
        </Col>
      </Row>

      {/* Recent Audit Trail */}
      <AppCard
        title="Recent Security & System Audit Events"
        subtitle="Filterable audit log across all ERP modules"
        extra={
          <Button size="small" onClick={() => navigate('/admin/audit')}>
            View Full Audit Trail
          </Button>
        }
      >
        <AppTable
          columns={auditColumns}
          data={filteredAuditLogs}
          loading={loading}
          pageSize={10}
          searchPlaceholder="Search module, action, actor, description..."
          emptyMessage="No recent audit logs available."
          filters={
            <Space wrap>
              <Select
                size="small"
                style={{ width: 150 }}
                value={auditModuleFilter}
                onChange={setAuditModuleFilter}
                options={[
                  { value: 'ALL', label: 'All Modules' },
                  ...Array.from(new Set(auditLogs.map(l => l.moduleName).filter(Boolean))).map(m => ({ value: m, label: m }))
                ]}
              />
              <Select
                size="small"
                style={{ width: 130 }}
                value={auditStatusFilter}
                onChange={setAuditStatusFilter}
                options={[
                  { value: 'ALL', label: 'All Statuses' },
                  { value: 'SUCCESS', label: 'SUCCESS' },
                  { value: 'FAILED', label: 'FAILED' },
                ]}
              />
            </Space>
          }
        />
      </AppCard>
    </div>
  )
}
