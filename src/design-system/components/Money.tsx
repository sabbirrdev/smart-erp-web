import React from 'react'
import { useCurrency } from '../currency/CurrencyContext'

export interface MoneyProps {
  amount?: number | null
  from?: string
}

export const Money: React.FC<MoneyProps> = ({ amount, from }) => {
  const { formatMoney } = useCurrency()
  return <span>{formatMoney(amount, from)}</span>
}
