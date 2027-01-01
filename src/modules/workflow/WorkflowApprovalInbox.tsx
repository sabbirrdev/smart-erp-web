import { useState, useEffect, useMemo, useCallback } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { App as AntdApp, Button, Form, Input, InputNumber, Space, Tabs, Timeline } from 'antd'
import {
  CheckCircle2,
  Clock,
  Layers,
  Plus,
  RefreshCw,
  RotateCcw,
  Settings,
  XCircle,
} from 'lucide-react'
import {
  AppCard,
  AppDrawer,
  AppKpiCard,
  AppModal,
  AppPageHeader,
  AppStatusBadge,
  AppTable,
  formatDateTime,
  useTheme,
} from '../../design-system'
import {
  workflowApi,
  WorkflowInstance,
  WorkflowApprovalLog,
  WorkflowDefinition,
} from '../../services/api'
import { useAuth } from '../../platform/useAuth'

export default function WorkflowApprovalInbox() {
  const { message } = AntdApp.useApp()
  const { tokens } = useTheme()
  const { can, currentUser } = useAuth()

  const [loading, setLoading] = useState(false)
  const [pendingItems, setPendingItems] = useState<WorkflowInstance[]>([])
  const [allInstances, setAllInstances] = useState<WorkflowInstance[]>([])
  const [definitions, setDefinitions] = useState<WorkflowDefinition[]>([])

  const [selectedInstance, setSelectedInstance] = useState<WorkflowInstance | null>(null)
  const [historyMap, setHistoryMap] = useState<Record<number, WorkflowApprovalLog[]>>({})
  const [decisionModal, setDecisionModal] = useState<{
    instance: WorkflowInstance
    action: 'APPROVE' | 'REJECT' | 'RETURN'
  } | null>(null)
  const [decisionComment, setDecisionComment] = useState('')

  const [defDrawerOpen, setDefDrawerOpen] = useState(false)
  const [defForm] = Form.useForm()

  const loadAll = useCallback(async () => {
    setLoading(true)
    try {
      const [pending, all, defs] = await Promise.all([
        workflowApi.getPending().catch(() => []),
        workflowApi.getAllInstances().catch(() => []),
        workflowApi.getDefinitions().catch(() => []),
      ])
      setPendingItems(pending || [])
      setAllInstances(all || [])
      setDefinitions(defs || [])
    } catch {
      message.error('Failed to load workflow data')
    } finally {
      setLoading(false)
    }
  }, [message])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  const loadHistory = async (instanceId: number) => {
    try {
      const logs = await workflowApi.getHistory(instanceId)
      setHistoryMap((prev) => ({ ...prev, [instanceId]: logs || [] }))
    } catch {
      // silent
    }
  }

  const handleSelectInstance = (inst: WorkflowInstance) => {
    setSelectedInstance(inst)
    if (inst.id && !historyMap[inst.id]) {
      loadHistory(inst.id)
    }
  }

  const handleDecision = async () => {
    if (!decisionModal) return
    const { instance, action } = decisionModal
    try {
      await workflowApi.processDecision(instance.id!, {
        action,
        comments: decisionComment,
        actorName: currentUser?.displayName || currentUser?.username || 'Authorized Reviewer',
        actorRole: instance.currentApproverRole || '',
      })
      message.success(
        `Document ${
          action === 'APPROVE' ? 'approved' : action === 'REJECT' ? 'rejected' : 'returned'
        }`
      )
      setDecisionModal(null)
      setDecisionComment('')
      loadAll()
    } catch (e: unknown) {
      message.error(e instanceof Error ? e.message : 'Action failed')
    }
  }

  const handleSaveDefinition = async () => {
    try {
      const vals = await defForm.validateFields()
      await workflowApi.saveDefinition(vals)
      message.success('Workflow definition saved')
      setDefDrawerOpen(false)
      defForm.resetFields()
      loadAll()
    } catch {
      // validation or API error
    }
  }

  const instanceColumns = useMemo<ColumnDef<WorkflowInstance, unknown>[]>(
    () => [
      {
        accessorKey: 'documentRef',
        header: 'Document Ref',
        cell: ({ row }) => <code>{row.original.documentRef}</code>,
      },
      { accessorKey: 'documentType', header: 'Module' },
      { accessorKey: 'initiatorName', header: 'Initiator' },
      {
        accessorKey: 'currentLevel',
        header: 'Stage',
        cell: ({ row }) =>
          `Level ${row.original.currentLevel || 1} / ${row.original.totalLevels || 1}`,
      },
      { accessorKey: 'currentApproverRole', header: 'Approver Role' },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => <AppStatusBadge status={row.original.status} />,
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) => (
          <Space size="small" onClick={(e) => e.stopPropagation()}>
            {row.original.status === 'PENDING' && can.approve('/workflow') && (
              <>
                <Button
                  size="small"
                  type="primary"
                  icon={<CheckCircle2 size={13} />}
                  onClick={() => setDecisionModal({ instance: row.original, action: 'APPROVE' })}
                >
                  Approve
                </Button>
                <Button
                  size="small"
                  icon={<RotateCcw size={13} />}
                  onClick={() => setDecisionModal({ instance: row.original, action: 'RETURN' })}
                >
                  Return
                </Button>
                <Button
                  size="small"
                  danger
                  icon={<XCircle size={13} />}
                  onClick={() => setDecisionModal({ instance: row.original, action: 'REJECT' })}
                >
                  Reject
                </Button>
              </>
            )}
          </Space>
        ),
      },
    ],
    [can]
  )

  const definitionColumns = useMemo<ColumnDef<WorkflowDefinition, unknown>[]>(
    () => [
      { accessorKey: 'moduleCode', header: 'Module Code', cell: ({ row }) => <code>{row.original.moduleCode}</code> },
      { accessorKey: 'name', header: 'Workflow Name' },
      { accessorKey: 'approvalLevels', header: 'Levels' },
      { accessorKey: 'level1Role', header: 'Level 1 Role' },
      { accessorKey: 'level2Role', header: 'Level 2 Role', cell: ({ row }) => row.original.level2Role || '—' },
      { accessorKey: 'autoEscalateDays', header: 'Auto-Escalate (Days)' },
    ],
    []
  )

  return (
    <div className="page-stack">
      <AppPageHeader
        title="Workflow & Document Approvals"
        subtitle="Multi-level governance inbox, escalation rules, and approval audit logs"
        breadcrumbs={[{ title: 'Finance & Governance' }, { title: 'Workflow Approvals' }]}
        actions={
          <Space>
            <Button icon={<RefreshCw size={14} />} loading={loading} onClick={loadAll}>
              Refresh
            </Button>
            {can.insert('/workflow') && (
              <Button type="primary" icon={<Plus size={14} />} onClick={() => setDefDrawerOpen(true)}>
                New Workflow Rule
              </Button>
            )}
          </Space>
        }
      />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
        <AppKpiCard
          label="Pending Approvals"
          value={pendingItems.length}
          deltaTone={pendingItems.length > 0 ? 'warning' : 'success'}
          icon={<Clock size={16} />}
          accentColor={tokens.colors.warning}
        />
        <AppKpiCard
          label="Total Workflow Instances"
          value={allInstances.length}
          icon={<Layers size={16} />}
        />
        <AppKpiCard
          label="Active Rule Definitions"
          value={definitions.length}
          icon={<Settings size={16} />}
          accentColor={tokens.colors.accentTeal}
        />
      </div>

      <AppCard>
        <Tabs
          defaultActiveKey="pending"
          items={[
            {
              key: 'pending',
              label: `Pending Inbox (${pendingItems.length})`,
              children: (
                <AppTable
                  columns={instanceColumns}
                  data={pendingItems}
                  loading={loading}
                  onRowClick={handleSelectInstance}
                  emptyMessage="No pending documents requiring your approval"
                />
              ),
            },
            {
              key: 'all',
              label: `All Instances (${allInstances.length})`,
              children: (
                <AppTable
                  columns={instanceColumns}
                  data={allInstances}
                  loading={loading}
                  onRowClick={handleSelectInstance}
                />
              ),
            },
            {
              key: 'definitions',
              label: `Workflow Rules (${definitions.length})`,
              children: (
                <AppTable
                  columns={definitionColumns}
                  data={definitions}
                  loading={loading}
                />
              ),
            },
          ]}
        />
      </AppCard>

      <AppDrawer
        open={Boolean(selectedInstance)}
        onClose={() => setSelectedInstance(null)}
        title={`Approval History · ${selectedInstance?.documentRef || ''}`}
        subtitle={selectedInstance?.documentType}
      >
        {selectedInstance && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <AppStatusBadge status={selectedInstance.status} />
            <Timeline
              items={(historyMap[selectedInstance.id!] || []).map((log) => ({
                color: log.action === 'APPROVE' ? 'green' : log.action === 'REJECT' ? 'red' : 'blue',
                children: (
                  <div>
                    <div style={{ fontWeight: 500 }}>
                      {log.action} · Level {log.actionLevel} ({log.actorName})
                    </div>
                    {log.comments && (
                      <div style={{ fontSize: 12.5, color: tokens.colors.textSecondary }}>{log.comments}</div>
                    )}
                    <div style={{ fontSize: 11.5, color: tokens.colors.textMuted }}>
                      {formatDateTime(log.actionTimestamp)}
                    </div>
                  </div>
                ),
              }))}
            />
          </div>
        )}
      </AppDrawer>

      <AppModal
        open={Boolean(decisionModal)}
        onCancel={() => setDecisionModal(null)}
        title={`${decisionModal?.action} Document · ${decisionModal?.instance.documentRef || ''}`}
        onOk={handleDecision}
        okText={`Confirm ${decisionModal?.action || ''}`}
      >
        <Form layout="vertical">
          <Form.Item label="Decision Comments">
            <Input.TextArea
              rows={3}
              value={decisionComment}
              onChange={(e) => setDecisionComment(e.target.value)}
              placeholder="Provide approval or rejection remarks"
            />
          </Form.Item>
        </Form>
      </AppModal>

      <AppDrawer
        open={defDrawerOpen}
        onClose={() => setDefDrawerOpen(false)}
        title="Create Workflow Definition"
        footer={
          <Space style={{ justifyContent: 'flex-end', width: '100%' }}>
            <Button onClick={() => setDefDrawerOpen(false)}>Cancel</Button>
            <Button type="primary" onClick={handleSaveDefinition}>
              Save Definition
            </Button>
          </Space>
        }
      >
        <Form form={defForm} layout="vertical" initialValues={{ approvalLevels: 1, autoEscalateDays: 3 }}>
          <Form.Item name="moduleCode" label="Module Code" rules={[{ required: true }]}>
            <Input placeholder="e.g. PURCHASE_ORDER, LEAVE, TASK" />
          </Form.Item>
          <Form.Item name="name" label="Workflow Name" rules={[{ required: true }]}>
            <Input placeholder="e.g. Purchase Order Approval" />
          </Form.Item>
          <Form.Item name="approvalLevels" label="Approval Levels">
            <InputNumber min={1} max={3} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="level1Role" label="Level 1 Approver Role" rules={[{ required: true }]}>
            <Input placeholder="e.g. ROLE_MANAGER" />
          </Form.Item>
          <Form.Item name="level2Role" label="Level 2 Approver Role">
            <Input placeholder="Optional" />
          </Form.Item>
          <Form.Item name="level3Role" label="Level 3 Approver Role">
            <Input placeholder="Optional" />
          </Form.Item>
          <Form.Item name="autoEscalateDays" label="Auto-Escalate (Days)">
            <InputNumber min={1} max={30} style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </AppDrawer>
    </div>
  )
}
