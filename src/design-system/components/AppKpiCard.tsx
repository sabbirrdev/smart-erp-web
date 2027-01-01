import React, { type ReactNode } from 'react'
import { useTheme } from '../hooks/useTheme'
import { typography } from '../typography/typography'

interface AppKpiCardProps {
  label: string
  value: string | number
  delta?: string
  deltaTone?: 'success' | 'warning' | 'danger' | 'neutral'
  icon?: ReactNode
  accentColor?: string
}

export const AppKpiCard: React.FC<AppKpiCardProps> = ({
  label,
  value,
  delta,
  deltaTone = 'neutral',
  icon,
  accentColor,
}) => {
  const { tokens } = useTheme()

  const deltaColor =
    deltaTone === 'success'
      ? tokens.colors.success
      : deltaTone === 'warning'
      ? tokens.colors.warning
      : deltaTone === 'danger'
      ? tokens.colors.danger
      : tokens.colors.textSecondary

  return (
    <div
      style={{
        background: tokens.colors.surface,
        border: `1px solid ${tokens.colors.border}`,
        borderRadius: tokens.radii.lg,
        padding: '14px 16px',
        boxShadow: tokens.shadows.xs,
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <span
          style={{
            fontSize: typography.sizes.secondaryText,
            fontWeight: typography.weights.medium,
            color: tokens.colors.textSecondary,
            textTransform: 'uppercase',
            letterSpacing: '0.03em',
          }}
        >
          {label}
        </span>
        {icon && (
          <span
            style={{
              width: 28,
              height: 28,
              borderRadius: tokens.radii.md,
              background: accentColor ? `${accentColor}18` : tokens.colors.primaryLight,
              color: accentColor || tokens.colors.primaryNavy,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {icon}
          </span>
        )}
      </div>
      <div
        style={{
          fontSize: 22,
          fontWeight: typography.weights.bold,
          color: tokens.colors.text,
          lineHeight: 1.2,
        }}
      >
        {value}
      </div>
      {delta && (
        <div style={{ fontSize: 12, color: deltaColor, fontWeight: typography.weights.medium }}>
          {delta}
        </div>
      )}
    </div>
  )
}
