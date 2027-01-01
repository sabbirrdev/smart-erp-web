import { useCallback, useEffect, useMemo, useState } from 'react'
import { App as AntdApp, Form } from 'antd'
import {
  assetApi,
  type AssetDepreciationSchedule,
  type AssetTransferLog,
  type FixedAsset,
} from '../../../services/api'

export function useFixedAssetViewModel() {
  const { message } = AntdApp.useApp()
  const [assets, setAssets] = useState<FixedAsset[]>([])
  const [depreciations, setDepreciations] = useState<AssetDepreciationSchedule[]>([])
  const [transfers, setTransfers] = useState<AssetTransferLog[]>([])
  const [loading, setLoading] = useState(false)

  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')

  const [assetDrawerOpen, setAssetDrawerOpen] = useState(false)
  const [editingAsset, setEditingAsset] = useState<Partial<FixedAsset> | null>(null)
  const [assetForm] = Form.useForm<Partial<FixedAsset>>()

  const [transferModalOpen, setTransferModalOpen] = useState(false)
  const [transferringAsset, setTransferringAsset] = useState<FixedAsset | null>(null)
  const [transferForm] = Form.useForm()

  const [disposeModalOpen, setDisposeModalOpen] = useState(false)
  const [disposingAsset, setDisposingAsset] = useState<FixedAsset | null>(null)
  const [disposeForm] = Form.useForm()

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [aRes, dRes, tRes] = await Promise.all([
        assetApi.getAll().catch(() => []),
        assetApi.getDepreciationSchedules().catch(() => []),
        assetApi.getTransfers().catch(() => []),
      ])
      setAssets(aRes || [])
      setDepreciations(dRes || [])
      setTransfers(tRes || [])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const stats = useMemo(() => {
    const totalCost = assets.reduce((sum, a) => sum + (Number(a.purchaseCost) || 0), 0)
    const totalDepr = assets.reduce((sum, a) => sum + (Number(a.accumulatedDepreciation) || 0), 0)
    const totalNBV = assets.reduce((sum, a) => sum + (Number(a.currentNetBookValue) || 0), 0)
    const activeCount = assets.filter((a) => a.status === 'Active').length
    return { totalCost, totalDepr, totalNBV, activeCount }
  }, [assets])

  const filteredAssets = useMemo(() => {
    const q = search.trim().toLowerCase()
    return assets.filter((a) => {
      const matchSearch =
        !q ||
        (a.name || '').toLowerCase().includes(q) ||
        (a.assetCode || '').toLowerCase().includes(q) ||
        (a.location || '').toLowerCase().includes(q) ||
        (a.department || '').toLowerCase().includes(q)
      const matchCat = categoryFilter === 'ALL' || a.category === categoryFilter
      const matchStatus = statusFilter === 'ALL' || a.status === statusFilter
      return matchSearch && matchCat && matchStatus
    })
  }, [assets, search, categoryFilter, statusFilter])

  const openAssetDrawer = useCallback(
    (asset?: FixedAsset) => {
      setEditingAsset(asset || null)
      assetForm.resetFields()
      assetForm.setFieldsValue(
        asset || {
          category: 'Machinery',
          status: 'Active',
          depreciationMethod: 'Straight Line',
          usefulLifeMonths: 60,
          salvageValue: 0,
          acquisitionDate: new Date().toISOString().split('T')[0],
        }
      )
      setAssetDrawerOpen(true)
    },
    [assetForm]
  )

  const saveAsset = useCallback(async () => {
    try {
      const vals = await assetForm.validateFields()
      await assetApi.save({ ...editingAsset, ...vals })
      message.success(editingAsset?.id ? 'Asset updated' : 'Fixed asset registered')
      setAssetDrawerOpen(false)
      loadData()
    } catch (err) {
      if (err instanceof Error) message.error(err.message)
    }
  }, [assetForm, editingAsset, message, loadData])

  const deleteAsset = useCallback(
    async (id: number) => {
      try {
        await assetApi.delete(id)
        message.success('Asset deactivated')
        loadData()
      } catch (err) {
        message.error(err instanceof Error ? err.message : 'Failed to deactivate asset')
      }
    },
    [message, loadData]
  )

  const runDepreciation = useCallback(
    async (asset: FixedAsset) => {
      if (!asset.id) return
      if (asset.status !== 'Active') {
        message.warning('Only active assets can be depreciated')
        return
      }
      const currentPeriod = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`
      try {
        await assetApi.runDepreciation(asset.id, currentPeriod)
        message.success(`Depreciation posted for ${asset.assetCode}`)
        loadData()
      } catch (err) {
        message.error(err instanceof Error ? err.message : 'Failed to run depreciation')
      }
    },
    [message, loadData]
  )

  const openTransferModal = useCallback(
    (asset: FixedAsset) => {
      setTransferringAsset(asset)
      transferForm.resetFields()
      setTransferModalOpen(true)
    },
    [transferForm]
  )

  const submitTransfer = useCallback(async () => {
    if (!transferringAsset?.id) return
    try {
      const vals = await transferForm.validateFields()
      await assetApi.transfer(transferringAsset.id, vals)
      message.success(`Asset ${transferringAsset.assetCode} transferred`)
      setTransferModalOpen(false)
      loadData()
    } catch (err) {
      if (err instanceof Error) message.error(err.message)
    }
  }, [transferringAsset, transferForm, message, loadData])

  const openDisposeModal = useCallback(
    (asset: FixedAsset) => {
      setDisposingAsset(asset)
      disposeForm.resetFields()
      disposeForm.setFieldsValue({
        disposalValue: 0,
        disposalDate: new Date().toISOString().split('T')[0],
      })
      setDisposeModalOpen(true)
    },
    [disposeForm]
  )

  const submitDispose = useCallback(async () => {
    if (!disposingAsset?.id) return
    try {
      const vals = await disposeForm.validateFields()
      await assetApi.dispose(disposingAsset.id, {
        disposalValue: Number(vals.disposalValue || 0),
        disposalDate: vals.disposalDate,
        remarks: vals.remarks,
      })
      message.success(`Asset ${disposingAsset.assetCode} disposed`)
      setDisposeModalOpen(false)
      loadData()
    } catch (err) {
      if (err instanceof Error) message.error(err.message)
    }
  }, [disposingAsset, disposeForm, message, loadData])

  return {
    assets,
    filteredAssets,
    depreciations,
    transfers,
    loading,
    stats,
    search,
    setSearch,
    categoryFilter,
    setCategoryFilter,
    statusFilter,
    setStatusFilter,
    assetDrawerOpen,
    setAssetDrawerOpen,
    editingAsset,
    assetForm,
    transferModalOpen,
    setTransferModalOpen,
    transferringAsset,
    transferForm,
    disposeModalOpen,
    setDisposeModalOpen,
    disposingAsset,
    disposeForm,
    loadData,
    openAssetDrawer,
    saveAsset,
    deleteAsset,
    runDepreciation,
    openTransferModal,
    submitTransfer,
    openDisposeModal,
    submitDispose,
  }
}
