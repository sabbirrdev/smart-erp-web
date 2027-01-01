import React, { useMemo } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { Button, Col, Divider, Form, Input, InputNumber, Row, Select, Space, Tabs } from 'antd'
import { CheckCircle2, FileText, Package, Paperclip, Plus, RefreshCw, Send, ShoppingCart, Trash2, XCircle } from 'lucide-react'
import {
  AppCard,
  AppDrawer,
  AppFileDrawer,
  AppKpiCard,
  AppPageHeader,
  AppPriorityBadge,
  AppStatusBadge,
  AppTable,
  Money,
  formatDate,
  useCurrency,
  useTheme,
} from '../../../design-system'
import type { GoodsReceipt, PurchaseOrder, PurchaseRequisition } from '../../../services/api'
import { useRelationalDb } from '../../../platform/useRelationalDb'
import { useProcurementViewModel } from '../viewModel/useProcurementViewModel'

export const ProcurementView: React.FC = () => {
  const { tokens } = useTheme()
  const { activeCurrency, formatMoney } = useCurrency()
  const db = useRelationalDb()
  const vm = useProcurementViewModel()
  const [fileDrawer, setFileDrawer] = React.useState<{ entityType: string; entityId: string; title: string } | null>(null)

  const employeeOptions = useMemo(
    () =>
      vm.employees.map((e) => ({
        value: e.name,
        label: `${e.name} (${e.empCode || `EMP-${e.id}`})`,
      })),
    [vm.employees]
  )

  const unitOptions = useMemo(() => {
    const dbUnits = db.getOptionsByType('PRODUCT_UNIT')
    if (dbUnits.length > 0) return dbUnits.map((u) => ({ value: u.code, label: u.name }))
    return ['PCS', 'KG', 'YDS', 'MTR', 'ROLL', 'BOX', 'SET', 'DOZEN', 'CONE', 'LTR'].map((u) => ({
      value: u,
      label: u,
    }))
  }, [db.masterOptions])

  const paymentTermOptions = useMemo(() => {
    const dbTerms = db.getOptionsByType('PAYMENT_TERM')
    if (dbTerms.length > 0) return dbTerms.map((t) => ({ value: t.code, label: t.name }))
    return ['LC at Sight', 'TT 30 Days', 'TT 60 Days', 'Net 30', 'Advance Payment'].map((t) => ({
      value: t,
      label: t,
    }))
  }, [db.masterOptions])

  const prTotal = useMemo(
    () => vm.prItems.reduce((s, i) => s + Number(i.quantity || 0) * Number(i.estimatedUnitPrice || 0), 0),
    [vm.prItems]
  )
  const poSubtotal = useMemo(
    () => vm.poItems.reduce((s, i) => s + Number(i.quantity || 0) * Number(i.unitPrice || 0), 0),
    [vm.poItems]
  )

  const prColumns = useMemo<ColumnDef<PurchaseRequisition, unknown>[]>(
    () => [
      { accessorKey: 'prNumber', header: 'PR Number', cell: ({ row }) => <code>{row.original.prNumber}</code> },
      { accessorKey: 'department', header: 'Department' },
      { accessorKey: 'requestedBy', header: 'Requested By' },
      { accessorKey: 'requiredDate', header: 'Required Date', cell: ({ row }) => formatDate(row.original.requiredDate) },
      { accessorKey: 'priority', header: 'Priority', cell: ({ row }) => <AppPriorityBadge priority={row.original.priority} /> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <AppStatusBadge status={row.original.status} /> },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) => {
          const r = row.original
          return (
            <Space size={4}>
              {r.status === 'DRAFT' && r.id && (
                <Button size="small" type="primary" icon={<Send size={12} />} onClick={() => vm.submitPr(r.id!)}>
                  Submit
                </Button>
              )}
              {r.status === 'SUBMITTED' && r.id && (
                <>
                  <Button size="small" type="primary" icon={<CheckCircle2 size={12} />} onClick={() => vm.approvePr(r.id!)}>
                    Approve
                  </Button>
                  <Button size="small" danger icon={<XCircle size={12} />} onClick={() => vm.rejectPr(r.id!)}>
                    Reject
                  </Button>
                </>
              )}
              {r.status === 'APPROVED' && r.id && (
                <Button
                  size="small"
                  type="primary"
                  icon={<ShoppingCart size={12} />}
                  onClick={() => vm.openPoFromPr(r)}
                >
                  Create PO
                </Button>
              )}
              {r.id && (
                <Button
                  size="small"
                  icon={<Paperclip size={12} />}
                  onClick={() => setFileDrawer({ entityType: 'PURCHASE_REQUISITION', entityId: String(r.id), title: `Files · ${r.prNumber}` })}
                >
                  Files
                </Button>
              )}
            </Space>
          )
        },
      },
    ],
    [vm]
  )

  const poColumns = useMemo<ColumnDef<PurchaseOrder, unknown>[]>(
    () => [
      { accessorKey: 'poNumber', header: 'PO Number', cell: ({ row }) => <code>{row.original.poNumber}</code> },
      { accessorKey: 'supplierName', header: 'Supplier' },
      { accessorKey: 'orderDate', header: 'Order Date', cell: ({ row }) => formatDate(row.original.orderDate) },
      { accessorKey: 'expectedDeliveryDate', header: 'Expected Delivery', cell: ({ row }) => formatDate(row.original.expectedDeliveryDate) },
      {
        accessorKey: 'totalAmount',
        header: `Total (${activeCurrency.code})`,
        cell: ({ row }) => (
          <strong>
            {row.original.totalAmount != null ? <Money amount={Number(row.original.totalAmount)} from="USD" /> : '—'}
          </strong>
        ),
      },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <AppStatusBadge status={row.original.status} /> },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) => (
          <Space size={4}>
            {row.original.status === 'DRAFT' && row.original.id && (
              <Button size="small" type="primary" icon={<Send size={12} />} onClick={() => vm.updatePoStatus(row.original.id!, 'SENT')}>
                Send PO
              </Button>
            )}
            {row.original.id && (
              <Button
                size="small"
                icon={<Paperclip size={12} />}
                onClick={() => setFileDrawer({ entityType: 'PURCHASE_ORDER', entityId: String(row.original.id), title: `Files · ${row.original.poNumber}` })}
              >
                Files
              </Button>
            )}
          </Space>
        ),
      },
    ],
    [activeCurrency.code]
  )

  const grnColumns = useMemo<ColumnDef<GoodsReceipt, unknown>[]>(
    () => [
      { accessorKey: 'grnNumber', header: 'GRN Number', cell: ({ row }) => <code>{row.original.grnNumber}</code> },
      { accessorKey: 'poId', header: 'PO ID', cell: ({ row }) => (row.original.poId ? `PO #${row.original.poId}` : '—') },
      { accessorKey: 'receiptDate', header: 'Receipt Date', cell: ({ row }) => formatDate(row.original.receiptDate) },
      { accessorKey: 'receivedBy', header: 'Received By' },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <AppStatusBadge status={row.original.status} /> },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) => (
          <Space size={4}>
            {row.original.status !== 'POSTED' && row.original.id && (
              <Button size="small" type="primary" onClick={() => vm.postGrn(row.original.id!)}>
                Post to Stock
              </Button>
            )}
            {row.original.id && (
              <Button
                size="small"
                icon={<Paperclip size={12} />}
                onClick={() => setFileDrawer({ entityType: 'GOODS_RECEIPT', entityId: String(row.original.id), title: `Files · ${row.original.grnNumber}` })}
              >
                Files
              </Button>
            )}
          </Space>
        ),
      },
    ],
    [vm]
  )

  return (
    <div className="page-stack">
      <AppPageHeader
        title="Procurement Management"
        subtitle="Purchase requisitions, supplier purchase orders, and goods receipt notes (GRN)"
        breadcrumbs={[{ title: 'Manufacturing & Supply' }, { title: 'Procurement' }]}
        actions={
          <Space wrap>
            <Button icon={<RefreshCw size={14} />} loading={vm.loading} onClick={vm.loadAll}>
              Refresh
            </Button>
            <Button icon={<Package size={14} />} onClick={vm.openGrnDrawer}>
              Record GRN
            </Button>
            <Button icon={<ShoppingCart size={14} />} onClick={vm.openPoDrawer}>
              Create Purchase Order
            </Button>
            <Button type="primary" icon={<Plus size={14} />} onClick={vm.openPrDrawer}>
              Create Purchase Requisition
            </Button>
          </Space>
        }
      />

      <Row gutter={[12, 12]}>
        <Col xs={24} sm={12} md={8}>
          <AppKpiCard
            label="Purchase Requisitions"
            value={vm.requisitions.length}
            delta={`${vm.requisitions.filter((r) => r.status === 'SUBMITTED').length} awaiting approval`}
            icon={<FileText size={16} />}
          />
        </Col>
        <Col xs={24} sm={12} md={8}>
          <AppKpiCard
            label="Purchase Orders"
            value={vm.purchaseOrders.length}
            delta={formatMoney(
              vm.purchaseOrders.reduce((s, o) => s + Number(o.totalAmount || 0), 0),
              'USD'
            )}
            icon={<ShoppingCart size={16} />}
            accentColor={tokens.colors.primaryBlue}
          />
        </Col>
        <Col xs={24} sm={12} md={8}>
          <AppKpiCard
            label="Goods Receipts (GRN)"
            value={vm.goodsReceipts.length}
            delta={`${vm.goodsReceipts.filter((g) => g.status === 'POSTED').length} posted to stock`}
            deltaTone="success"
            icon={<Package size={16} />}
            accentColor={tokens.colors.success}
          />
        </Col>
      </Row>

      <AppCard styles={{ body: { padding: '12px 20px 20px' } }}>
        <Tabs
          defaultActiveKey="requisitions"
          items={[
            {
              key: 'requisitions',
              label: `Purchase Requisitions (${vm.filteredPrs.length})`,
              children: (
                <AppTable
                  columns={prColumns}
                  data={vm.filteredPrs}
                  loading={vm.loading}
                  searchValue={vm.prSearch}
                  onSearchChange={vm.setPrSearch}
                  searchPlaceholder="Search PR number, department, requester..."
                />
              ),
            },
            {
              key: 'purchase-orders',
              label: `Purchase Orders (${vm.filteredPos.length})`,
              children: (
                <AppTable
                  columns={poColumns}
                  data={vm.filteredPos}
                  loading={vm.loading}
                  searchValue={vm.poSearch}
                  onSearchChange={vm.setPoSearch}
                  searchPlaceholder="Search PO number, supplier..."
                />
              ),
            },
            {
              key: 'goods-receipts',
              label: `Goods Receipts (${vm.goodsReceipts.length})`,
              children: <AppTable columns={grnColumns} data={vm.goodsReceipts} loading={vm.loading} />,
            },
          ]}
        />
      </AppCard>

      {/* Create Purchase Requisition Drawer */}
      <AppDrawer
        open={vm.prDrawerOpen}
        onClose={() => vm.setPrDrawerOpen(false)}
        width={680}
        title="Create Purchase Requisition"
        subtitle="Request materials, fabrics, trims, or operational supplies"
        footer={
          <Space style={{ justifyContent: 'space-between', width: '100%' }}>
            <strong>Estimated Total: {formatMoney(prTotal, 'USD')}</strong>
            <Space>
              <Button onClick={() => vm.setPrDrawerOpen(false)}>Cancel</Button>
              <Button type="primary" onClick={vm.savePr}>
                Save Requisition
              </Button>
            </Space>
          </Space>
        }
      >
        <Form form={vm.prForm} layout="vertical">
          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item name="department" label="Department" rules={[{ required: true }]}>
                <Select
                  showSearch
                  optionFilterProp="label"
                  options={vm.departments.map((d) => ({ value: d.name, label: d.name }))}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="requestedBy" label="Requested By (Employee)" rules={[{ required: true, message: 'Select requesting employee' }]}>
                <Select
                  showSearch
                  optionFilterProp="label"
                  placeholder="Select employee"
                  options={employeeOptions}
                />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item name="requiredDate" label="Required Date" rules={[{ required: true }]}>
                <Input type="date" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="priority" label="Priority">
                <Select
                  options={[
                    { value: 'LOW', label: 'Low' },
                    { value: 'NORMAL', label: 'Normal' },
                    { value: 'HIGH', label: 'High' },
                    { value: 'URGENT', label: 'Urgent' },
                  ]}
                />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="remarks" label="Remarks">
            <Input.TextArea rows={2} placeholder="Justification or delivery notes" />
          </Form.Item>

          <Divider orientation="left" style={{ fontSize: 13 }}>
            Requisition Line Items
          </Divider>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <Row gutter={8} style={{ fontSize: 11, fontWeight: 600, color: tokens.colors.textSecondary, paddingBottom: 2 }}>
              <Col xs={24} sm={10}>Product / Item *</Col>
              <Col xs={8} sm={4}>Unit *</Col>
              <Col xs={8} sm={4}>Qty *</Col>
              <Col xs={8} sm={4}>Est. Price ({activeCurrency.symbol})</Col>
              <Col xs={24} sm={2}>Action</Col>
            </Row>
            {vm.prItems.map((item, idx) => (
              <Row gutter={8} key={idx} align="middle">
                <Col xs={24} sm={10}>
                  <Select
                    showSearch
                    optionFilterProp="label"
                    placeholder="Select product"
                    value={item.itemDescription || undefined}
                    onChange={(val) => {
                      const prod = vm.products.find((p) => p.name === val)
                      const next = [...vm.prItems]
                      next[idx] = { ...next[idx], itemDescription: val, unit: prod?.unit || next[idx].unit || 'PCS' }
                      vm.setPrItems(next)
                    }}
                    options={vm.products.map((p) => ({ value: p.name, label: `${p.name} (${p.unit})` }))}
                    style={{ width: '100%' }}
                  />
                </Col>
                <Col xs={8} sm={4}>
                  <Select
                    showSearch
                    optionFilterProp="label"
                    placeholder="Unit"
                    value={item.unit || undefined}
                    onChange={(val) => {
                      const next = [...vm.prItems]
                      next[idx] = { ...next[idx], unit: val }
                      vm.setPrItems(next)
                    }}
                    options={unitOptions}
                    style={{ width: '100%' }}
                  />
                </Col>
                <Col xs={8} sm={4}>
                  <InputNumber
                    min={1}
                    placeholder="Qty"
                    value={item.quantity}
                    onChange={(v) => {
                      const next = [...vm.prItems]
                      next[idx] = { ...next[idx], quantity: Number(v || 1) }
                      vm.setPrItems(next)
                    }}
                    style={{ width: '100%' }}
                  />
                </Col>
                <Col xs={8} sm={4}>
                  <InputNumber
                    min={0}
                    placeholder={`Price (${activeCurrency.symbol})`}
                    value={item.estimatedUnitPrice}
                    onChange={(v) => {
                      const next = [...vm.prItems]
                      next[idx] = { ...next[idx], estimatedUnitPrice: Number(v || 0) }
                      vm.setPrItems(next)
                    }}
                    style={{ width: '100%' }}
                  />
                </Col>
                <Col xs={24} sm={2}>
                  <Button
                    danger
                    size="small"
                    icon={<Trash2 size={13} />}
                    disabled={vm.prItems.length === 1}
                    onClick={() => vm.setPrItems(vm.prItems.filter((_, i) => i !== idx))}
                  />
                </Col>
              </Row>
            ))}
            <Button
              type="dashed"
              icon={<Plus size={14} />}
              onClick={() =>
                vm.setPrItems([...vm.prItems, { itemDescription: '', unit: 'PCS', quantity: 1, estimatedUnitPrice: 0 }])
              }
            >
              Add Line Item
            </Button>
          </div>
        </Form>
      </AppDrawer>

      {/* Create Purchase Order Drawer */}
      <AppDrawer
        open={vm.poDrawerOpen}
        onClose={() => vm.setPoDrawerOpen(false)}
        width={680}
        title="Create Purchase Order"
        footer={
          <Space style={{ justifyContent: 'space-between', width: '100%' }}>
            <strong>Subtotal: {formatMoney(poSubtotal, 'USD')}</strong>
            <Space>
              <Button onClick={() => vm.setPoDrawerOpen(false)}>Cancel</Button>
              <Button type="primary" onClick={vm.savePo}>
                Save Purchase Order
              </Button>
            </Space>
          </Space>
        }
      >
        <Form form={vm.poForm} layout="vertical">
          <Form.Item name="prId" label="Copy from Approved Purchase Requisition (Optional)">
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              placeholder="Select a Purchase Requisition to auto-fill line items..."
              options={vm.requisitions
                .filter((r) => r.status === 'APPROVED' || r.status === 'SUBMITTED' || r.status === 'DRAFT')
                .map((r) => ({
                  value: r.id,
                  label: `${r.prNumber} · ${r.department || 'General'} · ${r.requestedBy || ''} (${r.items?.length || 0} items)`,
                }))}
              onChange={(val) => {
                const found = vm.requisitions.find((r) => r.id === val)
                if (found) vm.applyPrToPoForm(found)
              }}
            />
          </Form.Item>
          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item name="supplierName" label="Supplier" rules={[{ required: true }]}>
                <Select
                  showSearch
                  optionFilterProp="label"
                  options={vm.suppliers.map((s) => ({ value: s.name, label: `${s.name} (${s.category})` }))}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="paymentTerms" label="Payment Terms">
                <Select showSearch allowClear options={paymentTermOptions} placeholder="Select payment term" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item name="orderDate" label="Order Date">
                <Input type="date" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="expectedDeliveryDate" label="Expected Delivery">
                <Input type="date" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col xs={12} sm={6}>
              <Form.Item name="taxAmount" label={`Tax / VAT (${activeCurrency.symbol})`}>
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={12} sm={6}>
              <Form.Item name="discountAmount" label={`Discount (${activeCurrency.symbol})`}>
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="remarks" label="Remarks / PR Reference">
                <Input placeholder="Optional PO notes or PR reference" />
              </Form.Item>
            </Col>
          </Row>

          <Divider orientation="left" style={{ fontSize: 13 }}>
            PO Line Items
          </Divider>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <Row gutter={8} style={{ fontSize: 11, fontWeight: 600, color: tokens.colors.textSecondary, paddingBottom: 2 }}>
              <Col xs={24} sm={10}>Product / Item *</Col>
              <Col xs={8} sm={4}>Unit *</Col>
              <Col xs={8} sm={4}>Qty *</Col>
              <Col xs={8} sm={4}>Unit Price ({activeCurrency.symbol})</Col>
              <Col xs={24} sm={2}>Action</Col>
            </Row>
            {vm.poItems.map((item, idx) => (
              <Row gutter={8} key={idx} align="middle">
                <Col xs={24} sm={10}>
                  <Select
                    showSearch
                    optionFilterProp="label"
                    placeholder="Select product"
                    value={item.itemDescription || undefined}
                    onChange={(val) => {
                      const prod = vm.products.find((p) => p.name === val)
                      const next = [...vm.poItems]
                      next[idx] = { ...next[idx], itemDescription: val, unit: prod?.unit || 'PCS' }
                      vm.setPoItems(next)
                    }}
                    options={vm.products.map((p) => ({ value: p.name, label: `${p.name} (${p.unit})` }))}
                    style={{ width: '100%' }}
                  />
                </Col>
                <Col xs={8} sm={4}>
                  <Select
                    showSearch
                    optionFilterProp="label"
                    placeholder="Unit"
                    value={item.unit || undefined}
                    onChange={(val) => {
                      const next = [...vm.poItems]
                      next[idx] = { ...next[idx], unit: val }
                      vm.setPoItems(next)
                    }}
                    options={unitOptions}
                    style={{ width: '100%' }}
                  />
                </Col>
                <Col xs={8} sm={4}>
                  <InputNumber
                    min={1}
                    value={item.quantity}
                    onChange={(v) => {
                      const next = [...vm.poItems]
                      next[idx] = { ...next[idx], quantity: Number(v || 1) }
                      vm.setPoItems(next)
                    }}
                    style={{ width: '100%' }}
                  />
                </Col>
                <Col xs={8} sm={4}>
                  <InputNumber
                    min={0}
                    value={item.unitPrice}
                    onChange={(v) => {
                      const next = [...vm.poItems]
                      next[idx] = { ...next[idx], unitPrice: Number(v || 0) }
                      vm.setPoItems(next)
                    }}
                    style={{ width: '100%' }}
                  />
                </Col>
                <Col xs={24} sm={2}>
                  <Button
                    danger
                    size="small"
                    icon={<Trash2 size={13} />}
                    disabled={vm.poItems.length === 1}
                    onClick={() => vm.setPoItems(vm.poItems.filter((_, i) => i !== idx))}
                  />
                </Col>
              </Row>
            ))}
            <Button
              type="dashed"
              icon={<Plus size={14} />}
              onClick={() => vm.setPoItems([...vm.poItems, { itemDescription: '', unit: 'PCS', quantity: 1, unitPrice: 0 }])}
            >
              Add PO Item
            </Button>
          </div>
        </Form>
      </AppDrawer>

      {/* Create GRN Drawer */}
      <AppDrawer
        open={vm.grnDrawerOpen}
        onClose={() => vm.setGrnDrawerOpen(false)}
        width={640}
        title="Record Goods Receipt (GRN)"
        footer={
          <Space style={{ justifyContent: 'flex-end', width: '100%' }}>
            <Button onClick={() => vm.setGrnDrawerOpen(false)}>Cancel</Button>
            <Button type="primary" onClick={vm.saveGrn}>
              Save GRN
            </Button>
          </Space>
        }
      >
        <Form form={vm.grnForm} layout="vertical">
          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item name="poId" label="Purchase Order">
                <Select
                  allowClear
                  showSearch
                  optionFilterProp="label"
                  options={vm.purchaseOrders.map((o) => ({ value: o.id, label: `${o.poNumber} — ${o.supplierName}` }))}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="warehouseId" label="Receiving Warehouse" rules={[{ required: true }]}>
                <Select options={vm.warehouses.map((w) => ({ value: w.id, label: w.name }))} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item name="receiptDate" label="Receipt Date">
                <Input type="date" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="receivedBy" label="Received By (Employee)" rules={[{ required: true, message: 'Select receiving employee' }]}>
                <Select
                  showSearch
                  optionFilterProp="label"
                  placeholder="Select employee"
                  options={employeeOptions}
                />
              </Form.Item>
            </Col>
          </Row>
          <Divider orientation="left" style={{ fontSize: 13 }}>
            Received Items
          </Divider>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <Row gutter={8} style={{ fontSize: 11, fontWeight: 600, color: tokens.colors.textSecondary, paddingBottom: 2 }}>
              <Col xs={24} sm={12}>Product / Item *</Col>
              <Col xs={12} sm={5}>Received Qty *</Col>
              <Col xs={12} sm={5}>Accepted Qty *</Col>
              <Col xs={24} sm={2}>Action</Col>
            </Row>
            {vm.grnItems.map((item, idx) => (
              <Row gutter={8} key={idx} align="middle">
                <Col xs={24} sm={12}>
                  <Select
                    showSearch
                    optionFilterProp="label"
                    placeholder="Select product"
                    value={item.itemDescription || undefined}
                    onChange={(val) => {
                      const next = [...vm.grnItems]
                      next[idx] = { ...next[idx], itemDescription: val }
                      vm.setGrnItems(next)
                    }}
                    options={vm.products.map((p) => ({ value: p.name, label: p.name }))}
                    style={{ width: '100%' }}
                  />
                </Col>
                <Col xs={12} sm={5}>
                  <InputNumber
                    min={1}
                    placeholder="Received"
                    value={item.receivedQuantity}
                    onChange={(v) => {
                      const next = [...vm.grnItems]
                      next[idx] = { ...next[idx], receivedQuantity: Number(v || 1), acceptedQuantity: Number(v || 1) }
                      vm.setGrnItems(next)
                    }}
                    style={{ width: '100%' }}
                  />
                </Col>
                <Col xs={12} sm={5}>
                  <InputNumber
                    min={0}
                    placeholder="Accepted"
                    value={item.acceptedQuantity}
                    onChange={(v) => {
                      const next = [...vm.grnItems]
                      next[idx] = { ...next[idx], acceptedQuantity: Number(v || 0) }
                      vm.setGrnItems(next)
                    }}
                    style={{ width: '100%' }}
                  />
                </Col>
                <Col xs={24} sm={2}>
                  <Button
                    danger
                    size="small"
                    icon={<Trash2 size={13} />}
                    disabled={vm.grnItems.length === 1}
                    onClick={() => vm.setGrnItems(vm.grnItems.filter((_, i) => i !== idx))}
                  />
                </Col>
              </Row>
            ))}
          </div>
        </Form>
      </AppDrawer>

      <AppFileDrawer
        open={!!fileDrawer}
        onClose={() => setFileDrawer(null)}
        entityType={fileDrawer?.entityType || 'GENERAL'}
        entityId={fileDrawer?.entityId}
        title={fileDrawer?.title || 'Attachments'}
      />
    </div>
  )
}
