import { useCallback, useEffect, useMemo, useState } from 'react'
import { App as AntdApp, Form } from 'antd'
import {
  hrmApi,
  inventoryApi,
  procurementApi,
  type BackendEmployee,
  type GoodsReceipt,
  type GRNItem,
  type POItem,
  type PRItem,
  type Product,
  type PurchaseOrder,
  type PurchaseRequisition,
  type Warehouse,
} from '../../../services/api'
import { confirmAction } from '../../../design-system'
import { useRelationalDb } from '../../../platform/useRelationalDb'

export function useProcurementViewModel() {
  const { message } = AntdApp.useApp()
  const { departments, suppliers } = useRelationalDb()

  const [loading, setLoading] = useState(false)
  const [requisitions, setRequisitions] = useState<PurchaseRequisition[]>([])
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([])
  const [goodsReceipts, setGoodsReceipts] = useState<GoodsReceipt[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [warehouses, setWarehouses] = useState<Warehouse[]>([])
  const [employees, setEmployees] = useState<BackendEmployee[]>([])

  const [prSearch, setPrSearch] = useState('')
  const [poSearch, setPoSearch] = useState('')

  // PR Drawer
  const [prDrawerOpen, setPrDrawerOpen] = useState(false)
  const [prForm] = Form.useForm()
  const [prItems, setPrItems] = useState<Partial<PRItem>[]>([
    { itemDescription: '', unit: 'PCS', quantity: 1, estimatedUnitPrice: 0 },
  ])

  // PO Drawer
  const [poDrawerOpen, setPoDrawerOpen] = useState(false)
  const [poForm] = Form.useForm()
  const [poItems, setPoItems] = useState<Partial<POItem>[]>([
    { itemDescription: '', unit: 'PCS', quantity: 1, unitPrice: 0 },
  ])

  // GRN Drawer
  const [grnDrawerOpen, setGrnDrawerOpen] = useState(false)
  const [grnForm] = Form.useForm()
  const [grnItems, setGrnItems] = useState<Partial<GRNItem>[]>([
    { itemDescription: '', orderedQuantity: 1, receivedQuantity: 1, acceptedQuantity: 1, rejectedQuantity: 0 },
  ])

  const loadAll = useCallback(async () => {
    setLoading(true)
    try {
      const [prs, pos, grns, prds, whs, emps] = await Promise.all([
        procurementApi.getRequisitions().catch(() => []),
        procurementApi.getPurchaseOrders().catch(() => []),
        procurementApi.getGoodsReceipts().catch(() => []),
        inventoryApi.getProducts().catch(() => []),
        inventoryApi.getWarehouses().catch(() => []),
        hrmApi.getEmployees().catch(() => []),
      ])
      setRequisitions(prs || [])
      setPurchaseOrders(pos || [])
      setGoodsReceipts(grns || [])
      setProducts(prds || [])
      setWarehouses(whs || [])
      setEmployees(emps || [])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  const filteredPrs = useMemo(() => {
    const q = prSearch.trim().toLowerCase()
    if (!q) return requisitions
    return requisitions.filter(
      (r) =>
        (r.prNumber || '').toLowerCase().includes(q) ||
        (r.department || '').toLowerCase().includes(q) ||
        (r.requestedBy || '').toLowerCase().includes(q)
    )
  }, [requisitions, prSearch])

  const filteredPos = useMemo(() => {
    const q = poSearch.trim().toLowerCase()
    if (!q) return purchaseOrders
    return purchaseOrders.filter(
      (o) =>
        (o.poNumber || '').toLowerCase().includes(q) ||
        (o.supplierName || '').toLowerCase().includes(q)
    )
  }, [purchaseOrders, poSearch])

  const openPrDrawer = useCallback(() => {
    prForm.resetFields()
    prForm.setFieldsValue({
      department: departments[0]?.name || 'Production',
      priority: 'NORMAL',
      requiredDate: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
    })
    setPrItems([{ itemDescription: '', unit: 'PCS', quantity: 1, estimatedUnitPrice: 0 }])
    setPrDrawerOpen(true)
  }, [prForm, departments])

  const savePr = useCallback(async () => {
    try {
      const vals = await prForm.validateFields()
      const validItems = prItems.filter((i) => i.itemDescription?.trim())
      if (validItems.length === 0) {
        message.warning('Add at least one requisition line item')
        return
      }
      const ok = await confirmAction(
        'Submit Purchase Requisition?',
        `Create PR for ${vals.department} (${validItems.length} item${validItems.length > 1 ? 's' : ''}) requested by ${vals.requestedBy}?`,
        'Create PR'
      )
      if (!ok) return
      await procurementApi.saveRequisition({
        ...vals,
        items: validItems.map((i) => ({
          ...i,
          quantity: Number(i.quantity || 1),
          estimatedUnitPrice: Number(i.estimatedUnitPrice || 0),
          estimatedTotal: Number(i.quantity || 1) * Number(i.estimatedUnitPrice || 0),
        })),
      })
      message.success('Purchase Requisition created')
      setPrDrawerOpen(false)
      loadAll()
    } catch (err) {
      if (err instanceof Error) message.error(err.message)
    }
  }, [prForm, prItems, message, loadAll])

  const submitPr = useCallback(
    async (id: number) => {
      const ok = await confirmAction('Submit Requisition for Approval?', 'This will send the Purchase Requisition into the approval queue.', 'Submit')
      if (!ok) return
      await procurementApi.submitRequisition(id)
      message.success('Requisition submitted for approval')
      loadAll()
    },
    [message, loadAll]
  )

  const approvePr = useCallback(
    async (id: number) => {
      const ok = await confirmAction('Approve Purchase Requisition?', 'Approving authorizes procurement to issue Purchase Orders for these items.', 'Approve')
      if (!ok) return
      await procurementApi.approveRequisition(id)
      message.success('Requisition approved')
      loadAll()
    },
    [message, loadAll]
  )

  const rejectPr = useCallback(
    async (id: number) => {
      const ok = await confirmAction('Reject Purchase Requisition?', 'Are you sure you want to reject this Purchase Requisition?', 'Reject', true)
      if (!ok) return
      await procurementApi.rejectRequisition(id)
      message.info('Requisition rejected')
      loadAll()
    },
    [message, loadAll]
  )

  const openPoDrawer = useCallback(() => {
    poForm.resetFields()
    poForm.setFieldsValue({
      prId: undefined,
      supplierName: suppliers[0]?.name || '',
      orderDate: new Date().toISOString().split('T')[0],
      expectedDeliveryDate: new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
      taxAmount: 0,
      discountAmount: 0,
      paymentTerms: 'Net 30',
      remarks: '',
    })
    setPoItems([{ itemDescription: '', unit: 'PCS', quantity: 1, unitPrice: 0 }])
    setPoDrawerOpen(true)
  }, [poForm, suppliers])

  const applyPrToPoForm = useCallback(
    (pr: PurchaseRequisition) => {
      poForm.setFieldsValue({
        prId: pr.id,
        expectedDeliveryDate: pr.requiredDate || new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
        remarks: `Copied from ${pr.prNumber} (${pr.department || 'General'}${pr.requestedBy ? ' · Req: ' + pr.requestedBy : ''})`,
      })
      if (pr.items && pr.items.length > 0) {
        setPoItems(
          pr.items.map((item) => ({
            productId: item.productId,
            itemDescription: item.itemDescription,
            unit: item.unit || 'PCS',
            quantity: Number(item.quantity || 1),
            unitPrice: Number(item.estimatedUnitPrice || 0),
          }))
        )
      }
    },
    [poForm]
  )

  const openPoFromPr = useCallback(
    (pr: PurchaseRequisition) => {
      poForm.resetFields()
      poForm.setFieldsValue({
        prId: pr.id,
        supplierName: suppliers[0]?.name || '',
        orderDate: new Date().toISOString().split('T')[0],
        expectedDeliveryDate: pr.requiredDate || new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
        taxAmount: 0,
        discountAmount: 0,
        paymentTerms: 'Net 30',
        remarks: `Copied from ${pr.prNumber} (${pr.department || 'General'}${pr.requestedBy ? ' · Req: ' + pr.requestedBy : ''})`,
      })
      const mapped = (pr.items || []).map((item) => ({
        productId: item.productId,
        itemDescription: item.itemDescription,
        unit: item.unit || 'PCS',
        quantity: Number(item.quantity || 1),
        unitPrice: Number(item.estimatedUnitPrice || 0),
      }))
      setPoItems(mapped.length > 0 ? mapped : [{ itemDescription: '', unit: 'PCS', quantity: 1, unitPrice: 0 }])
      setPoDrawerOpen(true)
    },
    [poForm, suppliers]
  )

  const updatePoStatus = useCallback(
    async (id: number, status: string) => {
      const ok = await confirmAction(`Update PO Status to ${status}?`, `Confirm updating Purchase Order status to ${status}.`, 'Update')
      if (!ok) return
      await procurementApi.updatePOStatus(id, status)
      message.success(`Purchase Order updated to ${status}`)
      loadAll()
    },
    [message, loadAll]
  )

  const savePo = useCallback(async () => {
    try {
      const vals = await poForm.validateFields()
      const validItems = poItems.filter((i) => i.itemDescription?.trim())
      if (validItems.length === 0) {
        message.warning('Add at least one PO line item')
        return
      }
      const ok = await confirmAction(
        'Issue Purchase Order?',
        `Confirm creating PO for ${vals.supplierName} with ${validItems.length} line item(s)?`,
        'Save PO'
      )
      if (!ok) return
      const sup = suppliers.find((s) => s.name === vals.supplierName)
      const subtotal = validItems.reduce(
        (s, i) => s + Number(i.quantity || 1) * Number(i.unitPrice || 0),
        0
      )
      const totalAmount = subtotal + Number(vals.taxAmount || 0) - Number(vals.discountAmount || 0)
      await procurementApi.savePurchaseOrder({
        ...vals,
        supplierId: sup?.id,
        subtotal,
        totalAmount,
        items: validItems.map((i) => ({
          ...i,
          quantity: Number(i.quantity || 1),
          unitPrice: Number(i.unitPrice || 0),
          lineTotal: Number(i.quantity || 1) * Number(i.unitPrice || 0),
        })),
      })
      message.success('Purchase Order created')
      setPoDrawerOpen(false)
      loadAll()
    } catch (err) {
      if (err instanceof Error) message.error(err.message)
    }
  }, [poForm, poItems, message, loadAll])

  const openGrnDrawer = useCallback(() => {
    grnForm.resetFields()
    grnForm.setFieldsValue({
      receiptDate: new Date().toISOString().split('T')[0],
      warehouseId: warehouses[0]?.id,
      inspectionStatus: 'PASSED',
    })
    setGrnItems([{ itemDescription: '', orderedQuantity: 1, receivedQuantity: 1, acceptedQuantity: 1, rejectedQuantity: 0 }])
    setGrnDrawerOpen(true)
  }, [grnForm, warehouses])

  const saveGrn = useCallback(async () => {
    try {
      const vals = await grnForm.validateFields()
      const validItems = grnItems.filter((i) => i.itemDescription?.trim())
      if (validItems.length === 0) {
        message.warning('Add at least one GRN item')
        return
      }
      const ok = await confirmAction(
        'Record Goods Receipt (GRN)?',
        `Confirm receiving ${validItems.length} item(s) received by ${vals.receivedBy}?`,
        'Save GRN'
      )
      if (!ok) return
      await procurementApi.saveGoodsReceipt({
        ...vals,
        items: validItems,
      })
      message.success('Goods Receipt recorded')
      setGrnDrawerOpen(false)
      loadAll()
    } catch (err) {
      if (err instanceof Error) message.error(err.message)
    }
  }, [grnForm, grnItems, message, loadAll])

  const postGrn = useCallback(
    async (id: number) => {
      const ok = await confirmAction('Post GRN to Inventory?', 'Posting will immediately increment warehouse stock levels in the Inventory Ledger.', 'Post to Stock')
      if (!ok) return
      await procurementApi.postGoodsReceipt(id)
      message.success('Goods Receipt posted to inventory')
      loadAll()
    },
    [message, loadAll]
  )

  return {
    loading,
    departments,
    suppliers,
    employees,
    products,
    warehouses,
    requisitions,
    filteredPrs,
    purchaseOrders,
    filteredPos,
    goodsReceipts,
    prSearch,
    setPrSearch,
    poSearch,
    setPoSearch,
    prDrawerOpen,
    setPrDrawerOpen,
    prForm,
    prItems,
    setPrItems,
    poDrawerOpen,
    setPoDrawerOpen,
    poForm,
    poItems,
    setPoItems,
    grnDrawerOpen,
    setGrnDrawerOpen,
    grnForm,
    grnItems,
    setGrnItems,
    loadAll,
    openPrDrawer,
    savePr,
    submitPr,
    approvePr,
    rejectPr,
    openPoDrawer,
    openPoFromPr,
    applyPrToPoForm,
    updatePoStatus,
    savePo,
    openGrnDrawer,
    saveGrn,
    postGrn,
  }
}
