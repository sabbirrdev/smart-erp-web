import React from 'react'
import { Empty } from 'antd'

interface AppEmptyStateProps {
  description?: string
  action?: React.ReactNode
}

export const AppEmptyState: React.FC<AppEmptyStateProps> = ({
  description = 'No records available',
  action,
}) => {
  return (
    <div style={{ padding: '32px 16px', textAlign: 'center' }}>
      <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={description}>
        {action}
      </Empty>
    </div>
  )
}
