import React, { useEffect, useRef, useState } from 'react'
import { Button, Descriptions, Divider, Input, Space, Tag, Typography } from 'antd'
import JsBarcode from 'jsbarcode'
import { QRCodeSVG } from 'qrcode.react'
import { Camera, Printer, QrCode, ScanLine, Search } from 'lucide-react'
import { pipelineApi } from '../../services/api'
import { useTheme } from '../hooks/useTheme'
import { notifyError } from '../utils/uiFeedback'
import { AppModal } from './AppModal'
import { AppStatusBadge } from './AppStatusBadge'

export interface BarcodeQrLabelProps {
  open: boolean
  onClose: () => void
  title?: string
  batchNumber: string
  barcodeValue: string
  poNumber?: string
  buyerName?: string
  totalCartons?: number
  totalUnits?: number
  materialName?: string
}

export const BarcodeQrLabelModal: React.FC<BarcodeQrLabelProps> = ({
  open,
  onClose,
  title = 'Batch Barcode & QR Code Label',
  batchNumber,
  barcodeValue,
  poNumber,
  buyerName,
  totalCartons,
  totalUnits,
  materialName,
}) => {
  const { tokens } = useTheme()
  const barcodeSvgRef = useRef<SVGSVGElement | null>(null)
  const printAreaRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (open && barcodeSvgRef.current && (batchNumber || barcodeValue)) {
      try {
        JsBarcode(barcodeSvgRef.current, batchNumber || barcodeValue, {
          format: 'CODE128',
          lineColor: '#17324D',
          width: 1.8,
          height: 54,
          displayValue: true,
          fontSize: 12,
        })
      } catch {
        // ignore invalid chars
      }
    }
  }, [open, batchNumber, barcodeValue])

  const handlePrint = () => {
    if (!printAreaRef.current) return
    const w = window.open('', '_blank', 'width=540,height=640')
    if (!w) return
    w.document.write(`
      <html><head><title>Label - ${batchNumber}</title>
      <style>body{font-family:Roboto,Arial,sans-serif;padding:24px;color:#17324D;} .box{border:1px solid #cbd5e1;padding:18px;border-radius:6px;text-align:center;}</style>
      </head><body><div class="box">${printAreaRef.current.innerHTML}</div></body></html>
    `)
    w.document.close()
    w.focus()
    w.print()
  }

  return (
    <AppModal
      open={open}
      onCancel={onClose}
      title={title}
      width={520}
      footer={
        <Space>
          <Button onClick={onClose}>Close</Button>
          <Button type="primary" icon={<Printer size={14} />} onClick={handlePrint}>
            Print Label
          </Button>
        </Space>
      }
    >
      <div
        ref={printAreaRef}
        style={{
          border: `1px solid ${tokens.colors.border}`,
          borderRadius: 6,
          padding: 16,
          background: '#FFFFFF',
          color: '#17324D',
          textAlign: 'center',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <strong style={{ fontSize: 14 }}>ZANJ ERP · FINISHED GOODS</strong>
          <Tag color="blue">{batchNumber}</Tag>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 20, flexWrap: 'wrap', margin: '12px 0' }}>
          <QRCodeSVG value={barcodeValue || batchNumber} size={116} level="M" />
          <svg ref={barcodeSvgRef} />
        </div>

        <Divider style={{ margin: '10px 0' }} />
        <Descriptions size="small" column={2} bordered>
          <Descriptions.Item label="PO Number">{poNumber || '—'}</Descriptions.Item>
          <Descriptions.Item label="Buyer">{buyerName || '—'}</Descriptions.Item>
          <Descriptions.Item label="Cartons">{totalCartons ?? '—'}</Descriptions.Item>
          <Descriptions.Item label="Total Units">{totalUnits?.toLocaleString() ?? '—'} pcs</Descriptions.Item>
          <Descriptions.Item label="Packaging" span={2}>
            {materialName || 'Standard Export Box'}
          </Descriptions.Item>
          <Descriptions.Item label="QR Payload" span={2}>
            <code>{barcodeValue}</code>
          </Descriptions.Item>
        </Descriptions>
      </div>
    </AppModal>
  )
}

export interface BarcodeScannerModalProps {
  open: boolean
  onClose: () => void
}

