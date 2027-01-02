import { useCallback, useEffect, useMemo, useState } from 'react'
import { App as AntdApp, Form } from 'antd'
import { useRelationalDb } from '../../../../../platform/useRelationalDb'
import type { MasterOptionEntity } from '../../../../../platform/relationalStore'

export type MasterTab =
  | 'productCategories'
  | 'productUnits'
  | 'assetCategories'
  | 'incomeExpenseCategories'
  | 'targetProductCategories'
  | 'dropdownOptions'
  | 'buyers'
  | 'styles'
  | 'factories'
  | 'suppliers'
  | 'departments'
  | 'ports'
  | 'shippingLines'

export const MASTER_OPTION_TYPES: { value: string; label: string }[] = [
  { value: 'PRODUCT_CATEGORY', label: 'Product Category' },
  { value: 'PRODUCT_UNIT', label: 'Product Unit' },
  { value: 'SUPPLIER_CATEGORY', label: 'Supplier Category' },
  { value: 'WAREHOUSE_TYPE', label: 'Warehouse Type' },
  { value: 'PAYMENT_TERM', label: 'Payment Term' },
  { value: 'ASSET_CATEGORY', label: 'Asset Category' },
  { value: 'SEASON', label: 'Season' },
  { value: 'PORT_TYPE', label: 'Port Type' },
  { value: 'SHIPPING_LINE_TYPE', label: 'Shipping Line Type' },
  { value: 'LEAVE_TYPE', label: 'Leave Type' },
  { value: 'INCOME_CATEGORY', label: 'Finance Income Category' },
  { value: 'EXPENSE_CATEGORY', label: 'Finance Expense Category' },
  { value: 'ARTWORK_TYPE', label: 'Design Artwork Type' },
  { value: 'LEAD_SOURCE', label: 'Marketing Lead Source' },
  { value: 'PRODUCT_LINE', label: 'Product Line' },
  { value: 'PAYMENT_METHOD', label: 'Payment Method' },
]

