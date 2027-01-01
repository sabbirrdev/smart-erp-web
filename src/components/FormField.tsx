import React, { type ReactNode } from 'react'

interface FormFieldProps {
  label: string
  required?: boolean
  error?: string
  hint?: string
  span2?: boolean
  children: ReactNode
}

export const FormField: React.FC<FormFieldProps> = ({
  label,
  required = false,
  error,
  hint,
  span2 = false,
  children,
}) => {
  return (
    <div className={`erp-form-field ${span2 ? 'span-2' : ''}`.trim()}>
      <label className="erp-form-label">
        <span>{label}</span>
        {required && <span className="erp-form-req">*</span>}
      </label>
      {children}
      {error && <span className="erp-form-error">{error}</span>}
      {!error && hint && <span className="erp-form-hint">{hint}</span>}
    </div>
  )
}