export const BarcodeScannerModal: React.FC<BarcodeScannerModalProps> = ({ open, onClose }) => {
  const { tokens } = useTheme()
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<Record<string, any> | null>(null)
  const [cameraActive, setCameraActive] = useState(false)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    setCameraActive(false)
  }

  useEffect(() => {
    if (!open) {
      stopCamera()
      setResult(null)
    }
  }, [open])

  const handleLookup = async (scanCode?: string) => {
    const q = (scanCode ?? code).trim()
    if (!q) return
    setLoading(true)
    try {
      const data = await pipelineApi.scanCodeLookup(q)
      setResult(data)
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Scan lookup failed')
    } finally {
      setLoading(false)
    }
  }

  const startCameraScan = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
      streamRef.current = stream
      setCameraActive(true)
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream
        }
      }, 100)

      const BarcodeDetectorCtor = (window as unknown as { BarcodeDetector?: new (opts: { formats: string[] }) => { detect: (src: HTMLVideoElement) => Promise<Array<{ rawValue: string }>> } }).BarcodeDetector
      if (BarcodeDetectorCtor) {
        const detector = new BarcodeDetectorCtor({ formats: ['qr_code', 'code_128', 'ean_13'] })
        const timer = setInterval(async () => {
          if (!videoRef.current || !streamRef.current) {
            clearInterval(timer)
            return
          }
          try {
            const codes = await detector.detect(videoRef.current)
            if (codes.length > 0 && codes[0].rawValue) {
              clearInterval(timer)
              stopCamera()
              setCode(codes[0].rawValue)
              handleLookup(codes[0].rawValue)
            }
          } catch {
            // keep scanning
          }
        }, 400)
      }
    } catch {
      notifyError('Camera unavailable or permission denied. You can scan with a USB scanner or enter the code manually.')
    }
  }

  return (
    <AppModal open={open} onCancel={onClose} title="Scan / Lookup Barcode, QR, Batch or Tracking ID" width={620} footer={null}>
      <Space direction="vertical" style={{ width: '100%' }} size={12}>
        <Space.Compact style={{ width: '100%' }}>
          <Input
            autoFocus
            prefix={<ScanLine size={15} style={{ color: tokens.colors.textSecondary }} />}
            placeholder="Scan with USB barcode/QR scanner or enter Batch / PO / Tracking ID..."
            value={code}
            onChange={(e) => setCode(e.target.value)}
            onPressEnter={() => handleLookup()}
          />
          <Button type="primary" icon={<Search size={14} />} loading={loading} onClick={() => handleLookup()}>
            Lookup
          </Button>
          <Button icon={<Camera size={14} />} onClick={cameraActive ? stopCamera : startCameraScan}>
            {cameraActive ? 'Stop Camera' : 'Camera'}
          </Button>
        </Space.Compact>

        {cameraActive && (
          <div style={{ textAlign: 'center', background: '#000', borderRadius: 6, overflow: 'hidden' }}>
            <video ref={videoRef} autoPlay playsInline style={{ width: '100%', maxHeight: 240 }} />
          </div>
        )}

        {result && !result.found && (
          <Typography.Text type="danger">
            No matching Batch, Production Order, Packing List, or Shipment found for "{result.scannedCode}".
          </Typography.Text>
        )}

        {result && result.found && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {result.order && (
              <Descriptions title="Production Order" size="small" bordered column={2}>
                <Descriptions.Item label="PO Number"><code>{result.order.poNumber}</code></Descriptions.Item>
                <Descriptions.Item label="Status"><AppStatusBadge status={result.order.status} /></Descriptions.Item>
                <Descriptions.Item label="Style">{result.order.styleNo} — {result.order.itemName}</Descriptions.Item>
                <Descriptions.Item label="Buyer">{result.order.buyerName}</Descriptions.Item>
              </Descriptions>
            )}
            {result.packingList && (
              <Descriptions title="Batch & Smart Packaging" size="small" bordered column={2}>
                <Descriptions.Item label="Batch No"><Tag color="blue">{result.packingList.batchNumber || '—'}</Tag></Descriptions.Item>
                <Descriptions.Item label="Packing List">{result.packingList.packingListNo}</Descriptions.Item>
                <Descriptions.Item label="Cartons / Units">{result.packingList.totalCartons} cartons / {result.packingList.totalUnits} pcs</Descriptions.Item>
                <Descriptions.Item label="Inventory Status">{result.packingList.inventoryStatus || 'SELLABLE_FINISHED_GOODS'}</Descriptions.Item>
              </Descriptions>
            )}
            {result.shipment && (
              <Descriptions title="Logistics & Tracking" size="small" bordered column={2}>
                <Descriptions.Item label="Tracking ID"><Tag color="green">{result.shipment.trackingId || result.shipment.shipmentRef}</Tag></Descriptions.Item>
                <Descriptions.Item label="Carrier">{result.shipment.carrierName}</Descriptions.Item>
                <Descriptions.Item label="Destination">{result.shipment.podPortName}</Descriptions.Item>
                <Descriptions.Item label="Status"><AppStatusBadge status={result.shipment.status} /></Descriptions.Item>
              </Descriptions>
            )}
          </div>
        )}
      </Space>
    </AppModal>
  )
}

export const QrBadgeButton: React.FC<{ onClick: () => void; label?: string }> = ({ onClick, label = 'QR / Barcode' }) => (
  <Button size="small" icon={<QrCode size={13} />} onClick={onClick}>
    {label}
  </Button>
)
