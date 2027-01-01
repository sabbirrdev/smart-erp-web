import { useState, useMemo, useEffect, useCallback } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { Ship, Plus, FileText, Anchor, CheckCircle2, ArrowRight, Paperclip, ScanLine } from 'lucide-react'
import { Button, Col, DatePicker, Form, Input, Row, Segmented, Select, Space } from 'antd'
import dayjs from 'dayjs'
import {
  AppCard,
  AppDrawer,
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
  useTheme,
} from '../../design-system'
import { useAuth } from '../../platform/useAuth'
import { useRelationalDb } from '../../platform/useRelationalDb'
import { ShipmentItem, ShippingDocument } from '../../types/erp'
import { logisticsApi, productionApi, type BackendProductionOrder } from '../../services/api'

export default function LogisticsModule() {
  const { can } = useAuth()
  const { tokens } = useTheme()
  const { ports, shippingLines, buyers } = useRelationalDb()
  const [activeTab, setActiveTab] = useState<'tracking' | 'docs'>('tracking')
  const [loading, setLoading] = useState(false)
  const [shipments, setShipments] = useState<ShipmentItem[]>([])
  const [docs, setDocs] = useState<ShippingDocument[]>([])
  const [prodOrders, setProdOrders] = useState<BackendProductionOrder[]>([])
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [form] = Form.useForm()
  const [fileDrawer, setFileDrawer] = useState<{ entityType: string; entityId: string; title: string } | null>(null)
  const [scannerOpen, setScannerOpen] = useState(false)
  const [qrShipment, setQrShipment] = useState<ShipmentItem | null>(null)

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [ships, dcs, ords] = await Promise.all([
        logisticsApi.getShipments().catch(() => []),
        logisticsApi.getDocuments().catch(() => []),
        productionApi.getOrders().catch(() => []),
      ])
      setShipments(
        (ships || []).map((s) => ({
          id: String(s.id ?? s.shipmentRef),
          shipmentNo: s.shipmentRef,
          poNumbers: s.poNumber ? [s.poNumber] : [],
          buyer: s.buyerName,
          consignee: s.buyerName,
          destinationPort: s.podPortName,
          shippingLine: s.carrierName,
          forwarder: s.carrierName,
          containerNo: s.containerNo,
          sealNo: 'SL-SEALED',
          mode: 'Ocean Freight (FCL)',
          etd: s.etd,
          eta: s.eta,
          currentMilestone: (s.customsStatus || 'Booking Confirmed') as ShipmentItem['currentMilestone'],
          status: (s.status || 'Pending Docs') as ShipmentItem['status'],
          commercialInvoiceNo: s.commercialInvoiceNo || '',
          blNo: s.blNumber || '',
        }))
      )
      setDocs(
        (dcs || []).map((d) => ({
          id: `DOC-${d.id}`,
          docType: d.docType as ShippingDocument['docType'],
          docNumber: d.docNumber,
          shipmentNo: d.shipmentRef,
          buyer: d.buyerName,
          issueDate: d.issueDate,
          status: d.status as ShippingDocument['status'],
        }))
      )
      setProdOrders(ords || [])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const openCreateDrawer = () => {
    form.resetFields()
    form.setFieldsValue({
      buyerId: buyers[0]?.id,
      poNumber: prodOrders[0]?.poNumber,
      shippingLineId: shippingLines[0]?.id,
      polPortId: ports[0]?.id,
      podPortId: ports[1]?.id || ports[0]?.id,
      etd: dayjs().add(3, 'day'),
      eta: dayjs().add(28, 'day'),
    })
    setDrawerOpen(true)
  }

  const handleCreateShipment = async () => {
    try {
      const vals = await form.validateFields()
      const b = buyers.find((x) => x.id === vals.buyerId)
      const sl = shippingLines.find((x) => x.id === vals.shippingLineId)
      const pol = ports.find((x) => x.id === vals.polPortId)
      const pod = ports.find((x) => x.id === vals.podPortId)
      const etdStr = dayjs(vals.etd).format('YYYY-MM-DD')
      const etaStr = dayjs(vals.eta).format('YYYY-MM-DD')

      const ok = await confirmAction(
        'Confirm Export Shipment Booking?',
        `Book container ${vals.containerNo} via ${sl?.name || 'Carrier'} from ${pol?.name || 'Origin'} to ${pod?.name || 'Destination'} (ETD: ${etdStr})?`,
        'Confirm Booking'
      )
      if (!ok) return

      const code = `SH-${Date.now().toString().slice(-6)}`
      await logisticsApi.saveShipment({
        shipmentRef: code,
        poNumber: vals.poNumber || 'N/A',
        buyerName: b?.name || 'Buyer',
        carrierName: sl?.name || 'Carrier',
        polPortName: pol?.name || 'Origin Port',
        podPortName: pod?.name || 'Destination Port',
        containerNo: vals.containerNo,
        blNumber: vals.blNumber || `${sl?.code || 'BL'}-${Date.now().toString().slice(-5)}`,
        commercialInvoiceNo: vals.commercialInvoiceNo || `INV-${Date.now().toString().slice(-5)}`,
        etd: etdStr,
        eta: etaStr,
        customsStatus: 'Booking Confirmed',
        status: 'Pending Docs',
      })
      notifySuccess(`Shipment ${code} saved`)
      setDrawerOpen(false)
      loadData()
    } catch (err) {
      if (err instanceof Error) notifyError(err.message)
    }
  }

  const handleUpdateMilestone = async (shipment: ShipmentItem, newStatus: string, milestone: string) => {
    const ok = await confirmAction(
      `Update Shipment ${shipment.shipmentNo}?`,
      `Transition status to "${newStatus}" (${milestone})?`,
      'Update Status'
    )
    if (!ok) return
    const rawId = parseInt(String(shipment.id).replace(/\D/g, '') || '0', 10)
    if (!rawId) {
      notifyError('Invalid shipment ID')
      return
    }
    try {
      await logisticsApi.updateShipmentStatus(rawId, newStatus, milestone)
      notifySuccess(`Shipment updated to ${newStatus}`)
      loadData()
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Failed to update shipment')
    }
  }

  const shipmentColumns = useMemo<ColumnDef<ShipmentItem, unknown>[]>(
    () => [
      {
        accessorKey: 'shipmentNo',
        header: 'Shipment / Container',
        cell: ({ row }) => (
          <div>
            <code>{row.original.shipmentNo}</code>
            <div style={{ fontSize: 12, color: tokens.colors.textSecondary }}>{row.original.containerNo}</div>
          </div>
        ),
      },
      { accessorKey: 'buyer', header: 'Buyer' },
      { accessorKey: 'destinationPort', header: 'Destination Port' },
      { accessorKey: 'shippingLine', header: 'Carrier' },
      {
        id: 'schedule',
        header: 'ETD / ETA',
        cell: ({ row }) => (
          <span style={{ fontSize: 12 }}>
            {row.original.etd} → {row.original.eta}
          </span>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => <AppStatusBadge status={row.original.status} />,
      },
      {
        id: 'actions',
        header: 'Milestone Action',
        enableSorting: false,
        cell: ({ row }) => (
          <Space size={6}>
            {row.original.status === 'Pending Docs' && (
              <Button
                size="small"
                icon={<ArrowRight size={13} />}
                onClick={() => handleUpdateMilestone(row.original, 'In Transit', 'Vessel Departed')}
              >
                Dispatch
              </Button>
            )}
            {row.original.status === 'In Transit' && (
              <Button
                size="small"
                type="primary"
                icon={<CheckCircle2 size={13} />}
                onClick={() => handleUpdateMilestone(row.original, 'Delivered', 'POD Signed')}
              >
                Deliver
              </Button>
            )}
            <QrBadgeButton label="QR" onClick={() => setQrShipment(row.original)} />
            <Button
              size="small"
              icon={<Paperclip size={13} />}
              onClick={() => setFileDrawer({ entityType: 'SHIPMENT', entityId: row.original.id, title: `Shipment Files · ${row.original.shipmentNo}` })}
            >
              Files
            </Button>
          </Space>
        ),
      },
    ],
    [tokens]
  )

  const docColumns = useMemo<ColumnDef<ShippingDocument, unknown>[]>(
    () => [
      { accessorKey: 'docNumber', header: 'Document No', cell: ({ row }) => <code>{row.original.docNumber}</code> },
      { accessorKey: 'docType', header: 'Document Type' },
      { accessorKey: 'shipmentNo', header: 'Shipment Ref' },
      { accessorKey: 'buyer', header: 'Buyer' },
      { accessorKey: 'issueDate', header: 'Issue Date' },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => <AppStatusBadge status={row.original.status} />,
      },
      {
        id: 'files',
        header: 'Files',
        enableSorting: false,
        cell: ({ row }) => (
          <Button
            size="small"
            icon={<Paperclip size={12} />}
            onClick={() => setFileDrawer({ entityType: 'LOGISTICS_DOCUMENT', entityId: row.original.id, title: `Document · ${row.original.docNumber}` })}
          >
            Files
          </Button>
        ),
      },
    ],
    []
  )

  return (
    <div className="page-stack">
      <AppPageHeader
        title="Logistics & Export Shipping"
        subtitle="Container booking, port-to-port scheduling, export documents, and milestone tracking"
        breadcrumbs={[{ title: 'Supply Chain' }, { title: 'Logistics' }]}
        actions={
          <Space>
            <Button icon={<ScanLine size={15} />} onClick={() => setScannerOpen(true)}>
              Scan Tracking / QR
            </Button>
            {can.insert('/logistics') && (
              <Button type="primary" icon={<Plus size={15} />} onClick={openCreateDrawer}>
                Book Shipment Container
              </Button>
            )}
          </Space>
        }
      />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
        <AppKpiCard label="Total Shipments" value={shipments.length} icon={<Ship size={16} />} />
        <AppKpiCard label="In Transit" value={shipments.filter((s) => s.status === 'In Transit').length} icon={<Anchor size={16} />} accentColor={tokens.colors.accentTeal} />
        <AppKpiCard label="Delivered" value={shipments.filter((s) => s.status === 'Delivered').length} icon={<CheckCircle2 size={16} />} accentColor={tokens.colors.success} />
        <AppKpiCard label="Shipping Documents" value={docs.length} icon={<FileText size={16} />} />
      </div>

      <AppCard styles={{ body: { padding: '12px 20px 20px' } }}>
        <Segmented
          value={activeTab}
          onChange={(v) => setActiveTab(v as typeof activeTab)}
          style={{ marginBottom: 14 }}
          options={[
            { value: 'tracking', label: `Shipments & Containers (${shipments.length})` },
            { value: 'docs', label: `Shipping Documents (${docs.length})` },
          ]}
        />

        {activeTab === 'tracking' && (
          <AppTable columns={shipmentColumns} data={shipments} loading={loading} searchPlaceholder="Search shipment, buyer, container, port..." />
        )}
        {activeTab === 'docs' && (
          <AppTable columns={docColumns} data={docs} loading={loading} searchPlaceholder="Search document no, shipment, buyer..." />
        )}
      </AppCard>

      <AppDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Book Export Shipment Container"
        width={560}
        footer={
          <Space style={{ justifyContent: 'flex-end', width: '100%' }}>
            <Button onClick={() => setDrawerOpen(false)}>Cancel</Button>
            <Button type="primary" onClick={handleCreateShipment}>Confirm Booking</Button>
          </Space>
        }
      >
        <Form form={form} layout="vertical">
          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item name="buyerId" label="Buyer" rules={[{ required: true }]}>
                <Select
                  showSearch
                  optionFilterProp="label"
                  options={buyers.map((b) => ({ value: b.id, label: `${b.name} (${b.country})` }))}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="poNumber" label="Production Order (Optional)">
                <Select
                  allowClear
                  showSearch
                  optionFilterProp="label"
                  placeholder="Link Production Order"
                  options={prodOrders.map((o) => ({ value: o.poNumber, label: `${o.poNumber} — ${o.styleNo}` }))}
                />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item name="polPortId" label="Origin Port (POL)" rules={[{ required: true }]}>
                <Select
                  showSearch
                  optionFilterProp="label"
                  options={ports.map((p) => ({ value: p.id, label: `${p.name} (${p.code})` }))}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="podPortId" label="Destination Port (POD)" rules={[{ required: true }]}>
                <Select
                  showSearch
                  optionFilterProp="label"
                  options={ports.map((p) => ({ value: p.id, label: `${p.name} (${p.code})` }))}
                />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item name="shippingLineId" label="Shipping Line / Carrier" rules={[{ required: true }]}>
                <Select
                  showSearch
                  optionFilterProp="label"
                  options={shippingLines.map((sl) => ({ value: sl.id, label: `${sl.name} (${sl.type})` }))}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="containerNo" label="Container Number" rules={[{ required: true }]}>
                <Input placeholder="e.g. MSKU-9820192" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item name="etd" label="ETD (Estimated Departure)" rules={[{ required: true }]}>
                <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="eta" label="ETA (Estimated Arrival)" rules={[{ required: true }]}>
                <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item name="blNumber" label="Bill of Lading (B/L) No">
                <Input placeholder="Optional B/L reference" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="commercialInvoiceNo" label="Commercial Invoice No">
                <Input placeholder="Optional Invoice ref" />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </AppDrawer>

      <AppFileDrawer
        open={!!fileDrawer}
        onClose={() => setFileDrawer(null)}
        entityType={fileDrawer?.entityType || 'SHIPMENT'}
        entityId={fileDrawer?.entityId}
        title={fileDrawer?.title || 'Shipment Documents'}
      />

      <BarcodeScannerModal open={scannerOpen} onClose={() => setScannerOpen(false)} />

      {qrShipment && (
        <BarcodeQrLabelModal
          open={!!qrShipment}
          onClose={() => setQrShipment(null)}
          title={`Shipment Tracking Label · ${qrShipment.shipmentNo}`}
          batchNumber={qrShipment.shipmentNo}
          barcodeValue={`${qrShipment.shipmentNo}|${qrShipment.containerNo}|${qrShipment.destinationPort}`}
          poNumber={qrShipment.poNumbers.join(', ')}
          buyerName={qrShipment.buyer}
          materialName={`${qrShipment.shippingLine} · ${qrShipment.destinationPort}`}
        />
      )}
    </div>
  )
}
