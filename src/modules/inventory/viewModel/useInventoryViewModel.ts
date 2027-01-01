import { useCallback, useEffect, useMemo, useState } from 'react'
import { App as AntdApp, Form } from 'antd'
import { confirmAction } from '../../../design-system'
import { inventoryApi, type Product, type StockLedger, type Warehouse } from '../../../services/api'

export function useInventoryViewModel() {
  const { message } = AntdApp.useApp()
  const [loading, setLoading] = useState(false)
  const [stock, setStock] = useState<StockLedger[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [warehouses, setWarehouses] = useState<Warehouse[]>([])
  const [movements, setMovements] = useState<StockLedger[]>([])

  const [stockWarehouseFilter, setStockWarehouseFilter] = useState<string>('ALL')
  const [productSearch, setProductSearch] = useState('')

  const [productDrawerOpen, setProductDrawerOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null)
  const [productForm] = Form.useForm<Partial<Product>>()

  const [warehouseDrawerOpen, setWarehouseDrawerOpen] = useState(false)
  const [editingWarehouse, setEditingWarehouse] = useState<Partial<Warehouse> | null>(null)
  const [warehouseForm] = Form.useForm<Partial<Warehouse>>()

  const [movementDrawerOpen, setMovementDrawerOpen] = useState(false)
  const [movementForm] = Form.useForm()

  const loadAll = useCallback(async () => {
    setLoading(true)
    try {
      const [stk, prd, whs, mov] = await Promise.all([
        inventoryApi.getCurrentStock().catch(() => []),
        inventoryApi.getProducts().catch(() => []),
        inventoryApi.getWarehouses().catch(() => []),
        inventoryApi.getStockMovements().catch(() => []),
      ])
      setStock(stk || [])
      setProducts(prd || [])
      setWarehouses(whs || [])
      setMovements(mov || [])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  const filteredStock = useMemo(
    () =>
      stock.filter(
        (s) => stockWarehouseFilter === 'ALL' || String(s.warehouseId) === stockWarehouseFilter
      ),
    [stock, stockWarehouseFilter]
  )

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase()
    if (!q) return products
    return products.filter(
      (p) =>
        (p.name || '').toLowerCase().includes(q) ||
        (p.productCode || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q)
    )
  }, [products, productSearch])

  const openProductDrawer = useCallback(
    (product?: Product) => {
      setEditingProduct(product || null)
      productForm.resetFields()
      productForm.setFieldsValue(product || { name: '', unit: 'PCS', category: 'Fabric', status: 'ACTIVE' })
      setProductDrawerOpen(true)
    },
    [productForm]
  )

  const saveProduct = useCallback(async () => {
    try {
      const vals = await productForm.validateFields()
      if (editingProduct?.id) {
        await inventoryApi.updateProduct(editingProduct.id, { ...editingProduct, ...vals } as Product)
        message.success('Product updated')
      } else {
        await inventoryApi.saveProduct(vals as Product)
        message.success('Product created')
      }
      setProductDrawerOpen(false)
      loadAll()
    } catch (err) {
      if (err instanceof Error) message.error(err.message)
    }
  }, [productForm, editingProduct, message, loadAll])

  const deleteProduct = useCallback(
    async (id: number) => {
      try {
        await inventoryApi.deleteProduct(id)
        message.success('Product removed')
        loadAll()
      } catch (err) {
        message.error(err instanceof Error ? err.message : 'Failed to delete product')
      }
    },
    [message, loadAll]
  )

  const openWarehouseDrawer = useCallback(
    (wh?: Warehouse) => {
      setEditingWarehouse(wh || null)
      warehouseForm.resetFields()
      warehouseForm.setFieldsValue(wh || { name: '', type: 'GENERAL', status: 'ACTIVE' })
      setWarehouseDrawerOpen(true)
    },
    [warehouseForm]
  )

  const saveWarehouse = useCallback(async () => {
    try {
      const vals = await warehouseForm.validateFields()
      if (editingWarehouse?.id) {
        await inventoryApi.updateWarehouse(editingWarehouse.id, { ...editingWarehouse, ...vals } as Warehouse)
        message.success('Warehouse updated')
      } else {
        await inventoryApi.saveWarehouse(vals as Warehouse)
        message.success('Warehouse created')
      }
      setWarehouseDrawerOpen(false)
      loadAll()
    } catch (err) {
      if (err instanceof Error) message.error(err.message)
    }
  }, [warehouseForm, editingWarehouse, message, loadAll])

  const deleteWarehouse = useCallback(
    async (id: number) => {
      try {
        await inventoryApi.deleteWarehouse(id)
        message.success('Warehouse deleted')
        loadAll()
      } catch (err) {
        message.error(err instanceof Error ? err.message : 'Failed to delete warehouse')
      }
    },
    [message, loadAll]
  )

  const openMovementDrawer = useCallback(() => {
    const defaultProd = products[0]
    const dateTag = new Date().toISOString().split('T')[0].replace(/-/g, '')
    const suffix = String(Date.now()).slice(-4)
    movementForm.resetFields()
    movementForm.setFieldsValue({
      productId: defaultProd?.id,
      warehouseId: warehouses[0]?.id,
      transactionType: 'RECEIPT',
      unit: defaultProd?.unit || 'PCS',
      transactionDate: new Date().toISOString().split('T')[0],
      referenceNo: `BATCH-${dateTag}-${suffix}`,
    })
    setMovementDrawerOpen(true)
  }, [movementForm, products, warehouses])

  const recordMovement = useCallback(async () => {
    try {
      const vals = await movementForm.validateFields()
      const prod = products.find((p) => p.id === Number(vals.productId))
      const unitLabel = vals.unit || prod?.unit || 'PCS'
      const ok = await confirmAction(
        'Record Stock Movement?',
        `Confirm ${vals.transactionType} of ${Number(vals.quantity).toLocaleString()} ${unitLabel} for ${prod?.name || 'Product'} (Ref/Batch: ${vals.referenceNo || 'Auto'})?`,
        'Record Movement'
      )
      if (!ok) return
      await inventoryApi.recordMovement({
        productId: Number(vals.productId),
        warehouseId: Number(vals.warehouseId),
        txnType: vals.transactionType,
        qty: Number(vals.quantity),
        unitCost: Number(vals.unitCost || 0),
        refNo: vals.referenceNo || '',
        date: vals.transactionDate || new Date().toISOString().split('T')[0],
        notes: `Unit: ${unitLabel}${vals.notes ? ` · ${vals.notes}` : ''}`,
      })
      message.success('Stock movement recorded')
      setMovementDrawerOpen(false)
      movementForm.resetFields()
      loadAll()
    } catch (err) {
      if (err instanceof Error) message.error(err.message)
    }
  }, [movementForm, products, message, loadAll])

  return {
    loading,
    stock,
    filteredStock,
    products,
    filteredProducts,
    warehouses,
    movements,
    stockWarehouseFilter,
    setStockWarehouseFilter,
    productSearch,
    setProductSearch,
    productDrawerOpen,
    setProductDrawerOpen,
    editingProduct,
    productForm,
    warehouseDrawerOpen,
    setWarehouseDrawerOpen,
    editingWarehouse,
    warehouseForm,
    movementDrawerOpen,
    setMovementDrawerOpen,
    movementForm,
    loadAll,
    openProductDrawer,
    saveProduct,
    deleteProduct,
    openWarehouseDrawer,
    saveWarehouse,
    deleteWarehouse,
    openMovementDrawer,
    recordMovement,
  }
}
