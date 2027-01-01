import React from 'react'
import { Tag } from 'antd'
import { useTheme } from '../hooks/useTheme'

export type StatusTone = 'success' | 'warning' | 'danger' | 'info' | 'accent' | 'neutral'

const STATUS_TONE_MAP: Record<string, StatusTone> = {
  ACTIVE: 'success',
  APPROVED: 'success',
  COMPLETED: 'success',
  DONE: 'success',
  ON_TRACK: 'success',
  PAID: 'success',
  IN_PROGRESS: 'accent',
  PLANNING: 'info',
  TO_DO: 'info',
  TODO: 'info',
  BACKLOG: 'neutral',
  REVIEW: 'warning',
  PENDING: 'warning',
  PENDING_REVIEW: 'warning',
  ON_HOLD: 'warning',
  DELAYED: 'danger',
  OVERDUE: 'danger',
  REJECTED: 'danger',
  CANCELLED: 'danger',
  INACTIVE: 'neutral',
  ARCHIVED: 'neutral',
}

export const AppStatusBadge: React.FC<{ status?: string; label?: string; tone?: StatusTone }> = ({
  status,
  label,
  tone,
}) => {
  const { tokens } = useTheme()
  const text = label || status || 'Unknown'
  const normalized = (status || label || '').trim().toUpperCase().replace(/\s+/g, '_')
  const resolved = tone ?? STATUS_TONE_MAP[normalized] ?? 'neutral'

  const styleMap: Record<StatusTone, { color: string; bg: string; border: string }> = {
    success: { color: tokens.colors.success, bg: tokens.colors.successBg, border: `${tokens.colors.success}33` },
    warning: { color: tokens.colors.warning, bg: tokens.colors.warningBg, border: `${tokens.colors.warning}40` },
    danger: { color: tokens.colors.danger, bg: tokens.colors.dangerBg, border: `${tokens.colors.danger}33` },
    info: { color: tokens.colors.info, bg: tokens.colors.infoBg, border: `${tokens.colors.info}33` },
    accent: { color: tokens.colors.accentTeal, bg: tokens.colors.accentLight, border: `${tokens.colors.accentTeal}33` },
    neutral: { color: tokens.colors.textSecondary, bg: tokens.colors.surfaceSecondary, border: tokens.colors.border },
  }

  const palette = styleMap[resolved]

  return (
    <Tag
      style={{
        margin: 0,
        color: palette.color,
        backgroundColor: palette.bg,
        borderColor: palette.border,
        fontSize: 11.5,
        fontWeight: 500,
        lineHeight: '18px',
        padding: '1px 8px',
        borderRadius: tokens.radii.sm,
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
      }}
    >
      <span
        style={{
          width: 6,
          height: 6,
          borderRadius: '50%',
          backgroundColor: palette.color,
          display: 'inline-block',
        }}
      />
      {text.replace(/_/g, ' ')}
    </Tag>
  )
}
