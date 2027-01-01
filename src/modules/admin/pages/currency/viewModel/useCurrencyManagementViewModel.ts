import { useCallback, useEffect, useMemo, useState } from 'react'
import { App as AntdApp, Form } from 'antd'
import { currencyApi } from '../../../../../services/api'
import { useCurrency, useTable } from '../../../../../design-system'
import type { CurrencyFormValues, CurrencyRecord } from '../model/currency.types'

export function useCurrencyManagementViewModel() {
  const { message } = AntdApp.useApp()
  const { refreshCurrencies } = useCurrency()
  const table = useTable({ initialPageSize: 15 })
  const [form] = Form.useForm<CurrencyFormValues>()

  const [currencies, setCurrencies] = useState<CurrencyRecord[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editingCurrency, setEditingCurrency] = useState<CurrencyRecord | null>(null)

  const loadCurrencies = useCallback(async () => {
    setLoading(true)
    try {
      const data = await currencyApi.getAll()
      setCurrencies(Array.isArray(data) ? data : [])
    } catch (err) {
      message.error(err instanceof Error ? err.message : 'Failed to load currencies')
    } finally {
      setLoading(false)
    }
  }, [message])

  useEffect(() => {
    loadCurrencies()
  }, [loadCurrencies])

  const filteredCurrencies = useMemo(() => {
    const q = table.search.trim().toLowerCase()
    if (!q) return currencies
    return currencies.filter(
      (c) =>
        c.code.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.symbol.toLowerCase().includes(q)
    )
  }, [currencies, table.search])

  const baseCurrency = useMemo(
    () => currencies.find((c) => c.isBase) || currencies.find((c) => c.code === 'EUR'),
    [currencies]
  )

  const openCreateDrawer = useCallback(() => {
    setEditingCurrency(null)
    form.resetFields()
    form.setFieldsValue({
      code: '',
      name: '',
      symbol: '',
      exchangeRate: 1,
      isBase: false,
      decimalPlaces: 2,
      active: true,
      notes: '',
    })
    setDrawerOpen(true)
  }, [form])

  const openEditDrawer = useCallback(
    (record: CurrencyRecord) => {
      setEditingCurrency(record)
      form.setFieldsValue({
        id: record.id,
        code: record.code,
        name: record.name,
        symbol: record.symbol,
        exchangeRate: record.exchangeRate,
        isBase: Boolean(record.isBase),
        decimalPlaces: record.decimalPlaces ?? 2,
        active: record.active !== false,
        notes: record.notes || '',
      })
      setDrawerOpen(true)
    },
    [form]
  )

  const closeDrawer = useCallback(() => {
    setDrawerOpen(false)
    setEditingCurrency(null)
  }, [])

  const handleSave = useCallback(async () => {
    try {
      const values = await form.validateFields()
      setSaving(true)
      await currencyApi.save({
        ...values,
        id: editingCurrency?.id,
        code: values.code.trim().toUpperCase(),
      })
      message.success(`Currency ${values.code.toUpperCase()} saved`)
      closeDrawer()
      await Promise.all([loadCurrencies(), refreshCurrencies()])
    } catch (err) {
      if (err instanceof Error) message.error(err.message)
    } finally {
      setSaving(false)
    }
  }, [form, editingCurrency, message, closeDrawer, loadCurrencies, refreshCurrencies])

  const handleSetDefault = useCallback(
    async (record: CurrencyRecord) => {
      if (!record.id) return
      try {
        await currencyApi.setDefault(record.id)
        message.success(`${record.code} set as default base currency`)
        await Promise.all([loadCurrencies(), refreshCurrencies()])
      } catch (err) {
        message.error(err instanceof Error ? err.message : 'Failed to set default currency')
      }
    },
    [message, loadCurrencies, refreshCurrencies]
  )

  const handleDelete = useCallback(
    async (record: CurrencyRecord) => {
      if (!record.id) return
      try {
        await currencyApi.delete(record.id)
        message.success(`Currency ${record.code} deleted`)
        await Promise.all([loadCurrencies(), refreshCurrencies()])
      } catch (err) {
        message.error(err instanceof Error ? err.message : 'Failed to delete currency')
      }
    },
    [message, loadCurrencies, refreshCurrencies]
  )

  return {
    currencies,
    filteredCurrencies,
    baseCurrency,
    loading,
    saving,
    drawerOpen,
    editingCurrency,
    form,
    table,
    loadCurrencies,
    openCreateDrawer,
    openEditDrawer,
    closeDrawer,
    handleSave,
    handleSetDefault,
    handleDelete,
  }
}
