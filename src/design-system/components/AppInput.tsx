import React from 'react'
import { Input, type InputProps } from 'antd'
import type { TextAreaProps } from 'antd/es/input'

export const AppInput: React.FC<InputProps> = (props) => {
  return <Input {...props} />
}

export const AppTextArea: React.FC<TextAreaProps> = (props) => {
  return <Input.TextArea {...props} />
}
