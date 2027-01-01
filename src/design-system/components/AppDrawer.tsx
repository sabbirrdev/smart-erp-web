import React from 'react'
import { Drawer, type DrawerProps } from 'antd'

export interface AppDrawerProps extends DrawerProps {
  subtitle?: string
}

export const AppDrawer: React.FC<AppDrawerProps> = ({ title, subtitle, width = 560, children, ...props }) => {
  return (
    <Drawer
      destroyOnClose
      width={width}
      title={
        subtitle ? (
          <div>
            <div style={{ fontSize: 15, fontWeight: 700 }}>{title}</div>
            <div style={{ fontSize: 12, fontWeight: 400, color: 'var(--text-secondary)', marginTop: 2 }}>
              {subtitle}
            </div>
          </div>
        ) : (
          title
        )
      }
      {...props}
    >
      {children}
    </Drawer>
  )
}
