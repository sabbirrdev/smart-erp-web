import React, { type ReactNode } from 'react'

interface PageHeaderProps {
  title: string
  subtitle?: string
  actions?: ReactNode
}

export const PageHeader: React.FC<PageHeaderProps> = ({ title, subtitle, actions }) => {
  return (
    <header className="erp-page-header">
      <div className="erp-page-header-left">
        <h1 className="erp-page-title">{title}</h1>
        {subtitle && <p className="erp-page-subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="erp-page-actions">{actions}</div>}
    </header>
  )
}
