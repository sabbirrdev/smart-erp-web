import React, { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { currencyApi, type BackendCurrency } from '../../services/api'

const FALLBACK_CURRENCIES: BackendCurrency[] = [
  { id: 1, code: 'EUR', name: 'Euro', symbol: '€', exchangeRate: 1, isBase: true, decimalPlaces: 2, active: true },
  { id: 2, code: 'USD', name: 'US Dollar', symbol: '$', exchangeRate: 1.08, isBase: false, decimalPlaces: 2, active: true },
  { id: 3, code: 'BDT', name: 'Bangladeshi Taka', symbol: '৳', exchangeRate: 128.5, isBase: false, decimalPlaces: 2, active: true },
  { id: 4, code: 'GBP', name: 'British Pound', symbol: '£', exchangeRate: 0.85, isBase: false, decimalPlaces: 2, active: true },
]

const CURRENCY_STORAGE_KEY = 'smart_erp_display_currency'

export interface CurrencyContextValue {
  currencies: BackendCurrency[]
  baseCurrency: BackendCurrency
  activeCurrency: BackendCurrency
  loading: boolean
  setDisplayCurrency: (code: string) => void
  refreshCurrencies: () => Promise<void>
  convert: (amount: number, fromCode?: string) => number
  formatMoney: (amount?: number | null, fromCode?: string) => string
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null)

export const CurrencyProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currencies, setCurrencies] = useState<BackendCurrency[]>(FALLBACK_CURRENCIES)
  const [selectedCode, setSelectedCode] = useState<string>(() => {
    return localStorage.getItem(CURRENCY_STORAGE_KEY) || 'EUR'
  })
  const [loading, setLoading] = useState(false)

  const refreshCurrencies = useCallback(async () => {
    setLoading(true)
    try {
      const list = await currencyApi.getActive()
      if (Array.isArray(list) && list.length > 0) {
        setCurrencies(list)
        const saved = localStorage.getItem(CURRENCY_STORAGE_KEY)
        if (!saved) {
          const def = list.find((c) => c.isBase) || list.find((c) => c.code === 'EUR') || list[0]
          setSelectedCode(def.code)
        }
      }
    } catch {
      // Keep fallback currencies if backend is temporarily unreachable
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshCurrencies()
  }, [refreshCurrencies])

  const baseCurrency = useMemo(
    () => currencies.find((c) => c.isBase) || currencies.find((c) => c.code === 'EUR') || currencies[0],
    [currencies]
  )

  const activeCurrency = useMemo(
    () => currencies.find((c) => c.code === selectedCode) || baseCurrency,
    [currencies, selectedCode, baseCurrency]
  )

  const setDisplayCurrency = useCallback((code: string) => {
    const normalized = code.trim().toUpperCase()
    setSelectedCode(normalized)
    localStorage.setItem(CURRENCY_STORAGE_KEY, normalized)
  }, [])

  const convert = useCallback(
    (amount: number, fromCode?: string): number => {
      if (Number.isNaN(amount)) return 0
      const srcCode = (fromCode || baseCurrency.code || 'EUR').trim().toUpperCase()
      const src = currencies.find((c) => c.code.toUpperCase() === srcCode) || baseCurrency
      const srcRate = src.exchangeRate && src.exchangeRate > 0 ? src.exchangeRate : 1
      const targetRate = activeCurrency.exchangeRate && activeCurrency.exchangeRate > 0 ? activeCurrency.exchangeRate : 1
      const inBase = amount / srcRate
      return inBase * targetRate
    },
    [currencies, baseCurrency, activeCurrency]
  )

  const formatMoney = useCallback(
    (amount?: number | null, fromCode?: string): string => {
      if (amount === null || amount === undefined || Number.isNaN(amount)) return '—'
      const converted = convert(amount, fromCode)
      const decimals = activeCurrency.decimalPlaces ?? 2
      const formatted = new Intl.NumberFormat('en-US', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      }).format(converted)
      return `${activeCurrency.symbol}${formatted}`
    },
    [convert, activeCurrency]
  )

  const value = useMemo(
    () => ({
      currencies,
      baseCurrency,
      activeCurrency,
      loading,
      setDisplayCurrency,
      refreshCurrencies,
      convert,
      formatMoney,
    }),
    [currencies, baseCurrency, activeCurrency, loading, setDisplayCurrency, refreshCurrencies, convert, formatMoney]
  )

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>
}

export function useCurrency(): CurrencyContextValue {
  const ctx = useContext(CurrencyContext)
  if (!ctx) {
    throw new Error('useCurrency must be used within CurrencyProvider')
  }
  return ctx
}
