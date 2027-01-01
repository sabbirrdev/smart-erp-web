import React from 'react'
import { Modal, type ModalProps } from 'antd'

export interface AppModalProps extends ModalProps {
  subtitle?: string
}

export const AppModal: React.FC<AppModalProps> = ({ title, subtitle, children, ...props }) => {
  return (
    <Modal
      destroyOnClose
      maskClosable={false}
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
    </Modal>
  )
}
