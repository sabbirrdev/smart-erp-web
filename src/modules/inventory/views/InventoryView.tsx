import React, { useMemo } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import type { EChartsOption } from 'echarts'
import { Button, Col, Form, Input, InputNumber, Popconfirm, Row, Select, Space, Tabs } from 'antd'
import { ArrowUpDown, Edit3, Package, Paperclip, Plus, RefreshCw, ScanLine, Trash2, Warehouse as WarehouseIcon } from 'lucide-react'
import {
  AppCard,
  AppChart,
  AppDrawer,
  AppFileAttachments,
  AppFileDrawer,
  AppKpiCard,
  AppPageHeader,
  AppStatusBadge,
  AppTable,
  BarcodeQrLabelModal,
  BarcodeScannerModal,
  Money,
  QrBadgeButton,
  formatDate,
  useCurrency,
  useTheme,
} from '../../../design-system'
import type { Product, StockLedger, Warehouse } from '../../../services/api'
import { useRelationalDb } from '../../../platform/useRelationalDb'
import { useInventoryViewModel } from '../viewModel/useInventoryViewModel'

export const InventoryView: React.FC = () => {
  const { tokens } = useTheme()
  const { activeCurrency } = useCurrency()
  const db = useRelationalDb()
  const vm = useInventoryViewModel()
  const [fileDrawer, setFileDrawer] = React.useState<{ entityType: string; entityId: string; title: string } | null>(null)
  const [scannerOpen, setScannerOpen] = React.useState(false)
  const [qrTarget, setQrTarget] = React.useState<{
    title: string
    batchNumber: string
    barcodeValue: string
    materialName?: string
    totalUnits?: number
  } | null>(null)

  const categoryOptions = useMemo(() => {
    const dbCats = db.getOptionsByType('PRODUCT_CATEGORY').map((o) => o.code)
    const defaults = dbCats.length > 0 ? dbCats : ['Fabric', 'Trims', 'Accessories', 'Yarn', 'Packaging', 'Raw Material', 'Finished Goods', 'Spare Parts', 'Consumables']
    const existing = vm.products.map((p) => p.category).filter(Boolean) as string[]
    return Array.from(new Set([...defaults, ...existing])).map((c) => ({ value: c, label: c }))
  }, [db.masterOptions, vm.products])

  const unitOptions = useMemo(() => {
    const dbUnits = db.getOptionsByType('PRODUCT_UNIT').map((o) => o.code)
    const defaults = dbUnits.length > 0 ? dbUnits : ['PCS', 'KG', 'YDS', 'MTR', 'ROLL', 'BOX', 'SET', 'DOZEN', 'CONE', 'LTR']
    const existing = vm.products.map((p) => p.unit).filter(Boolean) as string[]
    return Array.from(new Set([...defaults, ...existing])).map((u) => ({ value: u, label: u }))
  }, [db.masterOptions, vm.products])

  const warehouseTypeOptions = useMemo(() => {
    const dbTypes = db.getOptionsByType('WAREHOUSE_TYPE')
    if (dbTypes.length > 0) {
      return dbTypes.map((o) => ({ value: o.code, label: o.name }))
    }
    return [
      { value: 'GENERAL', label: 'General' },
      { value: 'RAW_MATERIAL', label: 'Raw Material' },
      { value: 'FINISHED_GOODS', label: 'Finished Goods' },
    ]
  }, [db.masterOptions])

  const stockColumns = useMemo<ColumnDef<StockLedger, unknown>[]>(
    () => [
      { accessorKey: 'productName', header: 'Product' },
      { accessorKey: 'warehouseName', header: 'Warehouse' },
      {
        accessorKey: 'currentBalance',
        header: 'Qty On Hand',
        cell: ({ row }) => (
          <strong>
            {Number(row.original.currentBalance ?? row.original.runningBalance ?? row.original.quantity ?? 0).toLocaleString()}
          </strong>
        ),
      },
      {
        accessorKey: 'unitCost',
        header: 'Unit Cost',
        cell: ({ row }) => <Money amount={row.original.unitCost || 0} from="USD" />,
      },
      {
        accessorKey: 'transactionDate',
        header: 'Last Updated',
        cell: ({ row }) => formatDate(row.original.transactionDate),
      },
    ],
    []
  )

  const productColumns = useMemo<ColumnDef<Product, unknown>[]>(
    () => [
      { accessorKey: 'productCode', header: 'SKU / Code', cell: ({ row }) => <code>{row.original.productCode || `PRD-${row.original.id}`}</code> },
      { accessorKey: 'name', header: 'Product Name' },
      { accessorKey: 'category', header: 'Category' },
      { accessorKey: 'unit', header: 'Unit' },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => <AppStatusBadge status={row.original.status || 'ACTIVE'} />,
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) => (
          <Space size="small">
            <QrBadgeButton
              label="QR"
              onClick={() => {
                const code = row.original.productCode || `PRD-${row.original.id}`
                setQrTarget({
                  title: `Product Barcode & QR · ${row.original.name}`,
                  batchNumber: code,
                  barcodeValue: `${code}|${row.original.name}|${row.original.unit}`,
                  materialName: `${row.original.category || 'Product'} (${row.original.unit})`,
                })
              }}
            />
            {row.original.id && (
              <Button
                size="small"
                icon={<Paperclip size={13} />}
                onClick={() =>
                  setFileDrawer({
                    entityType: 'INVENTORY_PRODUCT',
                    entityId: String(row.original.id),
                    title: `Product Files · ${row.original.name}`,
                  })
                }
              />
            )}
            <Button size="small" icon={<Edit3 size={13} />} onClick={() => vm.openProductDrawer(row.original)}>
              Edit
            </Button>
            {row.original.id && (
              <Popconfirm title="Delete product?" onConfirm={() => vm.deleteProduct(row.original.id!)}>
                <Button size="small" danger icon={<Trash2 size={13} />} />
              </Popconfirm>
            )}
          </Space>
        ),
      },
    ],
    [vm]
  )

  const warehouseColumns = useMemo<ColumnDef<Warehouse, unknown>[]>(
    () => [
      { accessorKey: 'name', header: 'Warehouse Name' },
      { accessorKey: 'type', header: 'Type' },
      { accessorKey: 'location', header: 'Location', cell: ({ row }) => row.original.location || '—' },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => <AppStatusBadge status={row.original.status || 'ACTIVE'} />,
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) => (
          <Space size="small">
            <Button size="small" icon={<Edit3 size={13} />} onClick={() => vm.openWarehouseDrawer(row.original)}>
              Edit
            </Button>
            {row.original.id && (
              <Popconfirm title="Delete warehouse?" onConfirm={() => vm.deleteWarehouse(row.original.id!)}>
                <Button size="small" danger icon={<Trash2 size={13} />} />
              </Popconfirm>
            )}
          </Space>
        ),
      },
    ],
    [vm]
  )

  const movementColumns = useMemo<ColumnDef<StockLedger, unknown>[]>(
    () => [
      { accessorKey: 'transactionDate', header: 'Date', cell: ({ row }) => formatDate(row.original.transactionDate) },
      { accessorKey: 'transactionType', header: 'Type', cell: ({ row }) => <AppStatusBadge status={row.original.transactionType} /> },
      { accessorKey: 'productName', header: 'Product' },
      { accessorKey: 'warehouseName', header: 'Warehouse' },
      { accessorKey: 'quantity', header: 'Qty' },
      { accessorKey: 'unitCost', header: 'Unit Cost', cell: ({ row }) => <Money amount={row.original.unitCost || 0} from="USD" /> },
      { accessorKey: 'referenceNo', header: 'Batch / Reference', cell: ({ row }) => row.original.referenceNo || '—' },
      {
        id: 'actions',
        header: 'QR & Files',
        enableSorting: false,
        cell: ({ row }) => (
          <Space size={4}>
            <QrBadgeButton
              label="QR"
              onClick={() => {
                const ref = row.original.referenceNo || `MOV-${row.original.id}`
                setQrTarget({
                  title: `Batch / Stock Label · ${row.original.productName || 'Item'}`,
                  batchNumber: ref,
                  barcodeValue: `${ref}|${row.original.productName || ''}|${row.original.quantity}`,
                  materialName: row.original.warehouseName,
                  totalUnits: Number(row.original.quantity || 0),
                })
              }}
            />
            {row.original.id && (
              <Button
                size="small"
                icon={<Paperclip size={12} />}
                onClick={() =>
                  setFileDrawer({
                    entityType: 'STOCK_MOVEMENT',
                    entityId: String(row.original.id),
                    title: `Movement Files · ${row.original.referenceNo || `#${row.original.id}`}`,
                  })
                }
              />
            )}
          </Space>
        ),
      },
    ],
    []
  )

  const stockChartOption = useMemo<EChartsOption>(() => {
    const byWh: Record<string, number> = {}
    vm.stock.forEach((s) => {
      const wh = s.warehouseName || 'Main'
      byWh[wh] = (byWh[wh] || 0) + Number(s.currentBalance ?? s.runningBalance ?? s.quantity ?? 0)
    })
    return {
      tooltip: { trigger: 'axis' },
      xAxis: { type: 'category', data: Object.keys(byWh) },
      yAxis: { type: 'value' },
      series: [
        {
          name: 'Stock Qty',
          type: 'bar',
          barMaxWidth: 38,
          data: Object.values(byWh),
          itemStyle: { color: tokens.colors.primaryNavy, borderRadius: [4, 4, 0, 0] },
        },
      ],
    }
  }, [vm.stock, tokens])

  return (
    <div className="page-stack">
      <AppPageHeader
        title="Inventory & Warehouse Ledger"
        subtitle="Multi-warehouse stock balances, product catalog, and stock movements"
        breadcrumbs={[{ title: 'Manufacturing & Supply' }, { title: 'Inventory' }]}
        actions={
          <Space wrap>
            <Button icon={<ScanLine size={14} />} onClick={() => setScannerOpen(true)}>
              Scan QR / Barcode
            </Button>
            <Button icon={<RefreshCw size={14} />} loading={vm.loading} onClick={vm.loadAll}>
              Refresh
            </Button>
            <Button icon={<ArrowUpDown size={14} />} onClick={vm.openMovementDrawer}>
              Record Movement
            </Button>
            <Button icon={<WarehouseIcon size={14} />} onClick={() => vm.openWarehouseDrawer()}>
              Add Warehouse
            </Button>
            <Button type="primary" icon={<Plus size={14} />} onClick={() => vm.openProductDrawer()}>
              Add Product
            </Button>
          </Space>
        }
      />

      <Row gutter={[12, 12]}>
        <Col xs={24} sm={12} md={6}>
          <AppKpiCard label="Total SKUs" value={vm.products.length} icon={<Package size={16} />} />
        </Col>
        <Col xs={24} sm={12} md={6}>
          <AppKpiCard label="Warehouses" value={vm.warehouses.length} icon={<WarehouseIcon size={16} />} accentColor={tokens.colors.accentTeal} />
        </Col>
        <Col xs={24} sm={12} md={6}>
          <AppKpiCard
            label="Total Stock Units"
            value={vm.stock.reduce((a, s) => a + Number(s.currentBalance ?? s.runningBalance ?? s.quantity ?? 0), 0).toLocaleString()}
            icon={<Package size={16} />}
            accentColor={tokens.colors.primaryBlue}
          />
        </Col>
        <Col xs={24} sm={12} md={6}>
          <AppKpiCard label="Ledger Movements" value={vm.movements.length} icon={<ArrowUpDown size={16} />} />
        </Col>
      </Row>

      <AppChart
        title="Stock Volume by Warehouse"
        option={stockChartOption}
        height={210}
        loading={vm.loading}
        empty={vm.stock.length === 0}
        exportFileName="inventory-warehouse-stock"
      />

      <AppCard>
        <Tabs
          defaultActiveKey="stock"
          items={[
            {
              key: 'stock',
              label: `Current Stock (${vm.filteredStock.length})`,
              children: (
                <AppTable
                  columns={stockColumns}
                  data={vm.filteredStock}
                  loading={vm.loading}
                  filters={
                    <Select
                      value={vm.stockWarehouseFilter}
                      onChange={vm.setStockWarehouseFilter}
                      style={{ width: 200 }}
                      options={[
                        { value: 'ALL', label: 'All Warehouses' },
                        ...vm.warehouses.map((w) => ({ value: String(w.id), label: w.name })),
                      ]}
                    />
                  }
                />
              ),
            },
            {
              key: 'products',
              label: `Products (${vm.filteredProducts.length})`,
              children: (
                <AppTable
                  columns={productColumns}
                  data={vm.filteredProducts}
                  loading={vm.loading}
                  searchValue={vm.productSearch}
                  onSearchChange={vm.setProductSearch}
                  searchPlaceholder="Search SKU, name, category..."
                />
              ),
            },
            {
              key: 'warehouses',
              label: `Warehouses (${vm.warehouses.length})`,
              children: <AppTable columns={warehouseColumns} data={vm.warehouses} loading={vm.loading} />,
            },
            {
              key: 'movements',
              label: `Stock Ledger (${vm.movements.length})`,
              children: <AppTable columns={movementColumns} data={vm.movements} loading={vm.loading} />,
            },
          ]}
        />
      </AppCard>

      <AppDrawer
        open={vm.productDrawerOpen}
        onClose={() => vm.setProductDrawerOpen(false)}
        title={vm.editingProduct ? 'Edit Product' : 'Add Product'}
        footer={
          <Space style={{ justifyContent: 'flex-end', width: '100%' }}>
            <Button onClick={() => vm.setProductDrawerOpen(false)}>Cancel</Button>
            <Button type="primary" onClick={vm.saveProduct}>Save Product</Button>
          </Space>
        }
      >
        <Form form={vm.productForm} layout="vertical">
          <Form.Item name="name" label="Product Name" rules={[{ required: true }]}>
            <Input placeholder="e.g. 100% Cotton Jersey 180GSM" />
          </Form.Item>
          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item name="category" label="Category" rules={[{ required: true }]}>
                <Select
                  showSearch
                  optionFilterProp="label"
                  placeholder="Select category"
                  options={categoryOptions}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="unit" label="Unit" rules={[{ required: true }]}>
                <Select
                  showSearch
                  optionFilterProp="label"
                  placeholder="Select unit"
                  options={unitOptions}
                />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="status" label="Status" initialValue="ACTIVE">
            <Select options={[{ value: 'ACTIVE', label: 'Active' }, { value: 'INACTIVE', label: 'Inactive' }]} />
          </Form.Item>
          {vm.editingProduct?.id && (
            <AppFileAttachments
              entityType="INVENTORY_PRODUCT"
              entityId={vm.editingProduct.id}
              title="Product Spec Sheets & Images"
            />
          )}
        </Form>
      </AppDrawer>

      <AppDrawer
        open={vm.warehouseDrawerOpen}
        onClose={() => vm.setWarehouseDrawerOpen(false)}
        title={vm.editingWarehouse ? 'Edit Warehouse' : 'Add Warehouse'}
        footer={
          <Space style={{ justifyContent: 'flex-end', width: '100%' }}>
            <Button onClick={() => vm.setWarehouseDrawerOpen(false)}>Cancel</Button>
            <Button type="primary" onClick={vm.saveWarehouse}>Save Warehouse</Button>
          </Space>
        }
      >
        <Form form={vm.warehouseForm} layout="vertical">
          <Form.Item name="name" label="Warehouse Name" rules={[{ required: true }]}>
            <Input placeholder="e.g. Central Fabric Store" />
          </Form.Item>
          <Form.Item name="type" label="Type" initialValue="GENERAL">
            <Select options={warehouseTypeOptions} />
          </Form.Item>
          <Form.Item name="location" label="Location">
            <Input placeholder="City / Factory Floor" />
          </Form.Item>
        </Form>
      </AppDrawer>

      <AppDrawer
        open={vm.movementDrawerOpen}
        onClose={() => vm.setMovementDrawerOpen(false)}
        title="Record Stock Movement"
        footer={
          <Space style={{ justifyContent: 'flex-end', width: '100%' }}>
            <Button onClick={() => vm.setMovementDrawerOpen(false)}>Cancel</Button>
            <Button type="primary" onClick={vm.recordMovement}>Record Movement</Button>
          </Space>
        }
      >
        <Form
          form={vm.movementForm}
          layout="vertical"
          initialValues={{
            transactionType: 'RECEIPT',
            transactionDate: new Date().toISOString().split('T')[0],
          }}
        >
          <Form.Item name="productId" label="Product" rules={[{ required: true, message: 'Select a product' }]}>
            <Select
              showSearch
              optionFilterProp="label"
              onChange={(pid) => {
                const prod = vm.products.find((p) => p.id === Number(pid))
                if (prod?.unit) vm.movementForm.setFieldValue('unit', prod.unit)
              }}
              options={vm.products.map((p) => ({ value: p.id, label: `${p.name} (${p.unit})` }))}
            />
          </Form.Item>
          <Form.Item name="warehouseId" label="Warehouse" rules={[{ required: true, message: 'Select a warehouse' }]}>
            <Select
              showSearch
              optionFilterProp="label"
              options={vm.warehouses.map((w) => ({ value: w.id, label: w.name }))}
            />
          </Form.Item>
          <Row gutter={12}>
            <Col xs={24} sm={9}>
              <Form.Item name="transactionType" label="Transaction Type" rules={[{ required: true, message: 'Select transaction type' }]}>
                <Select
                  options={[
                    { value: 'RECEIPT', label: 'Receipt (In)' },
                    { value: 'ISSUE', label: 'Issue (Out)' },
                    { value: 'ADJUSTMENT', label: 'Adjustment' },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col xs={12} sm={8}>
              <Form.Item name="quantity" label="Quantity" rules={[{ required: true, message: 'Quantity is required' }]}>
                <InputNumber min={0.01} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={12} sm={7}>
              <Form.Item name="unit" label="Unit" rules={[{ required: true, message: 'Unit is required' }]}>
                <Select showSearch optionFilterProp="label" placeholder="Unit" options={unitOptions} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item name="unitCost" label={`Unit Cost (${activeCurrency.symbol})`}>
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="transactionDate" label="Date" rules={[{ required: true }]}>
                <Input type="date" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="referenceNo" label="Batch / Reference No">
            <Input
              placeholder="BATCH-... / PO / GRN / Issue Slip"
              addonAfter={
                <Button
                  type="link"
                  size="small"
                  style={{ padding: 0, height: 'auto' }}
                  onClick={() => {
                    const d = new Date().toISOString().split('T')[0].replace(/-/g, '')
                    vm.movementForm.setFieldValue('referenceNo', `BATCH-${d}-${String(Date.now()).slice(-4)}`)
                  }}
                >
                  Generate Batch
                </Button>
              }
            />
          </Form.Item>
        </Form>
      </AppDrawer>

      <AppFileDrawer
        open={!!fileDrawer}
        onClose={() => setFileDrawer(null)}
        entityType={fileDrawer?.entityType || 'INVENTORY_PRODUCT'}
        entityId={fileDrawer?.entityId}
        title={fileDrawer?.title || 'Inventory Attachments'}
      />

      <BarcodeScannerModal open={scannerOpen} onClose={() => setScannerOpen(false)} />

      {qrTarget && (
        <BarcodeQrLabelModal
          open={!!qrTarget}
          onClose={() => setQrTarget(null)}
          title={qrTarget.title}
          batchNumber={qrTarget.batchNumber}
          barcodeValue={qrTarget.barcodeValue}
          materialName={qrTarget.materialName}
          totalUnits={qrTarget.totalUnits}
        />
      )}
    </div>
  )
}
