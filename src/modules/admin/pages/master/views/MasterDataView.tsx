import React, { useMemo } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { Button, Form, Input, InputNumber, Popconfirm, Select, Space, Tabs, Tag } from 'antd'
import { Building2, Edit3, Factory, Layers, PackageCheck, Plus, Ruler, Shirt, Trash2, Truck } from 'lucide-react'
import {
  AppCard,
  AppDrawer,
  AppKpiCard,
  AppPageHeader,
  AppTable,
  Money,
  useTheme,
} from '../../../../../design-system'
import type {
  BuyerEntity,
  DepartmentEntity,
  FactoryEntity,
  MasterOptionEntity,
  PortEntity,
  ShippingLineEntity,
  StyleEntity,
  SupplierEntity,
} from '../../../../../platform/relationalStore'
import { useMasterDataViewModel, type MasterTab } from '../viewModel/useMasterDataViewModel'

const TAB_LABELS: Record<MasterTab, string> = {
  productCategories: 'Product Category',
  productUnits: 'Product Unit',
  assetCategories: 'Fixed Asset Category',
  incomeExpenseCategories: 'Income / Expense Category',
  targetProductCategories: 'Target Product Category',
  dropdownOptions: 'Dropdown Option',
  buyers: 'Buyer',
  styles: 'Style',
  factories: 'Factory',
  suppliers: 'Supplier',
  departments: 'Department',
  ports: 'Port',
  shippingLines: 'Shipping Line',
}

