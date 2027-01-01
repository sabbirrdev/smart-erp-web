import { useState, useMemo, useEffect, useCallback } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { Factory, Plus, CheckCircle2, ShieldCheck, PackageCheck, Truck, History, Layers, Paperclip, ScanLine } from 'lucide-react'
import { Button, Col, DatePicker, Form, Input, InputNumber, Row, Segmented, Select, Space, Switch, Tag, Timeline } from 'antd'
import type { EChartsOption } from 'echarts'
import dayjs from 'dayjs'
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
  QrBadgeButton,
  confirmAction,
  notifyError,
  notifySuccess,
  useCurrency,
  useTheme,
} from '../../design-system'
import { useAuth } from '../../platform/useAuth'
import { useRelationalDb } from '../../platform/useRelationalDb'
import { PackingListSummary, ProductionOrder, QcReportItem } from '../../types/erp'
import {
  hrmApi,
  inventoryApi,
  pipelineApi,
  productionApi,
  type BackendBomItem,
  type BackendEmployee,
  type BackendPipelineEventLog,
  type BackendProductionOrder,
  type Product,
  type Warehouse,
} from '../../services/api'

export default function ProductionModule() {
  const { can } = useAuth()
  const { tokens } = useTheme()
  const { activeCurrency } = useCurrency()
  const { styles, factories, buyers, ports } = useRelationalDb()
  const [activeTab, setActiveTab] = useState<'orders' | 'bom' | 'qc' | 'packing' | 'factories'>('orders')
  const [loading, setLoading] = useState(false)
  const [orders, setOrders] = useState<BackendProductionOrder[]>([])
  const [qcReports, setQcReports] = useState<QcReportItem[]>([])
  const [packingLists, setPackingLists] = useState<(PackingListSummary & { batchNumber?: string; barcodeValue?: string; recommendedMaterialName?: string })[]>([])
  const [bomItems, setBomItems] = useState<BackendBomItem[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [warehouses, setWarehouses] = useState<Warehouse[]>([])
  const [employees, setEmployees] = useState<BackendEmployee[]>([])

  // Drawers
  const [poDrawerOpen, setPoDrawerOpen] = useState(false)
  const [poForm] = Form.useForm()

  const [bomDrawerOpen, setBomDrawerOpen] = useState(false)
  const [bomForm] = Form.useForm()

  const [completeDrawerOpen, setCompleteDrawerOpen] = useState(false)
  const [completeTarget, setCompleteTarget] = useState<BackendProductionOrder | null>(null)
  const [completeForm] = Form.useForm()

  const [qcDrawerOpen, setQcDrawerOpen] = useState(false)
  const [qcTarget, setQcTarget] = useState<BackendProductionOrder | null>(null)
  const [qcForm] = Form.useForm()

  const [packDrawerOpen, setPackDrawerOpen] = useState(false)
  const [packTarget, setPackTarget] = useState<BackendProductionOrder | null>(null)
  const [packForm] = Form.useForm()

  const [shipDrawerOpen, setShipDrawerOpen] = useState(false)
  const [shipTarget, setShipTarget] = useState<BackendProductionOrder | null>(null)
  const [shipForm] = Form.useForm()

  const [eventDrawerOpen, setEventDrawerOpen] = useState(false)
  const [eventTarget, setEventTarget] = useState<BackendProductionOrder | null>(null)
  const [events, setEvents] = useState<BackendPipelineEventLog[]>([])

  const [fileDrawer, setFileDrawer] = useState<{ entityType: string; entityId: string; title: string } | null>(null)
  const [scannerOpen, setScannerOpen] = useState(false)
  const [qrLabelTarget, setQrLabelTarget] = useState<(typeof packingLists)[number] | null>(null)

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [ords, qcs, pls, boms, prds, whs, emps] = await Promise.all([
        productionApi.getOrders().catch(() => []),
        productionApi.getQcReports().catch(() => []),
        productionApi.getPackingLists().catch(() => []),
        pipelineApi.getBomItems().catch(() => []),
        inventoryApi.getProducts().catch(() => []),
        inventoryApi.getWarehouses().catch(() => []),
        hrmApi.getEmployees().catch(() => []),
      ])
      setOrders(ords || [])
      setQcReports(
        (qcs || []).map((q) => ({
          id: `QC-${q.id}`,
          reportNo: q.reportNo,
          poNumber: q.poNumber,
          buyer: q.buyerName,
          inspectionType: q.inspectionType as QcReportItem['inspectionType'],
          inspectorName: q.inspectorName,
          inspectionDate: q.inspectionDate,
          inspectedQty: q.inspectedQty,
          majorDefects: q.majorDefects,
          minorDefects: q.minorDefects,
          result: q.result as QcReportItem['result'],
          remarks: q.remarks,
        }))
      )
      setPackingLists(
        (pls || []).map((p) => ({
          id: `PL-${p.id}`,
          packingListNo: p.packingListNo,
          poNumber: p.poNumber,
          buyer: p.buyerName,
          totalCartons: p.totalCartons,
          totalPcs: p.totalUnits,
          grossWeightKg: p.grossWeightKg,
          netWeightKg: p.netWeightKg,
          cbmVolume: p.cbm,
          status: p.status as PackingListSummary['status'],
          batchNumber: p.batchNumber,
          barcodeValue: p.barcodeValue,
          recommendedMaterialName: p.recommendedMaterialName,
        }))
      )
      setBomItems(boms || [])
      setProducts(prds || [])
      setWarehouses(whs || [])
      setEmployees(emps || [])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const employeeOptions = useMemo(
    () => employees.map((e) => ({ value: e.name, label: `${e.name} (${e.empCode || `EMP-${e.id}`})` })),
    [employees]
  )

  const openPoDrawer = () => {
    const firstStyle = styles[0]
    const firstBuyer = buyers.find((b) => b.id === firstStyle?.buyerId)
    poForm.resetFields()
    poForm.setFieldsValue({
      styleId: firstStyle?.id,
      factoryId: factories[0]?.id,
      orderQty: 1000,
      targetDate: dayjs().add(30, 'day'),
      destinationCountry: firstBuyer?.country || 'Germany',
      deliveryPriority: 'STANDARD',
      unitWeightKg: 0.45,
      isFragile: false,
      unitPrice: firstStyle?.targetFob || 14.5,
    })
    setPoDrawerOpen(true)
  }

  const handleCreatePo = async () => {
    try {
      const vals = await poForm.validateFields()
      const s = styles.find((x) => x.id === vals.styleId)
      const f = factories.find((x) => x.id === vals.factoryId)
      const b = buyers.find((x) => x.id === s?.buyerId)
      if (!s || !f) {
        notifyError('Select a valid Style and Factory')
        return
      }
      const targetStr = dayjs(vals.targetDate).format('YYYY-MM-DD')
      const ok = await confirmAction(
        'Place Production Order?',
        `Allocate ${Number(vals.orderQty).toLocaleString()} pcs of ${s.styleNo} to ${f.name} (Ex-Factory ${targetStr})?`,
        'Place Order'
      )
      if (!ok) return

      const poCode = `PO-${Date.now().toString().slice(-5)}`
      await productionApi.saveOrder({
        poNumber: poCode,
        styleId: s.id,
        styleNo: s.styleNo,
        buyerId: b?.id,
        buyerName: b?.name || 'Buyer',
        itemName: s.name,
        factoryId: f.id,
        factoryName: f.name,
        orderQty: Number(vals.orderQty),
        targetShipDate: targetStr,
        destinationCountry: vals.destinationCountry,
        deliveryPriority: vals.deliveryPriority,
        unitWeightKg: Number(vals.unitWeightKg || 0.45),
        isFragile: Boolean(vals.isFragile),
        unitPrice: Number(vals.unitPrice || s.targetFob || 12),
        cuttingQty: 0,
        sewingQty: 0,
        finishingQty: 0,
        packedQty: 0,
        status: 'Order Placed',
      })
      notifySuccess(`Production Order ${poCode} created`)
      setPoDrawerOpen(false)
      loadData()
    } catch (err) {
      if (err instanceof Error) notifyError(err.message)
    }
  }

  const openBomDrawer = () => {
    bomForm.resetFields()
    bomForm.setFieldsValue({
      styleId: styles[0]?.id,
      rawMaterialProductId: products[0]?.id,
      qtyPerUnit: 0.35,
      wastagePct: 5,
      unit: products[0]?.unit || 'KG',
    })
    setBomDrawerOpen(true)
  }

  const handleSaveBom = async () => {
    try {
      const vals = await bomForm.validateFields()
      const prod = products.find((p) => p.id === vals.rawMaterialProductId)
      if (!prod) {
        notifyError('Select a raw material product')
        return
      }
      await pipelineApi.saveBomItem({
        styleId: vals.styleId,
        rawMaterialProductId: prod.id,
        rawMaterialName: prod.name,
        qtyPerUnit: Number(vals.qtyPerUnit),
        wastagePct: Number(vals.wastagePct || 0),
        unit: vals.unit || prod.unit || 'KG',
      })
      notifySuccess('BOM raw material rule saved')
      setBomDrawerOpen(false)
      loadData()
    } catch (err) {
      if (err instanceof Error) notifyError(err.message)
    }
  }

  const openCompleteDrawer = (order: BackendProductionOrder) => {
    setCompleteTarget(order)
    completeForm.resetFields()
    completeForm.setFieldsValue({
      producedQty: order.orderQty,
      warehouseId: warehouses.find((w) => w.type === 'RAW_MATERIAL')?.id || warehouses[0]?.id,
    })
    setCompleteDrawerOpen(true)
  }

  const handleCompleteProduction = async () => {
    if (!completeTarget?.id) return
    try {
      const vals = await completeForm.validateFields()
      const ok = await confirmAction(
        `Complete Production for ${completeTarget.poNumber}?`,
        `This will deduct BOM raw materials from Inventory, mark ${vals.producedQty} pcs as COMPLETED, and auto-create a QC_PENDING inspection task.`,
        'Complete & Deduct BOM'
      )
      if (!ok) return
      const res = await pipelineApi.completeProduction(completeTarget.id, {
        producedQty: Number(vals.producedQty),
        warehouseId: vals.warehouseId,
      })
      notifySuccess(
        `Moved to QC_PENDING (${res.bomDeductionsCount ?? 0} BOM material(s) deducted from inventory)`
      )
      setCompleteDrawerOpen(false)
      loadData()
    } catch (err) {
      if (err instanceof Error) notifyError(err.message)
    }
  }

  const openQcDrawer = (order: BackendProductionOrder) => {
    setQcTarget(order)
    const pending = order.qcPendingQty || order.producedQty || order.orderQty || 0
    qcForm.resetFields()
    qcForm.setFieldsValue({
      inspectionType: 'Final Random (AQL 2.5)',
      inspectorName: employees[0]?.name || 'QC Inspector',
      aqlStandard: 'AQL 2.5 Normal',
      passedQty: pending,
      reworkQty: 0,
      rejectedQty: 0,
      remarks: '',
    })
    setQcDrawerOpen(true)
  }

  const handleSaveQc = async () => {
    if (!qcTarget?.id) return
    try {
      const vals = await qcForm.validateFields()
      const ok = await confirmAction(
        `Submit QC Inspection for ${qcTarget.poNumber}?`,
        `Passed: ${vals.passedQty} → READY_FOR_PACKING | Rework: ${vals.reworkQty} → Production | Rejected (Scrap): ${vals.rejectedQty}.`,
        'Submit QC'
      )
      if (!ok) return
      await pipelineApi.recordQcInspection(qcTarget.id, {
        passedQty: Number(vals.passedQty || 0),
        reworkQty: Number(vals.reworkQty || 0),
        rejectedQty: Number(vals.rejectedQty || 0),
        inspectorName: vals.inspectorName,
        inspectionType: vals.inspectionType,
        aqlStandard: vals.aqlStandard,
        remarks: vals.remarks,
      })
      notifySuccess('QC inspection recorded and quantities routed')
      setQcDrawerOpen(false)
      loadData()
    } catch (err) {
      if (err instanceof Error) notifyError(err.message)
    }
  }

  const openPackDrawer = (order: BackendProductionOrder) => {
    setPackTarget(order)
    packForm.resetFields()
    packForm.setFieldsValue({
      unitsPerCarton: 24,
      warehouseId: warehouses.find((w) => w.type === 'FINISHED_GOODS')?.id || warehouses[0]?.id,
      notes: '',
    })
    setPackDrawerOpen(true)
  }

  const handleSmartPack = async () => {
    if (!packTarget?.id) return
    try {
      const vals = await packForm.validateFields()
      const ok = await confirmAction(
        `Execute Smart Packaging for ${packTarget.poNumber}?`,
        `System will recommend optimal packaging material, deduct it from inventory, generate Batch & Barcode/QR, and move units to SELLABLE_FINISHED_GOODS.`,
        'Execute Smart Pack'
      )
      if (!ok) return
      const res = await pipelineApi.executeSmartPackaging(packTarget.id, {
        unitsPerCarton: Number(vals.unitsPerCarton || 24),
        warehouseId: vals.warehouseId,
        notes: vals.notes,
      })
      notifySuccess(
        `Packed with ${res.recommendedMaterial} · Batch: ${res.batchNumber} (SELLABLE_FINISHED_GOODS)`
      )
      setPackDrawerOpen(false)
      setActiveTab('packing')
      loadData()
    } catch (err) {
      if (err instanceof Error) notifyError(err.message)
    }
  }

  const openShipDrawer = (order: BackendProductionOrder) => {
    setShipTarget(order)
    shipForm.resetFields()
    shipForm.setFieldsValue({
      destinationCountry: order.destinationCountry || 'Germany',
      deliveryPriority: order.deliveryPriority || 'STANDARD',
      polPortName: ports[0]?.name || 'Chattogram Sea Port',
      podPortName: ports[1]?.name || 'Port of Hamburg',
      currency: activeCurrency.code,
    })
    setShipDrawerOpen(true)
  }

  const handleShipAndInvoice = async () => {
    if (!shipTarget?.id) return
    try {
      const vals = await shipForm.validateFields()
      const ok = await confirmAction(
        `Automate Shipment & Buyer Invoice for ${shipTarget.poNumber}?`,
        `Smart routing will select optimal carrier for ${vals.destinationCountry} (${vals.deliveryPriority}), generate Shipment + Tracking ID + Packing Slip + Buyer Invoice (${vals.currency}).`,
        'Book Shipment & Invoice'
      )
      if (!ok) return
      const res = await pipelineApi.automateShipmentAndInvoice(shipTarget.id, vals)
      notifySuccess(`Booked (${res.routingMode}): ${res.routingReason}`)
      setShipDrawerOpen(false)
      loadData()
    } catch (err) {
      if (err instanceof Error) notifyError(err.message)
    }
  }

  const openEventsDrawer = async (order: BackendProductionOrder) => {
    if (!order.id) return
    setEventTarget(order)
    const list = await pipelineApi.getOrderEvents(order.id).catch(() => [])
    setEvents(list || [])
    setEventDrawerOpen(true)
  }

  const orderColumns = useMemo<ColumnDef<BackendProductionOrder, unknown>[]>(
    () => [
      {
        accessorKey: 'poNumber',
        header: 'PO / Style',
        cell: ({ row }) => (
          <div>
            <code>{row.original.poNumber}</code>
            <div style={{ fontSize: 12, color: tokens.colors.textSecondary }}>
              {row.original.styleNo} · {row.original.itemName}
            </div>
          </div>
        ),
      },
      { accessorKey: 'buyerName', header: 'Buyer' },
      {
        accessorKey: 'orderQty',
        header: 'Qty Flow (Ord / QC / Pack)',
        cell: ({ row }) => (
          <span style={{ fontSize: 12 }}>
            <strong>{row.original.orderQty}</strong> / {row.original.qcPendingQty || 0} /{' '}
            {row.original.readyForPackingQty || 0} / {row.original.packedQty || 0}
          </span>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Pipeline Stage',
        cell: ({ row }) => <AppStatusBadge status={row.original.status} />,
      },
      {
        id: 'actions',
        header: 'Pipeline Actions',
        enableSorting: false,
        cell: ({ row }) => {
          const st = (row.original.status || '').toUpperCase()
          return (
            <Space size={4} wrap>
              {(st === 'ORDER PLACED' || st === 'ORDER CONFIRMED' || st === 'REWORK_REQUIRED') && (
                <Button size="small" type="primary" onClick={() => openCompleteDrawer(row.original)}>
                  1. Complete
                </Button>
              )}
              {(st === 'QC_PENDING' || (row.original.qcPendingQty || 0) > 0) && (
                <Button size="small" icon={<ShieldCheck size={13} />} onClick={() => openQcDrawer(row.original)}>
                  2. QC
                </Button>
              )}
              {(st === 'READY_FOR_PACKING' || (row.original.readyForPackingQty || 0) > 0) && (
                <Button size="small" icon={<PackageCheck size={13} />} onClick={() => openPackDrawer(row.original)}>
                  3. Smart Pack
                </Button>
              )}
              {st === 'PACKING_COMPLETED' && (
                <Button size="small" type="primary" icon={<Truck size={13} />} onClick={() => openShipDrawer(row.original)}>
                  4. Ship &amp; Invoice
                </Button>
              )}
              <Button size="small" icon={<History size={13} />} onClick={() => openEventsDrawer(row.original)} />
              {row.original.id && (
                <Button
                  size="small"
                  icon={<Paperclip size={13} />}
                  onClick={() => setFileDrawer({ entityType: 'PRODUCTION_ORDER', entityId: String(row.original.id), title: `Files · ${row.original.poNumber}` })}
                />
              )}
            </Space>
          )
        },
      },
    ],
    [tokens]
  )

  const bomColumns = useMemo<ColumnDef<BackendBomItem, unknown>[]>(
    () => [
      {
        accessorKey: 'styleId',
        header: 'Style',
        cell: ({ row }) => styles.find((s) => s.id === row.original.styleId)?.styleNo || `Style #${row.original.styleId}`,
      },
      { accessorKey: 'rawMaterialName', header: 'Raw Material' },
      { accessorKey: 'qtyPerUnit', header: 'Qty / Unit' },
      { accessorKey: 'wastagePct', header: 'Wastage %', cell: ({ row }) => `${row.original.wastagePct ?? 0}%` },
      { accessorKey: 'unit', header: 'Unit' },
    ],
    [styles]
  )

  const qcColumns = useMemo<ColumnDef<QcReportItem, unknown>[]>(
    () => [
      { accessorKey: 'reportNo', header: 'Report No', cell: ({ row }) => <code>{row.original.reportNo}</code> },
      { accessorKey: 'poNumber', header: 'PO No' },
      { accessorKey: 'inspectionType', header: 'Stage' },
      { accessorKey: 'inspectorName', header: 'Inspector' },
      { accessorKey: 'inspectedQty', header: 'Inspected' },
      {
        accessorKey: 'result',
        header: 'Result',
        cell: ({ row }) => <AppStatusBadge status={row.original.result} />,
      },
      {
        id: 'files',
        header: 'Files',
        enableSorting: false,
        cell: ({ row }) => (
          <Button
            size="small"
            icon={<Paperclip size={12} />}
            onClick={() => setFileDrawer({ entityType: 'QC_REPORT', entityId: row.original.id, title: `QC Files · ${row.original.reportNo}` })}
          >
            Files
          </Button>
        ),
      },
    ],
    []
  )

  const packingColumns = useMemo<ColumnDef<(typeof packingLists)[number], unknown>[]>(
    () => [
      { accessorKey: 'packingListNo', header: 'Packing List', cell: ({ row }) => <code>{row.original.packingListNo}</code> },
      { accessorKey: 'poNumber', header: 'PO No' },
      { accessorKey: 'batchNumber', header: 'Batch No', cell: ({ row }) => row.original.batchNumber ? <Tag color="blue">{row.original.batchNumber}</Tag> : '—' },
      { accessorKey: 'recommendedMaterialName', header: 'Smart Material', cell: ({ row }) => row.original.recommendedMaterialName || 'Standard Box' },
      { accessorKey: 'totalCartons', header: 'Cartons' },
      { accessorKey: 'totalPcs', header: 'Units' },
      { accessorKey: 'barcodeValue', header: 'Barcode / QR', cell: ({ row }) => row.original.barcodeValue ? <code>{row.original.barcodeValue}</code> : '—' },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <AppStatusBadge status={row.original.status} /> },
      {
        id: 'actions',
        header: 'Label & Files',
        enableSorting: false,
        cell: ({ row }) => (
          <Space size={4}>
            <QrBadgeButton onClick={() => setQrLabelTarget(row.original)} />
            <Button
              size="small"
              icon={<Paperclip size={12} />}
              onClick={() => setFileDrawer({ entityType: 'PACKING_LIST', entityId: row.original.id, title: `Packing Files · ${row.original.packingListNo}` })}
            />
          </Space>
        ),
      },
    ],
    []
  )

  const factoryColumns = useMemo<ColumnDef<(typeof factories)[number], unknown>[]>(
    () => [
      { accessorKey: 'code', header: 'Code', cell: ({ row }) => <code>{row.original.code}</code> },
      { accessorKey: 'name', header: 'Factory Name' },
      { accessorKey: 'location', header: 'Location' },
      { accessorKey: 'totalLines', header: 'Lines' },
      { accessorKey: 'efficiencyRate', header: 'Efficiency %', cell: ({ row }) => `${row.original.efficiencyRate}%` },
    ],
    []
  )

  const stageChartOption: EChartsOption = useMemo(() => {
    const qcPending = orders.reduce((a, o) => a + (o.qcPendingQty || 0), 0)
    const readyPack = orders.reduce((a, o) => a + (o.readyForPackingQty || 0), 0)
    const packed = orders.reduce((a, o) => a + (o.packedQty || 0), 0)
    const rework = orders.reduce((a, o) => a + (o.reworkQty || 0), 0)
    const scrap = orders.reduce((a, o) => a + (o.scrapQty || 0), 0)
    return {
      tooltip: { trigger: 'axis' },
      xAxis: { type: 'category', data: ['QC Pending', 'Ready Pack', 'Packed', 'Rework', 'Scrap'] },
      yAxis: { type: 'value' },
      series: [
        {
          type: 'bar',
          data: [qcPending, readyPack, packed, rework, scrap],
          itemStyle: { color: tokens.colors.primaryNavy, borderRadius: [4, 4, 0, 0] },
        },
      ],
    }
  }, [orders, tokens])

  return (
    <div className="page-stack">
      <AppPageHeader
        title="Production & Automated Fulfillment Pipeline"
        subtitle="BOM Raw Material Deduction → QC Inspection → Smart Packaging & Batch Barcode → Optimal Routing & Buyer Invoice"
        breadcrumbs={[{ title: 'Manufacturing' }, { title: 'Production Pipeline' }]}
        actions={
          <Space>
            <Button icon={<ScanLine size={14} />} onClick={() => setScannerOpen(true)}>
              Scan QR / Barcode
            </Button>
            <Button icon={<Layers size={14} />} onClick={openBomDrawer}>
              Add BOM Rule
            </Button>
            {can.insert('/production') && (
              <Button type="primary" icon={<Plus size={15} />} onClick={openPoDrawer}>
                Place Production Order
              </Button>
            )}
          </Space>
        }
      />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
        <AppKpiCard label="Total Ordered Units" value={orders.reduce((a, o) => a + (o.orderQty || 0), 0).toLocaleString()} icon={<Factory size={16} />} />
        <AppKpiCard label="QC Pending Units" value={orders.reduce((a, o) => a + (o.qcPendingQty || 0), 0).toLocaleString()} icon={<ShieldCheck size={16} />} accentColor={tokens.colors.warning} />
        <AppKpiCard label="Ready for Packing" value={orders.reduce((a, o) => a + (o.readyForPackingQty || 0), 0).toLocaleString()} icon={<PackageCheck size={16} />} accentColor={tokens.colors.accentTeal} />
        <AppKpiCard label="Packed Sellable Units" value={orders.reduce((a, o) => a + (o.packedQty || 0), 0).toLocaleString()} icon={<CheckCircle2 size={16} />} accentColor={tokens.colors.success} />
      </div>

      <AppCard title="Live Fulfillment Pipeline Breakdown">
        <AppChart option={stageChartOption} height={210} empty={orders.length === 0} />
      </AppCard>

      <AppCard styles={{ body: { padding: '12px 20px 20px' } }}>
        <Segmented
          value={activeTab}
          onChange={(v) => setActiveTab(v as typeof activeTab)}
          style={{ marginBottom: 14 }}
          options={[
            { value: 'orders', label: `Production Orders (${orders.length})` },
            { value: 'bom', label: `Bill of Materials (${bomItems.length})` },
            { value: 'qc', label: `QC Reports (${qcReports.length})` },
            { value: 'packing', label: `Smart Packing & Batches (${packingLists.length})` },
            { value: 'factories', label: `Factories (${factories.length})` },
          ]}
        />

        {activeTab === 'orders' && <AppTable columns={orderColumns} data={orders} loading={loading} searchPlaceholder="Search PO, style, buyer, status..." />}
        {activeTab === 'bom' && <AppTable columns={bomColumns} data={bomItems} loading={loading} searchPlaceholder="Search BOM raw materials..." />}
        {activeTab === 'qc' && <AppTable columns={qcColumns} data={qcReports} loading={loading} searchPlaceholder="Search QC reports..." />}
        {activeTab === 'packing' && <AppTable columns={packingColumns} data={packingLists} loading={loading} searchPlaceholder="Search batch, packing list, barcode..." />}
        {activeTab === 'factories' && <AppTable columns={factoryColumns} data={factories} loading={loading} searchPlaceholder="Search factories..." />}
      </AppCard>

      {/* Place PO Drawer */}
      <AppDrawer
        open={poDrawerOpen}
        onClose={() => setPoDrawerOpen(false)}
        title="Place Production Order"
        width={560}
        footer={
          <Space style={{ justifyContent: 'flex-end', width: '100%' }}>
            <Button onClick={() => setPoDrawerOpen(false)}>Cancel</Button>
            <Button type="primary" onClick={handleCreatePo}>Place Order</Button>
          </Space>
        }
      >
        <Form form={poForm} layout="vertical">
          <Form.Item name="styleId" label="Style" rules={[{ required: true }]}>
            <Select
              showSearch
              optionFilterProp="label"
              options={styles.map((s) => ({
                value: s.id,
                label: `${s.styleNo} — ${s.name} (${buyers.find((b) => b.id === s.buyerId)?.name || 'Buyer'})`,
              }))}
            />
          </Form.Item>
          <Form.Item name="factoryId" label="Manufacturing Factory" rules={[{ required: true }]}>
            <Select showSearch optionFilterProp="label" options={factories.map((f) => ({ value: f.id, label: `${f.name} (${f.location})` }))} />
          </Form.Item>
          <Row gutter={12}>
            <Col xs={12}>
              <Form.Item name="orderQty" label="Order Quantity (pcs)" rules={[{ required: true }]}>
                <InputNumber min={1} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={12}>
              <Form.Item name="targetDate" label="Target Ex-Factory Date" rules={[{ required: true }]}>
                <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col xs={12}>
              <Form.Item name="destinationCountry" label="Destination Country" rules={[{ required: true }]}>
                <Input placeholder="e.g. Germany, Bangladesh" />
              </Form.Item>
            </Col>
            <Col xs={12}>
              <Form.Item name="deliveryPriority" label="Delivery Priority">
                <Select
                  options={[
                    { value: 'STANDARD', label: 'Standard' },
                    { value: 'EXPRESS', label: 'Express / Air Priority' },
                    { value: 'URGENT', label: 'Urgent' },
                  ]}
                />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col xs={8}>
              <Form.Item name="unitWeightKg" label="Unit Weight (kg)">
                <InputNumber min={0.01} step={0.05} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={8}>
              <Form.Item name="unitPrice" label={`Unit Price (${activeCurrency.code})`}>
                <InputNumber min={0} step={0.5} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={8}>
              <Form.Item name="isFragile" label="Fragile / Heavy" valuePropName="checked">
                <Switch />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </AppDrawer>

      {/* BOM Drawer */}
      <AppDrawer
        open={bomDrawerOpen}
        onClose={() => setBomDrawerOpen(false)}
        title="Add Bill of Materials (BOM) Rule"
        footer={
          <Space style={{ justifyContent: 'flex-end', width: '100%' }}>
            <Button onClick={() => setBomDrawerOpen(false)}>Cancel</Button>
            <Button type="primary" onClick={handleSaveBom}>Save BOM Rule</Button>
          </Space>
        }
      >
        <Form form={bomForm} layout="vertical">
          <Form.Item name="styleId" label="Style" rules={[{ required: true }]}>
            <Select options={styles.map((s) => ({ value: s.id, label: `${s.styleNo} — ${s.name}` }))} />
          </Form.Item>
          <Form.Item name="rawMaterialProductId" label="Raw Material Product" rules={[{ required: true }]}>
            <Select showSearch optionFilterProp="label" options={products.map((p) => ({ value: p.id, label: `${p.name} (${p.unit})` }))} />
          </Form.Item>
          <Row gutter={12}>
            <Col xs={12}>
              <Form.Item name="qtyPerUnit" label="Qty Per Finished Unit" rules={[{ required: true }]}>
                <InputNumber min={0.001} step={0.05} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={12}>
              <Form.Item name="wastagePct" label="Wastage %">
                <InputNumber min={0} max={50} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </AppDrawer>

      {/* Step 1: Complete Production Drawer */}
      <AppDrawer
        open={completeDrawerOpen}
        onClose={() => setCompleteDrawerOpen(false)}
        title={`Step 1 · Complete Production (${completeTarget?.poNumber || ''})`}
        footer={
          <Space style={{ justifyContent: 'flex-end', width: '100%' }}>
            <Button onClick={() => setCompleteDrawerOpen(false)}>Cancel</Button>
            <Button type="primary" onClick={handleCompleteProduction}>Complete &amp; Move to QC</Button>
          </Space>
        }
      >
        <Form form={completeForm} layout="vertical">
          <Form.Item name="producedQty" label="Produced Quantity (pcs)" rules={[{ required: true }]}>
            <InputNumber min={1} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="warehouseId" label="Raw Material Warehouse (BOM Deduction)" rules={[{ required: true }]}>
            <Select options={warehouses.map((w) => ({ value: w.id, label: `${w.name} (${w.type})` }))} />
          </Form.Item>
        </Form>
      </AppDrawer>

      {/* Step 2: QC Inspection Drawer */}
      <AppDrawer
        open={qcDrawerOpen}
        onClose={() => setQcDrawerOpen(false)}
        title={`Step 2 · QC Inspection (${qcTarget?.poNumber || ''})`}
        width={520}
        footer={
          <Space style={{ justifyContent: 'flex-end', width: '100%' }}>
            <Button onClick={() => setQcDrawerOpen(false)}>Cancel</Button>
            <Button type="primary" onClick={handleSaveQc}>Submit QC Result</Button>
          </Space>
        }
      >
        <Form form={qcForm} layout="vertical">
          <Row gutter={12}>
            <Col xs={12}>
              <Form.Item name="inspectionType" label="Inspection Stage" rules={[{ required: true }]}>
                <Select options={[{ value: 'Final Random (AQL 2.5)', label: 'Final Random (AQL 2.5)' }, { value: 'Inline Audit', label: 'Inline Audit' }]} />
              </Form.Item>
            </Col>
            <Col xs={12}>
              <Form.Item name="inspectorName" label="Inspector (Employee)" rules={[{ required: true }]}>
                <Select showSearch optionFilterProp="label" options={employeeOptions} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col xs={8}>
              <Form.Item name="passedQty" label="Passed Qty" rules={[{ required: true }]}>
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={8}>
              <Form.Item name="reworkQty" label="Rework Qty" rules={[{ required: true }]}>
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={8}>
              <Form.Item name="rejectedQty" label="Scrap / Rejected" rules={[{ required: true }]}>
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="aqlStandard" label="AQL Standard">
            <Select options={[{ value: 'AQL 2.5 Normal', label: 'AQL 2.5 Normal' }, { value: 'AQL 1.5 Tight', label: 'AQL 1.5 Tight' }]} />
          </Form.Item>
          <Form.Item name="remarks" label="Inspection Remarks">
            <Input.TextArea rows={2} />
          </Form.Item>
          {qcTarget?.id && (
            <AppFileAttachments entityType="QC_REPORT" entityId={`PO-${qcTarget.id}`} title="QC Evidence Photos / Reports" />
          )}
        </Form>
      </AppDrawer>

      {/* Step 3: Smart Packaging Drawer */}
      <AppDrawer
        open={packDrawerOpen}
        onClose={() => setPackDrawerOpen(false)}
        title={`Step 3 · Smart Packaging (${packTarget?.poNumber || ''})`}
        footer={
          <Space style={{ justifyContent: 'flex-end', width: '100%' }}>
            <Button onClick={() => setPackDrawerOpen(false)}>Cancel</Button>
            <Button type="primary" onClick={handleSmartPack}>Pack &amp; Generate Batch</Button>
          </Space>
        }
      >
        <Form form={packForm} layout="vertical">
          <Form.Item name="unitsPerCarton" label="Units Per Carton" rules={[{ required: true }]}>
            <InputNumber min={1} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="warehouseId" label="Finished Goods Warehouse">
            <Select options={warehouses.map((w) => ({ value: w.id, label: `${w.name} (${w.type})` }))} />
          </Form.Item>
          <Form.Item name="notes" label="Packing Notes">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </AppDrawer>

      {/* Step 4: Smart Shipment & Invoice Drawer */}
      <AppDrawer
        open={shipDrawerOpen}
        onClose={() => setShipDrawerOpen(false)}
        title={`Step 4 · Smart Logistics & Invoice (${shipTarget?.poNumber || ''})`}
        footer={
          <Space style={{ justifyContent: 'flex-end', width: '100%' }}>
            <Button onClick={() => setShipDrawerOpen(false)}>Cancel</Button>
            <Button type="primary" onClick={handleShipAndInvoice}>Book Shipment &amp; Generate Invoice</Button>
          </Space>
        }
      >
        <Form form={shipForm} layout="vertical">
          <Row gutter={12}>
            <Col xs={12}>
              <Form.Item name="destinationCountry" label="Destination Country" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col xs={12}>
              <Form.Item name="deliveryPriority" label="Delivery Priority" rules={[{ required: true }]}>
                <Select options={[{ value: 'STANDARD', label: 'Standard' }, { value: 'EXPRESS', label: 'Express (Air)' }, { value: 'URGENT', label: 'Urgent' }]} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col xs={12}>
              <Form.Item name="polPortName" label="Origin Port (POL)">
                <Select options={ports.map((p) => ({ value: p.name, label: p.name }))} />
              </Form.Item>
            </Col>
            <Col xs={12}>
              <Form.Item name="podPortName" label="Destination Port (POD)">
                <Select options={ports.map((p) => ({ value: p.name, label: p.name }))} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="currency" label="Invoice Currency">
            <Input disabled />
          </Form.Item>
        </Form>
      </AppDrawer>

      {/* Pipeline Event History Drawer */}
      <AppDrawer
        open={eventDrawerOpen}
        onClose={() => setEventDrawerOpen(false)}
        title={`Pipeline Audit Log · ${eventTarget?.poNumber || ''}`}
      >
        <Timeline
          items={events.map((ev) => ({
            color: ev.stage === 'SHIPMENT' ? 'green' : 'blue',
            children: (
              <div>
                <strong>[{ev.stage}] {ev.eventType}</strong>
                <div style={{ fontSize: 12 }}>{ev.summary}</div>
                <div style={{ fontSize: 11, color: tokens.colors.textSecondary }}>
                  By {ev.triggeredBy || 'System'}
                </div>
              </div>
            ),
          }))}
        />
      </AppDrawer>

      <AppFileDrawer
        open={!!fileDrawer}
        onClose={() => setFileDrawer(null)}
        entityType={fileDrawer?.entityType || 'PRODUCTION_ORDER'}
        entityId={fileDrawer?.entityId}
        title={fileDrawer?.title || 'Attachments'}
      />

      <BarcodeScannerModal open={scannerOpen} onClose={() => setScannerOpen(false)} />

      {qrLabelTarget && (
        <BarcodeQrLabelModal
          open={!!qrLabelTarget}
          onClose={() => setQrLabelTarget(null)}
          batchNumber={qrLabelTarget.batchNumber || qrLabelTarget.packingListNo}
          barcodeValue={qrLabelTarget.barcodeValue || `${qrLabelTarget.poNumber}|${qrLabelTarget.packingListNo}`}
          poNumber={qrLabelTarget.poNumber}
          buyerName={qrLabelTarget.buyer}
          totalCartons={qrLabelTarget.totalCartons}
          totalUnits={qrLabelTarget.totalPcs}
          materialName={qrLabelTarget.recommendedMaterialName}
        />
      )}
    </div>
  )
}
