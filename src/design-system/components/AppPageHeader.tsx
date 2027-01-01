import React, { type ReactNode } from 'react'
import { Breadcrumb } from 'antd'
import { useTheme } from '../hooks/useTheme'
import { typography } from '../typography/typography'

interface AppPageHeaderProps {
  title: string
  subtitle?: string
  breadcrumbs?: Array<{ title: string }>
  actions?: ReactNode
}

export const AppPageHeader: React.FC<AppPageHeaderProps> = ({
  title,
  subtitle,
  breadcrumbs,
  actions,
}) => {
  const { tokens } = useTheme()

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 16,
        paddingBottom: 14,
        marginBottom: 16,
        borderBottom: `1px solid ${tokens.colors.border}`,
        flexWrap: 'wrap',
      }}
    >
      <div>
        {breadcrumbs && breadcrumbs.length > 0 && (
          <Breadcrumb
            items={breadcrumbs}
            style={{ fontSize: 12, marginBottom: 4 }}
          />
        )}
        <h1
          style={{
            margin: 0,
            fontSize: typography.sizes.pageHeading,
            fontWeight: typography.weights.bold,
            color: tokens.colors.text,
            lineHeight: 1.25,
            letterSpacing: '-0.01em',
          }}
        >
          {title}
        </h1>
        {subtitle && (
          <p
            style={{
              margin: '2px 0 0',
              fontSize: typography.sizes.secondaryText,
              color: tokens.colors.textSecondary,
            }}
          >
            {subtitle}
          </p>
        )}
      </div>
      {actions && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {actions}
        </div>
      )}
    </div>
  )
}
