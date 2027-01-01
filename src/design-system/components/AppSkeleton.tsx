import React from 'react'
import { Skeleton } from 'antd'

export const AppSkeleton: React.FC<{ rows?: number }> = ({ rows = 4 }) => {
  return <Skeleton active paragraph={{ rows }} />
}
