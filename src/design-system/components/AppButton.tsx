import React from 'react'
import { Button, type ButtonProps } from 'antd'

export interface AppButtonProps extends ButtonProps {
  icon?: React.ReactNode
}

export const AppButton: React.FC<AppButtonProps> = ({ children, ...props }) => {
  return <Button {...props}>{children}</Button>
}
