import React from 'react'
import { Tag } from 'antd'
import { AlertTriangle, ArrowDown, ArrowRight, ArrowUp, Flame } from 'lucide-react'
import { useTheme } from '../hooks/useTheme'

export const AppPriorityBadge: React.FC<{ priority?: string }> = ({ priority = 'MEDIUM' }) => {
  const { tokens } = useTheme()
  const norm = priority.trim().toUpperCase()

  const config: Record<string, { color: string; bg: string; icon: React.ReactNode }> = {
    CRITICAL: { color: tokens.colors.danger, bg: tokens.colors.dangerBg, icon: <Flame size={12} /> },
    URGENT: { color: tokens.colors.danger, bg: tokens.colors.dangerBg, icon: <AlertTriangle size={12} /> },
    HIGH: { color: tokens.colors.warning, bg: tokens.colors.warningBg, icon: <ArrowUp size={12} /> },
    MEDIUM: { color: tokens.colors.info, bg: tokens.colors.infoBg, icon: <ArrowRight size={12} /> },
    LOW: { color: tokens.colors.textSecondary, bg: tokens.colors.surfaceSecondary, icon: <ArrowDown size={12} /> },
  }

  const item = config[norm] ?? config.MEDIUM

  return (
    <Tag
      style={{
        margin: 0,
        color: item.color,
        backgroundColor: item.bg,
        borderColor: `${item.color}33`,
        fontSize: 11.5,
        fontWeight: 500,
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        borderRadius: tokens.radii.sm,
      }}
    >
      {item.icon}
      {norm}
    </Tag>
  )
}
