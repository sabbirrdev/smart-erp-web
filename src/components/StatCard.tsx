import type { LucideIcon } from 'lucide-react'
import { AppKpiCard } from '../design-system'

interface Props {
  label: string
  value: string
  change: string
  icon: LucideIcon
  tone: string
}

export default function StatCard({ label, value, change, icon: Icon }: Props) {
  return (
    <AppKpiCard
      label={label}
      value={value}
      delta={change ? `↗ ${change} vs last month` : undefined}
      deltaTone="success"
      icon={<Icon size={16} />}
    />
  )
}