export const MasterDataView: React.FC = () => {
  const { tokens } = useTheme()
  const vm = useMasterDataViewModel()

  const buildOptionCols = (tab: MasterTab, showType = false): ColumnDef<MasterOptionEntity, unknown>[] => [
    ...(showType
      ? [
          {
            accessorKey: 'optionType',
            header: 'Dropdown Group',
            cell: ({ row }) => <Tag color="blue">{row.original.optionType}</Tag>,
          } as ColumnDef<MasterOptionEntity, unknown>,
        ]
      : []),
    { accessorKey: 'code', header: 'Code / Value', cell: ({ row }) => <code>{row.original.code}</code> },
    { accessorKey: 'name', header: 'Display Name' },
    { accessorKey: 'description', header: 'Description', cell: ({ row }) => row.original.description || '—' },
    { accessorKey: 'sortOrder', header: 'Order', cell: ({ row }) => row.original.sortOrder ?? 0 },
    {
      id: 'actions',
      header: 'Actions',
      enableSorting: false,
      cell: ({ row }) => (
        <Space size={6}>
          <Button size="small" icon={<Edit3 size={13} />} onClick={() => vm.openEditOptionDrawer(row.original)} />
          <Popconfirm
            title={`Delete ${row.original.name}?`}
            onConfirm={() => vm.handleDelete(tab, row.original.id, row.original.name)}
          >
            <Button size="small" danger icon={<Trash2 size={13} />} />
          </Popconfirm>
        </Space>
      ),
    },
  ]

  const categoryCols = useMemo(() => buildOptionCols('productCategories', false), [vm])
  const unitCols = useMemo(() => buildOptionCols('productUnits', false), [vm])
  const assetCatCols = useMemo(() => buildOptionCols('assetCategories', false), [vm])
  const incomeExpenseCatCols = useMemo(
    () => [
      {
        accessorKey: 'optionType',
        header: 'Flow Type',
        cell: ({ row }: { row: { original: MasterOptionEntity } }) =>
          row.original.optionType === 'INCOME_CATEGORY' ? (
            <Tag color="green">IN (Income)</Tag>
          ) : (
            <Tag color="volcano">OUT (Expense)</Tag>
          ),
      } as ColumnDef<MasterOptionEntity, unknown>,
      ...buildOptionCols('incomeExpenseCategories', false),
    ],
    [vm]
  )
  const targetProdCatCols = useMemo(() => buildOptionCols('targetProductCategories', false), [vm])

  const buyerCols = useMemo<ColumnDef<BuyerEntity, unknown>[]>(
    () => [
      { accessorKey: 'code', header: 'Code', cell: ({ row }) => <code>{row.original.code}</code> },
      { accessorKey: 'name', header: 'Buyer Name' },
      { accessorKey: 'country', header: 'Country' },
      { accessorKey: 'contactPerson', header: 'Contact' },
      { accessorKey: 'paymentTerms', header: 'Terms' },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) => (
          <Space size={6}>
            <Button size="small" icon={<Edit3 size={13} />} onClick={() => vm.openEditRecordDrawer(row.original as unknown as Record<string, unknown>)} />
            <Popconfirm title="Delete buyer?" onConfirm={() => vm.handleDelete('buyers', row.original.id, row.original.name)}>
              <Button size="small" danger icon={<Trash2 size={13} />} />
            </Popconfirm>
          </Space>
        ),
      },
    ],
    [vm]
  )

  const styleCols = useMemo<ColumnDef<StyleEntity, unknown>[]>(
    () => [
      { accessorKey: 'styleNo', header: 'Style No', cell: ({ row }) => <code>{row.original.styleNo}</code> },
      { accessorKey: 'name', header: 'Style Name' },
      { accessorKey: 'season', header: 'Season' },
      { accessorKey: 'fabricSpec', header: 'Fabric' },
      { accessorKey: 'targetFob', header: 'Target FOB', cell: ({ row }) => <Money amount={row.original.targetFob} from={row.original.currency || 'USD'} /> },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) => (
          <Space size={6}>
            <Button size="small" icon={<Edit3 size={13} />} onClick={() => vm.openEditRecordDrawer(row.original as unknown as Record<string, unknown>)} />
            <Popconfirm title="Delete style?" onConfirm={() => vm.handleDelete('styles', row.original.id, row.original.name)}>
              <Button size="small" danger icon={<Trash2 size={13} />} />
            </Popconfirm>
          </Space>
        ),
      },
    ],
    [vm]
  )

  const factoryCols = useMemo<ColumnDef<FactoryEntity, unknown>[]>(
    () => [
      { accessorKey: 'code', header: 'Code', cell: ({ row }) => <code>{row.original.code}</code> },
      { accessorKey: 'name', header: 'Factory Name' },
      { accessorKey: 'location', header: 'Location' },
      { accessorKey: 'totalLines', header: 'Lines' },
      { accessorKey: 'efficiencyRate', header: 'Efficiency %', cell: ({ row }) => `${row.original.efficiencyRate}%` },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) => (
          <Space size={6}>
            <Button size="small" icon={<Edit3 size={13} />} onClick={() => vm.openEditRecordDrawer(row.original as unknown as Record<string, unknown>)} />
            <Popconfirm title="Delete factory?" onConfirm={() => vm.handleDelete('factories', row.original.id, row.original.name)}>
              <Button size="small" danger icon={<Trash2 size={13} />} />
            </Popconfirm>
          </Space>
        ),
      },
    ],
    [vm]
  )

  const supplierCols = useMemo<ColumnDef<SupplierEntity, unknown>[]>(
    () => [
      { accessorKey: 'code', header: 'Code', cell: ({ row }) => <code>{row.original.code}</code> },
      { accessorKey: 'name', header: 'Supplier Name' },
      { accessorKey: 'category', header: 'Category' },
      { accessorKey: 'country', header: 'Country' },
      { accessorKey: 'defaultLeadDays', header: 'Lead Days' },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) => (
          <Space size={6}>
            <Button size="small" icon={<Edit3 size={13} />} onClick={() => vm.openEditRecordDrawer(row.original as unknown as Record<string, unknown>)} />
            <Popconfirm title="Delete supplier?" onConfirm={() => vm.handleDelete('suppliers', row.original.id, row.original.name)}>
              <Button size="small" danger icon={<Trash2 size={13} />} />
            </Popconfirm>
          </Space>
        ),
      },
    ],
    [vm]
  )

  const deptCols = useMemo<ColumnDef<DepartmentEntity, unknown>[]>(
    () => [
      { accessorKey: 'code', header: 'Code', cell: ({ row }) => <code>{row.original.code}</code> },
      { accessorKey: 'name', header: 'Department Name' },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) => (
          <Space size={6}>
            <Button size="small" icon={<Edit3 size={13} />} onClick={() => vm.openEditRecordDrawer(row.original as unknown as Record<string, unknown>)} />
            <Popconfirm title="Delete department?" onConfirm={() => vm.handleDelete('departments', row.original.id, row.original.name)}>
              <Button size="small" danger icon={<Trash2 size={13} />} />
            </Popconfirm>
          </Space>
        ),
      },
    ],
    [vm]
  )

  const portCols = useMemo<ColumnDef<PortEntity, unknown>[]>(
    () => [
      { accessorKey: 'code', header: 'Code', cell: ({ row }) => <code>{row.original.code}</code> },
      { accessorKey: 'name', header: 'Port Name' },
      { accessorKey: 'country', header: 'Country' },
      { accessorKey: 'type', header: 'Type' },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) => (
          <Space size={6}>
            <Button size="small" icon={<Edit3 size={13} />} onClick={() => vm.openEditRecordDrawer(row.original as unknown as Record<string, unknown>)} />
            <Popconfirm title="Delete port?" onConfirm={() => vm.handleDelete('ports', row.original.id, row.original.name)}>
              <Button size="small" danger icon={<Trash2 size={13} />} />
            </Popconfirm>
          </Space>
        ),
      },
    ],
    [vm]
  )

  const shippingCols = useMemo<ColumnDef<ShippingLineEntity, unknown>[]>(
    () => [
      { accessorKey: 'code', header: 'Code', cell: ({ row }) => <code>{row.original.code}</code> },
      { accessorKey: 'name', header: 'Carrier Name' },
      { accessorKey: 'type', header: 'Type' },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) => (
          <Space size={6}>
            <Button size="small" icon={<Edit3 size={13} />} onClick={() => vm.openEditRecordDrawer(row.original as unknown as Record<string, unknown>)} />
            <Popconfirm title="Delete shipping line?" onConfirm={() => vm.handleDelete('shippingLines', row.original.id, row.original.name)}>
              <Button size="small" danger icon={<Trash2 size={13} />} />
            </Popconfirm>
          </Space>
        ),
      },
    ],
    [vm]
  )

  const paymentTermOptions = vm.getOptionsByType('PAYMENT_TERM').map((o) => ({ value: o.code, label: o.name }))
  const seasonOptions = vm.getOptionsByType('SEASON').map((o) => ({ value: o.code, label: o.name }))
  const supplierCatOptions = vm.getOptionsByType('SUPPLIER_CATEGORY').map((o) => ({ value: o.code, label: o.name }))
  const portTypeOptions = vm.getOptionsByType('PORT_TYPE').map((o) => ({ value: o.code, label: o.name }))
  const shippingTypeOptions = vm.getOptionsByType('SHIPPING_LINE_TYPE').map((o) => ({ value: o.code, label: o.name }))

  return (
    <div className="page-stack">
      <AppPageHeader
        title="Master Data Registry"
        subtitle="Manage product categories, units, configurable dropdown values, departments, buyers, styles, factories, suppliers, and logistics masters"
        breadcrumbs={[{ title: 'Administration' }, { title: 'Master Data' }]}
        actions={
          vm.canAdd ? (
            <Button type="primary" icon={<Plus size={14} />} onClick={vm.openCreateDrawer}>
              Add {TAB_LABELS[vm.activeTab]}
            </Button>
          ) : undefined
        }
      />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
        <AppKpiCard label="Product Categories" value={vm.productCategories.length} icon={<PackageCheck size={15} />} accentColor={tokens.colors.primaryNavy} />
        <AppKpiCard label="Product Units" value={vm.productUnits.length} icon={<Ruler size={15} />} accentColor={tokens.colors.accentTeal} />
        <AppKpiCard label="Departments" value={vm.departments.length} icon={<Layers size={15} />} />
        <AppKpiCard label="Buyers" value={vm.buyers.length} icon={<Building2 size={15} />} />
        <AppKpiCard label="Styles" value={vm.styles.length} icon={<Shirt size={15} />} />
        <AppKpiCard label="Factories" value={vm.factories.length} icon={<Factory size={15} />} />
        <AppKpiCard label="Suppliers" value={vm.suppliers.length} icon={<Truck size={15} />} />
      </div>

      <AppCard styles={{ body: { padding: '12px 20px 20px' } }}>
        <Tabs
          activeKey={vm.activeTab}
          onChange={(k) => vm.setActiveTab(k as MasterTab)}
          items={[
            {
              key: 'productCategories',
              label: `Product Categories (${vm.productCategories.length})`,
              children: <AppTable columns={categoryCols} data={vm.filteredProductCategories} searchValue={vm.search} onSearchChange={vm.setSearch} searchPlaceholder="Search product categories..." />,
            },
            {
              key: 'productUnits',
              label: `Product Units (${vm.productUnits.length})`,
              children: <AppTable columns={unitCols} data={vm.filteredProductUnits} searchValue={vm.search} onSearchChange={vm.setSearch} searchPlaceholder="Search product units..." />,
            },
            {
              key: 'assetCategories',
              label: `Fixed Asset Categories (${vm.assetCategories.length})`,
              children: <AppTable columns={assetCatCols} data={vm.filteredAssetCategories} searchValue={vm.search} onSearchChange={vm.setSearch} searchPlaceholder="Search fixed asset categories..." />,
            },
            {
              key: 'incomeExpenseCategories',
              label: `Income / Expense Categories (${vm.incomeExpenseCategories.length})`,
              children: <AppTable columns={incomeExpenseCatCols} data={vm.filteredIncomeExpenseCategories} searchValue={vm.search} onSearchChange={vm.setSearch} searchPlaceholder="Search income / expense categories..." />,
            },
            {
              key: 'targetProductCategories',
              label: `Target Product Categories (${vm.targetProductCategories.length})`,
              children: <AppTable columns={targetProdCatCols} data={vm.filteredTargetProductCategories} searchValue={vm.search} onSearchChange={vm.setSearch} searchPlaceholder="Search target product categories..." />,
            },
            {
              key: 'buyers',
              label: `Buyers (${vm.buyers.length})`,
              children: <AppTable columns={buyerCols} data={vm.filteredBuyers} searchValue={vm.search} onSearchChange={vm.setSearch} />,
            },
            {
              key: 'styles',
              label: `Styles (${vm.styles.length})`,
              children: <AppTable columns={styleCols} data={vm.filteredStyles} searchValue={vm.search} onSearchChange={vm.setSearch} />,
            },
            {
              key: 'factories',
              label: `Factories (${vm.factories.length})`,
              children: <AppTable columns={factoryCols} data={vm.filteredFactories} searchValue={vm.search} onSearchChange={vm.setSearch} />,
            },
            {
              key: 'suppliers',
              label: `Suppliers (${vm.suppliers.length})`,
              children: <AppTable columns={supplierCols} data={vm.filteredSuppliers} searchValue={vm.search} onSearchChange={vm.setSearch} />,
            },
            {
              key: 'departments',
              label: `Departments (${vm.departments.length})`,
              children: <AppTable columns={deptCols} data={vm.filteredDepartments} searchValue={vm.search} onSearchChange={vm.setSearch} />,
            },
            {
              key: 'ports',
              label: `Ports (${vm.ports.length})`,
              children: <AppTable columns={portCols} data={vm.ports} />,
            },
            {
              key: 'shippingLines',
              label: `Shipping Lines (${vm.shippingLines.length})`,
              children: <AppTable columns={shippingCols} data={vm.shippingLines} />,
            },
          ]}
        />
      </AppCard>

      <AppDrawer
        open={vm.drawerOpen}
        onClose={() => vm.setDrawerOpen(false)}
        title={vm.editingOption || vm.editingRecord ? `Edit ${TAB_LABELS[vm.activeTab]}` : `Add New ${TAB_LABELS[vm.activeTab]}`}
        footer={
          <Space style={{ justifyContent: 'flex-end', width: '100%' }}>
            <Button onClick={() => vm.setDrawerOpen(false)}>Cancel</Button>
            <Button type="primary" onClick={vm.handleSave}>Save</Button>
          </Space>
        }
      >
        <Form form={vm.form} layout="vertical">
          {(vm.activeTab === 'productCategories' ||
            vm.activeTab === 'productUnits' ||
            vm.activeTab === 'assetCategories' ||
            vm.activeTab === 'incomeExpenseCategories' ||
            vm.activeTab === 'targetProductCategories' ||
            vm.activeTab === 'dropdownOptions') && (
            <>
              {vm.activeTab === 'incomeExpenseCategories' && (
                <Form.Item name="optionType" label="Transaction Flow *" rules={[{ required: true }]}>
                  <Select
                    disabled={!!vm.editingOption}
                    options={[
                      { value: 'EXPENSE_CATEGORY', label: 'OUT (Expense / Cost / Payment)' },
                      { value: 'INCOME_CATEGORY', label: 'IN (Income / Buyer Payment)' },
                    ]}
                  />
                </Form.Item>
              )}
              {vm.activeTab === 'dropdownOptions' && (
                <Form.Item name="optionType" label="Dropdown Group" rules={[{ required: true }]}>
                  <Select
                    showSearch
                    optionFilterProp="label"
                    options={vm.availableOptionTypes}
                    disabled={!!vm.editingOption}
                  />
                </Form.Item>
              )}
              <Form.Item name="code" label="Code / Stored Value" rules={[{ required: true }]}>
                <Input placeholder={vm.activeTab === 'productUnits' ? 'e.g. PCS, KG, MTR' : 'e.g. Fabric, Trims'} />
              </Form.Item>
              <Form.Item name="name" label="Display Label" rules={[{ required: true }]}>
                <Input placeholder="Label shown in dropdowns" />
              </Form.Item>
              <Form.Item name="description" label="Description">
                <Input.TextArea rows={2} placeholder="Optional notes" />
              </Form.Item>
              <Form.Item name="sortOrder" label="Sort Order" initialValue={0}>
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
            </>
          )}
          {vm.activeTab === 'departments' && (
            <>
              <Form.Item name="code" label="Department Code" rules={[{ required: true }]}>
                <Input placeholder="e.g. ENG, QA, HR" />
              </Form.Item>
              <Form.Item name="name" label="Department Name" rules={[{ required: true }]}>
                <Input placeholder="e.g. Quality Assurance" />
              </Form.Item>
            </>
          )}
          {vm.activeTab === 'buyers' && (
            <>
              <Form.Item name="code" label="Buyer Code" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
              <Form.Item name="name" label="Buyer Name" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
              <Form.Item name="country" label="Country" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
              <Form.Item name="contactPerson" label="Contact Person">
                <Input />
              </Form.Item>
              <Form.Item name="paymentTerms" label="Payment Terms">
                <Select showSearch allowClear options={paymentTermOptions} placeholder="Select payment term" />
              </Form.Item>
            </>
          )}
          {vm.activeTab === 'styles' && (
            <>
              <Form.Item name="styleNo" label="Style No" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
              <Form.Item name="name" label="Style Name" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
              <Form.Item name="buyerId" label="Buyer" rules={[{ required: true }]}>
                <Select options={vm.buyers.map((b) => ({ value: b.id, label: b.name }))} />
              </Form.Item>
              <Form.Item name="season" label="Season">
                <Select showSearch allowClear options={seasonOptions} placeholder="Select season" />
              </Form.Item>
              <Form.Item name="targetFob" label="Target FOB">
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
            </>
          )}
          {vm.activeTab === 'factories' && (
            <>
              <Form.Item name="code" label="Factory Code" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
              <Form.Item name="name" label="Factory Name" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
              <Form.Item name="location" label="Location" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
              <Form.Item name="totalLines" label="Total Lines">
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
            </>
          )}
          {vm.activeTab === 'suppliers' && (
            <>
              <Form.Item name="code" label="Supplier Code" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
              <Form.Item name="name" label="Supplier Name" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
              <Form.Item name="category" label="Category">
                <Select showSearch allowClear options={supplierCatOptions} placeholder="Select supplier category" />
              </Form.Item>
              <Form.Item name="country" label="Country">
                <Input />
              </Form.Item>
            </>
          )}
          {vm.activeTab === 'ports' && (
            <>
              <Form.Item name="code" label="Port Code" rules={[{ required: true }]}>
                <Input placeholder="e.g. CGP, DAC" />
              </Form.Item>
              <Form.Item name="name" label="Port Name" rules={[{ required: true }]}>
                <Input placeholder="e.g. Chattogram Sea Port" />
              </Form.Item>
              <Form.Item name="country" label="Country">
                <Input />
              </Form.Item>
              <Form.Item name="type" label="Port Type">
                <Select options={portTypeOptions} />
              </Form.Item>
            </>
          )}
          {vm.activeTab === 'shippingLines' && (
            <>
              <Form.Item name="code" label="Carrier Code" rules={[{ required: true }]}>
                <Input placeholder="e.g. MAERSK, MSC" />
              </Form.Item>
              <Form.Item name="name" label="Carrier Name" rules={[{ required: true }]}>
                <Input placeholder="e.g. Maersk Line" />
              </Form.Item>
              <Form.Item name="type" label="Carrier Type">
                <Select options={shippingTypeOptions} />
              </Form.Item>
            </>
          )}
        </Form>
      </AppDrawer>
    </div>
  )
}
