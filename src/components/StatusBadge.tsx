import React from 'react'

export type BadgeTone = 'success' | 'warning' | 'danger' | 'info' | 'accent' | 'neutral'

interface StatusBadgeProps {
  label: string
  tone?: BadgeTone
  className?: string
}

const STATUS_TONE_MAP: Record<string, BadgeTone> = {
  COMPLETED: 'success',
  APPROVED: 'success',
  ACTIVE: 'success',
  ON_TRACK: 'success',
  DONE: 'success',
  PAID: 'success',
  LOW: 'neutral',
  BACKLOG: 'neutral',
  TO_DO: 'info',
  TODO: 'info',
  IN_PROGRESS: 'accent',
  REVIEW: 'warning',
  PENDING: 'warning',
  PENDING_REVIEW: 'warning',
  ON_HOLD: 'warning',
  MEDIUM: 'info',
  HIGH: 'warning',
  CRITICAL: 'danger',
  URGENT: 'danger',
  OVERDUE: 'danger',
  REJECTED: 'danger',
  CANCELLED: 'danger',
  INACTIVE: 'neutral',
}

export function resolveBadgeTone(status?: string): BadgeTone {
  if (!status) return 'neutral'
  const normalized = status.trim().toUpperCase().replace(/\s+/g, '_')
  return STATUS_TONE_MAP[normalized] || 'neutral'
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ label, tone, className = '' }) => {
  const resolvedTone = tone ?? resolveBadgeTone(label)
  return (
    <span className={`erp-status-badge tone-${resolvedTone} ${className}`.trim()}>
      {label}
    </span>
  )
}
