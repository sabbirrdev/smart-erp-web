import React, { useMemo } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import type { EChartsOption } from 'echarts'
import { Button, Col, Form, Input, InputNumber, Popconfirm, Row, Select, Space, Tabs } from 'antd'
import { ArrowRightLeft, DollarSign, HardDrive, Pencil, Plus, RefreshCw, Trash2, TrendingDown } from 'lucide-react'
import {
  AppCard,
  AppChart,
  AppDrawer,
  AppKpiCard,
  AppModal,
  AppPageHeader,
  AppStatusBadge,
  AppTable,
  Money,
  formatDate,
  useCurrency,
  useTheme,
} from '../../../design-system'
import { useAuth } from '../../../platform/useAuth'
import { useRelationalDb } from '../../../platform/useRelationalDb'
import type { AssetDepreciationSchedule, AssetTransferLog, FixedAsset } from '../../../services/api'
import { useFixedAssetViewModel } from '../viewModel/useFixedAssetViewModel'

export const FixedAssetView: React.FC = () => {
  const { tokens } = useTheme()
  const { activeCurrency, formatMoney } = useCurrency()
  const { can } = useAuth()
  const db = useRelationalDb()
  const vm = useFixedAssetViewModel()

  const departmentOptions = useMemo(
    () => db.departments.map((d) => ({ value: d.name, label: `${d.name} (${d.code})` })),
    [db.departments]
  )

  const assetCategoryOptions = useMemo(() => {
    const dbCats = db.getOptionsByType('ASSET_CATEGORY')
    if (dbCats.length > 0) return dbCats.map((o) => ({ value: o.code, label: o.name }))
    return [
      { value: 'Machinery', label: 'Machinery' },
      { value: 'IT Equipment', label: 'IT Equipment' },
      { value: 'Vehicles', label: 'Vehicles' },
      { value: 'Furniture', label: 'Furniture' },
    ]
  }, [db.masterOptions])

  const canInsert = can.insert('/assets')
  const canEdit = can.edit('/assets')
  const canDelete = can.delete('/assets')

  const assetColumns = useMemo<ColumnDef<FixedAsset, unknown>[]>(
    () => [
      { accessorKey: 'assetCode', header: 'Asset Code', cell: ({ row }) => <code>{row.original.assetCode}</code> },
      {
        accessorKey: 'name',
        header: 'Asset Name',
        cell: ({ row }) => (
          <div>
            <div style={{ fontWeight: 500 }}>{row.original.name}</div>
            <div style={{ fontSize: 12, color: tokens.colors.textSecondary }}>
              {row.original.category} · {row.original.location || 'HQ'}
            </div>
          </div>
        ),
      },
      { accessorKey: 'department', header: 'Department', cell: ({ row }) => row.original.department || '—' },
      {
        accessorKey: 'purchaseCost',
        header: 'Purchase Cost',
        cell: ({ row }) => <Money amount={Number(row.original.purchaseCost || 0)} from="USD" />,
      },
      {
        accessorKey: 'currentNetBookValue',
        header: 'Net Book Value',
        cell: ({ row }) => <strong><Money amount={Number(row.original.currentNetBookValue || 0)} from="USD" /></strong>,
      },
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
          <Space size="small">
            {canEdit && (
              <>
                <Button size="small" icon={<Pencil size={13} />} onClick={() => vm.openAssetDrawer(row.original)} />
                <Button size="small" icon={<TrendingDown size={13} />} onClick={() => vm.runDepreciation(row.original)} title="Run Depreciation" />
                <Button size="small" icon={<ArrowRightLeft size={13} />} onClick={() => vm.openTransferModal(row.original)} title="Transfer Asset" />
              </>
            )}
            {canDelete && row.original.id && (
              <Popconfirm title="Deactivate this asset?" onConfirm={() => vm.deleteAsset(row.original.id!)}>
                <Button size="small" danger icon={<Trash2 size={13} />} />
              </Popconfirm>
            )}
          </Space>
        ),
      },
    ],
    [tokens, canEdit, canDelete, vm]
  )

  const deprColumns = useMemo<ColumnDef<AssetDepreciationSchedule, unknown>[]>(
    () => [
      { accessorKey: 'periodName', header: 'Period' },
      { accessorKey: 'assetCode', header: 'Asset Code' },
      { accessorKey: 'depreciationAmount', header: 'Depreciation', cell: ({ row }) => <Money amount={Number(row.original.depreciationAmount || 0)} from="USD" /> },
      { accessorKey: 'remainingBookValue', header: 'Remaining NBV', cell: ({ row }) => <Money amount={Number(row.original.remainingBookValue || 0)} from="USD" /> },
    ],
    []
  )

  const transferColumns = useMemo<ColumnDef<AssetTransferLog, unknown>[]>(
    () => [
      { accessorKey: 'transferDate', header: 'Date', cell: ({ row }) => formatDate(row.original.transferDate) },
      { accessorKey: 'assetCode', header: 'Asset' },
      { accessorKey: 'fromLocation', header: 'From' },
      { accessorKey: 'toLocation', header: 'To' },
      { accessorKey: 'toDepartment', header: 'New Dept' },
      { accessorKey: 'toCustodian', header: 'Custodian' },
    ],
    []
  )

  const chartOption = useMemo<EChartsOption>(() => {
    const byCat: Record<string, number> = {}
    vm.assets.forEach((a) => {
      const cat = a.category || 'Other'
      byCat[cat] = (byCat[cat] || 0) + Number(a.currentNetBookValue || 0)
    })
    return {
      tooltip: { trigger: 'item' },
      legend: { bottom: 0 },
      series: [
        {
          name: 'Net Book Value',
          type: 'pie',
          radius: ['46%', '72%'],
          center: ['50%', '43%'],
          data: Object.entries(byCat).map(([name, value]) => ({ name, value })),
        },
      ],
    }
  }, [vm.assets])

  return (
    <div className="page-stack">
      <AppPageHeader
        title="Fixed Asset Management & Depreciation"
        subtitle="Track acquisition cost, straight-line depreciation, transfers, and asset lifecycle"
        breadcrumbs={[{ title: 'Finance & Governance' }, { title: 'Fixed Assets' }]}
        actions={
          <Space wrap>
            <Button icon={<RefreshCw size={14} />} loading={vm.loading} onClick={vm.loadData}>
              Refresh
            </Button>
            {canInsert && (
              <Button type="primary" icon={<Plus size={14} />} onClick={() => vm.openAssetDrawer()}>
                Register Asset
              </Button>
            )}
          </Space>
        }
      />

      <Row gutter={[12, 12]}>
        <Col xs={24} sm={12} md={6}>
          <AppKpiCard label="Active Assets" value={vm.stats.activeCount} icon={<HardDrive size={16} />} />
        </Col>
        <Col xs={24} sm={12} md={6}>
          <AppKpiCard label="Total Purchase Cost" value={formatMoney(vm.stats.totalCost, 'USD')} icon={<DollarSign size={16} />} />
        </Col>
        <Col xs={24} sm={12} md={6}>
          <AppKpiCard label="Accumulated Depreciation" value={formatMoney(vm.stats.totalDepr, 'USD')} deltaTone="warning" icon={<TrendingDown size={16} />} accentColor={tokens.colors.warning} />
        </Col>
        <Col xs={24} sm={12} md={6}>
          <AppKpiCard label="Net Book Value" value={formatMoney(vm.stats.totalNBV, 'USD')} deltaTone="success" icon={<DollarSign size={16} />} accentColor={tokens.colors.success} />
        </Col>
      </Row>

      <AppChart
        title="Net Book Value by Asset Category"
        option={chartOption}
        height={220}
        loading={vm.loading}
        empty={vm.assets.length === 0}
        exportFileName="fixed-assets-nbv"
      />

      <AppCard>
        <Tabs
          defaultActiveKey="assets"
          items={[
            {
              key: 'assets',
              label: `Asset Registry (${vm.filteredAssets.length})`,
              children: (
                <AppTable
                  columns={assetColumns}
                  data={vm.filteredAssets}
                  loading={vm.loading}
                  searchValue={vm.search}
                  onSearchChange={vm.setSearch}
                  searchPlaceholder="Search asset code, name, location..."
                  filters={
                    <Select
                      value={vm.statusFilter}
                      onChange={vm.setStatusFilter}
                      style={{ width: 160 }}
                      options={[
                        { value: 'ALL', label: 'All Statuses' },
                        { value: 'Active', label: 'Active' },
                        { value: 'Under Maintenance', label: 'Under Maintenance' },
                        { value: 'Disposed', label: 'Disposed' },
                      ]}
                    />
                  }
                />
              ),
            },
            {
              key: 'depreciation',
              label: `Depreciation Schedules (${vm.depreciations.length})`,
              children: <AppTable columns={deprColumns} data={vm.depreciations} loading={vm.loading} />,
            },
            {
              key: 'transfers',
              label: `Transfer Logs (${vm.transfers.length})`,
              children: <AppTable columns={transferColumns} data={vm.transfers} loading={vm.loading} />,
            },
          ]}
        />
      </AppCard>

      <AppDrawer
        open={vm.assetDrawerOpen}
        onClose={() => vm.setAssetDrawerOpen(false)}
        title={vm.editingAsset ? 'Edit Fixed Asset' : 'Register Fixed Asset'}
        footer={
          <Space style={{ justifyContent: 'flex-end', width: '100%' }}>
            <Button onClick={() => vm.setAssetDrawerOpen(false)}>Cancel</Button>
            <Button type="primary" onClick={vm.saveAsset}>Save Asset</Button>
          </Space>
        }
      >
        <Form form={vm.assetForm} layout="vertical">
          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item name="assetCode" label="Asset Code" rules={[{ required: true }]}>
                <Input placeholder="FA-2026-001" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="category" label="Category" rules={[{ required: true }]}>
                <Select showSearch optionFilterProp="label" placeholder="Select asset category" options={assetCategoryOptions} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="name" label="Asset Name" rules={[{ required: true }]}>
            <Input placeholder="e.g. Juki DDL-8700 Sewing Machine" />
          </Form.Item>
          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item name="purchaseCost" label={`Purchase Cost (${activeCurrency.code})`} rules={[{ required: true }]}>
                <InputNumber min={0} prefix={activeCurrency.symbol} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="usefulLifeMonths" label="Useful Life (Months)">
                <InputNumber min={1} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item name="department" label="Department" rules={[{ required: true }]}>
                <Select showSearch optionFilterProp="label" placeholder="Select department" options={departmentOptions} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="location" label="Location">
                <Input placeholder="Factory Floor / HQ" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="status" label="Status">
            <Select
              options={[
                { value: 'Active', label: 'Active' },
                { value: 'Under Maintenance', label: 'Under Maintenance' },
                { value: 'Disposed', label: 'Disposed' },
              ]}
            />
          </Form.Item>
        </Form>
      </AppDrawer>

      <AppModal
        open={vm.transferModalOpen}
        onCancel={() => vm.setTransferModalOpen(false)}
        title={`Transfer Asset · ${vm.transferringAsset?.assetCode || ''}`}
        onOk={vm.submitTransfer}
      >
        <Form form={vm.transferForm} layout="vertical">
          <Form.Item name="toLocation" label="New Location" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="toDepartment" label="New Department" rules={[{ required: true }]}>
            <Select showSearch optionFilterProp="label" placeholder="Select department" options={departmentOptions} />
          </Form.Item>
          <Form.Item name="toCustodian" label="New Custodian">
            <Input />
          </Form.Item>
          <Form.Item name="reason" label="Reason">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </AppModal>
    </div>
  )
}
