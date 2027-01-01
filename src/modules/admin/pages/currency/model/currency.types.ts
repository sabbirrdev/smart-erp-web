import type { BackendCurrency } from '../../../../../services/api'

export type CurrencyRecord = BackendCurrency

export interface CurrencyFormValues {
  id?: number
  code: string
  name: string
  symbol: string
  exchangeRate: number
  isBase: boolean
  decimalPlaces: number
  active: boolean
  notes?: string
}