export function useMasterDataViewModel() {
  const { message } = AntdApp.useApp()
  const db = useRelationalDb()
  const [activeTab, setActiveTab] = useState<MasterTab>('productCategories')
  const [search, setSearch] = useState('')
  const [optionTypeFilter, setOptionTypeFilter] = useState<string>('ALL')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editingOption, setEditingOption] = useState<MasterOptionEntity | null>(null)
  const [editingRecord, setEditingRecord] = useState<Record<string, unknown> | null>(null)
  const [form] = Form.useForm()

  useEffect(() => {
    db.syncFromApi()
  }, [db.syncFromApi])

  const q = search.trim().toLowerCase()

  const productCategories = useMemo(
    () => db.masterOptions.filter((o) => o.optionType === 'PRODUCT_CATEGORY'),
    [db.masterOptions]
  )

  const productUnits = useMemo(
    () => db.masterOptions.filter((o) => o.optionType === 'PRODUCT_UNIT'),
    [db.masterOptions]
  )

  const assetCategories = useMemo(
    () => db.masterOptions.filter((o) => o.optionType === 'ASSET_CATEGORY'),
    [db.masterOptions]
  )

  const incomeExpenseCategories = useMemo(
    () => db.masterOptions.filter((o) => o.optionType === 'INCOME_CATEGORY' || o.optionType === 'EXPENSE_CATEGORY'),
    [db.masterOptions]
  )

  const targetProductCategories = useMemo(
    () => db.masterOptions.filter((o) => o.optionType === 'PRODUCT_LINE'),
    [db.masterOptions]
  )

  const filterOptionList = useCallback(
    (list: MasterOptionEntity[]) =>
      list.filter(
        (o) =>
          !q ||
          o.code.toLowerCase().includes(q) ||
          o.name.toLowerCase().includes(q) ||
          (o.description || '').toLowerCase().includes(q)
      ),
    [q]
  )

  const filteredProductCategories = useMemo(() => filterOptionList(productCategories), [filterOptionList, productCategories])
  const filteredProductUnits = useMemo(() => filterOptionList(productUnits), [filterOptionList, productUnits])
  const filteredAssetCategories = useMemo(() => filterOptionList(assetCategories), [filterOptionList, assetCategories])
  const filteredIncomeExpenseCategories = useMemo(
    () => filterOptionList(incomeExpenseCategories),
    [filterOptionList, incomeExpenseCategories]
  )
  const filteredTargetProductCategories = useMemo(
    () => filterOptionList(targetProductCategories),
    [filterOptionList, targetProductCategories]
  )

  const filteredDropdownOptions = useMemo(
    () =>
      db.masterOptions.filter((o) => {
        if (optionTypeFilter !== 'ALL' && o.optionType !== optionTypeFilter) return false
        if (!q) return true
        return (
          o.optionType.toLowerCase().includes(q) ||
          o.code.toLowerCase().includes(q) ||
          o.name.toLowerCase().includes(q) ||
          (o.description || '').toLowerCase().includes(q)
        )
      }),
    [db.masterOptions, optionTypeFilter, q]
  )

  const availableOptionTypes = useMemo(() => {
    const map = new Map(MASTER_OPTION_TYPES.map((t) => [t.value, t.label]))
    db.masterOptions.forEach((o) => {
      if (o.optionType && !map.has(o.optionType)) {
        map.set(o.optionType, o.optionType.replace(/_/g, ' '))
      }
    })
    return Array.from(map.entries()).map(([value, label]) => ({ value, label }))
  }, [db.masterOptions])

  const filteredBuyers = useMemo(
    () =>
      db.buyers.filter(
        (b) =>
          !q ||
          b.name.toLowerCase().includes(q) ||
          b.code.toLowerCase().includes(q) ||
          b.country.toLowerCase().includes(q)
      ),
    [db.buyers, q]
  )

  const filteredStyles = useMemo(
    () =>
      db.styles.filter(
        (s) =>
          !q ||
          s.styleNo.toLowerCase().includes(q) ||
          s.name.toLowerCase().includes(q) ||
          s.season.toLowerCase().includes(q)
      ),
    [db.styles, q]
  )

  const filteredFactories = useMemo(
    () =>
      db.factories.filter(
        (f) =>
          !q ||
          f.name.toLowerCase().includes(q) ||
          f.code.toLowerCase().includes(q) ||
          f.location.toLowerCase().includes(q)
      ),
    [db.factories, q]
  )

  const filteredSuppliers = useMemo(
    () =>
      db.suppliers.filter(
        (s) =>
          !q ||
          s.name.toLowerCase().includes(q) ||
          s.category.toLowerCase().includes(q) ||
          s.contactPerson.toLowerCase().includes(q)
      ),
    [db.suppliers, q]
  )

  const filteredDepartments = useMemo(
    () =>
      db.departments.filter(
        (d) => !q || d.name.toLowerCase().includes(q) || d.code.toLowerCase().includes(q)
      ),
    [db.departments, q]
  )

  const openCreateDrawer = useCallback(() => {
    setEditingOption(null)
    setEditingRecord(null)
    form.resetFields()
    if (activeTab === 'productCategories') {
      form.setFieldsValue({ optionType: 'PRODUCT_CATEGORY', sortOrder: productCategories.length + 1 })
    } else if (activeTab === 'productUnits') {
      form.setFieldsValue({ optionType: 'PRODUCT_UNIT', sortOrder: productUnits.length + 1 })
    } else if (activeTab === 'assetCategories') {
      form.setFieldsValue({ optionType: 'ASSET_CATEGORY', sortOrder: assetCategories.length + 1 })
    } else if (activeTab === 'incomeExpenseCategories') {
      form.setFieldsValue({ optionType: 'EXPENSE_CATEGORY', sortOrder: incomeExpenseCategories.length + 1 })
    } else if (activeTab === 'targetProductCategories') {
      form.setFieldsValue({ optionType: 'PRODUCT_LINE', sortOrder: targetProductCategories.length + 1 })
    } else if (activeTab === 'dropdownOptions') {
      form.setFieldsValue({
        optionType: optionTypeFilter !== 'ALL' ? optionTypeFilter : 'SUPPLIER_CATEGORY',
        sortOrder: 1,
      })
    } else if (activeTab === 'buyers') {
      form.setFieldsValue({ currency: 'EUR', paymentTerms: 'LC at Sight' })
    } else if (activeTab === 'styles') {
      form.setFieldsValue({
        buyerId: db.buyers[0]?.id,
        departmentId: db.departments[0]?.id,
        currency: 'EUR',
      })
    } else if (activeTab === 'suppliers') {
      form.setFieldsValue({ category: 'Fabric Mill', defaultLeadDays: 14 })
    } else if (activeTab === 'ports') {
      form.setFieldsValue({ type: 'Sea Port' })
    } else if (activeTab === 'shippingLines') {
      form.setFieldsValue({ type: 'Ocean Carrier' })
    }
    setDrawerOpen(true)
  }, [
    activeTab,
    form,
    db.buyers,
    db.departments,
    productCategories.length,
    productUnits.length,
    assetCategories.length,
    incomeExpenseCategories.length,
    targetProductCategories.length,
    optionTypeFilter,
  ])

  const openEditOptionDrawer = useCallback(
    (option: MasterOptionEntity) => {
      setEditingRecord(null)
      setEditingOption(option)
      form.resetFields()
      form.setFieldsValue(option)
      setDrawerOpen(true)
    },
    [form]
  )

  const openEditRecordDrawer = useCallback(
    (record: Record<string, unknown>) => {
      setEditingOption(null)
      setEditingRecord(record)
      form.resetFields()
      form.setFieldsValue(record)
      setDrawerOpen(true)
    },
    [form]
  )

  const handleSave = useCallback(async () => {
    try {
      const vals = await form.validateFields()
      const editId = editingRecord?.id as number | undefined
      if (
        activeTab === 'productCategories' ||
        activeTab === 'productUnits' ||
        activeTab === 'assetCategories' ||
        activeTab === 'incomeExpenseCategories' ||
        activeTab === 'targetProductCategories' ||
        activeTab === 'dropdownOptions'
      ) {
        const optionType =
          activeTab === 'productCategories'
            ? 'PRODUCT_CATEGORY'
            : activeTab === 'productUnits'
            ? 'PRODUCT_UNIT'
            : activeTab === 'assetCategories'
            ? 'ASSET_CATEGORY'
            : activeTab === 'targetProductCategories'
            ? 'PRODUCT_LINE'
            : vals.optionType
        await db.saveMasterOption({
          ...(editingOption || {}),
          ...vals,
          optionType,
          code: vals.code || vals.name,
        })
      } else if (activeTab === 'buyers') {
        if (editId) await db.updateBuyer(editId, vals)
        else await db.addBuyer(vals)
      } else if (activeTab === 'styles') {
        if (editId) await db.updateStyle(editId, vals)
        else await db.addStyle(vals)
      } else if (activeTab === 'factories') {
        if (editId) await db.updateFactory(editId, vals)
        else await db.addFactory(vals)
      } else if (activeTab === 'suppliers') {
        if (editId) await db.updateSupplier(editId, vals)
        else await db.addSupplier(vals)
      } else if (activeTab === 'departments') {
        if (editId) await db.updateDepartment(editId, vals)
        else await db.addDepartment(vals)
      } else if (activeTab === 'ports') {
        if (editId) await db.updatePort(editId, vals)
        else await db.addPort(vals)
      } else if (activeTab === 'shippingLines') {
        if (editId) await db.updateShippingLine(editId, vals)
        else await db.addShippingLine(vals)
      }
      message.success(editId || editingOption ? 'Master record updated' : 'Master record saved')
      setDrawerOpen(false)
      setEditingOption(null)
      setEditingRecord(null)
    } catch (err) {
      if (err instanceof Error) message.error(err.message)
    }
  }, [activeTab, form, db, message, editingOption, editingRecord])

  const handleDelete = useCallback(
    async (tab: MasterTab, id: number, name: string) => {
      try {
        if (
          tab === 'productCategories' ||
          tab === 'productUnits' ||
          tab === 'assetCategories' ||
          tab === 'incomeExpenseCategories' ||
          tab === 'targetProductCategories' ||
          tab === 'dropdownOptions'
        ) {
          await db.deleteMasterOption(id)
        } else if (tab === 'buyers') await db.deleteBuyer(id)
        else if (tab === 'styles') await db.deleteStyle(id)
        else if (tab === 'factories') await db.deleteFactory(id)
        else if (tab === 'suppliers') await db.deleteSupplier(id)
        else if (tab === 'departments') await db.deleteDepartment(id)
        else if (tab === 'ports') await db.deletePort(id)
        else if (tab === 'shippingLines') await db.deleteShippingLine(id)
        message.success(`Deleted ${name}`)
      } catch (err) {
        message.error(err instanceof Error ? err.message : 'Failed to delete record')
      }
    },
    [db, message]
  )

  const canAdd = true

  return {
    ...db,
    activeTab,
    setActiveTab,
    search,
    setSearch,
    optionTypeFilter,
    setOptionTypeFilter,
    drawerOpen,
    setDrawerOpen,
    editingOption,
    editingRecord,
    form,
    productCategories,
    productUnits,
    assetCategories,
    incomeExpenseCategories,
    targetProductCategories,
    filteredProductCategories,
    filteredProductUnits,
    filteredAssetCategories,
    filteredIncomeExpenseCategories,
    filteredTargetProductCategories,
    filteredDropdownOptions,
    availableOptionTypes,
    filteredBuyers,
    filteredStyles,
    filteredFactories,
    filteredSuppliers,
    filteredDepartments,
    openCreateDrawer,
    openEditOptionDrawer,
    openEditRecordDrawer,
    handleSave,
    handleDelete,
    canAdd,
  }
}
