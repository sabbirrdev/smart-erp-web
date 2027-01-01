import React from 'react'
import { Select, type SelectProps } from 'antd'

export function AppSelect<T = unknown>(props: SelectProps<T>) {
  return (
    <Select<T>
      showSearch
      optionFilterProp="label"
      style={{ width: '100%', ...props.style }}
      {...props}
    />
  )
}
