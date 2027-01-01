import React, { useMemo, useState } from 'react'
import { Button, Divider, Input, Select, Space } from 'antd'
import { Check, Pencil, Plus } from 'lucide-react'
import { useRelationalDb } from '../../platform/useRelationalDb'
import { notifySuccess, notifyWarning } from '../utils/uiFeedback'

export interface MasterOptionSelectProps {
  optionType: string
  value?: string
  onChange?: (value: string) => void
  placeholder?: string
  fallbackOptions?: string[]
  disabled?: boolean
  style?: React.CSSProperties
  className?: string
  allowClear?: boolean
}

export const MasterOptionSelect: React.FC<MasterOptionSelectProps> = ({
  optionType,
  value,
  onChange,
  placeholder = 'Select or add option...',
  fallbackOptions = [],
  disabled = false,
  style,
  className,
  allowClear = false,
}) => {
  const db = useRelationalDb()
  const [newName, setNewName] = useState('')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editingText, setEditingText] = useState('')
  const [saving, setSaving] = useState(false)

  const dbOptions = useMemo(() => db.getOptionsByType(optionType), [db, optionType])

  const selectOptions = useMemo(() => {
    const map = new Map<string, { label: string; value: string; id?: number }>()
    for (const opt of dbOptions) {
      map.set(opt.name, { label: opt.name, value: opt.name, id: opt.id })
    }
    for (const fb of fallbackOptions) {
      if (fb && !map.has(fb)) {
        map.set(fb, { label: fb, value: fb })
      }
    }
    if (value && !map.has(value)) {
      map.set(value, { label: value, value })
    }
    return Array.from(map.values())
  }, [dbOptions, fallbackOptions, value])

  const handleAdd = async () => {
    const trimmed = newName.trim()
    if (!trimmed) {
      notifyWarning('Enter a value name first')
      return
    }
    setSaving(true)
    try {
      await db.saveMasterOption({
        optionType,
        code: trimmed,
        name: trimmed,
        sortOrder: dbOptions.length + 1,
      })
      setNewName('')
      onChange?.(trimmed)
      notifySuccess(`Added "${trimmed}"`)
    } catch (err) {
      notifyWarning(err instanceof Error ? err.message : 'Failed to save option')
    } finally {
      setSaving(false)
    }
  }

  const handleUpdate = async (id: number, originalValue: string) => {
    const trimmed = editingText.trim()
    if (!trimmed) return
    setSaving(true)
    try {
      await db.saveMasterOption({
        id,
        optionType,
        code: trimmed,
        name: trimmed,
      })
      if (value === originalValue) {
        onChange?.(trimmed)
      }
      setEditingId(null)
      setEditingText('')
      notifySuccess(`Updated to "${trimmed}"`)
    } catch (err) {
      notifyWarning(err instanceof Error ? err.message : 'Failed to update option')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Select
      showSearch
      allowClear={allowClear}
      disabled={disabled}
      value={value || undefined}
      onChange={(val) => onChange?.(val || '')}
      placeholder={placeholder}
      className={className}
      style={{ width: '100%', ...style }}
      options={selectOptions}
      optionRender={(option) => {
        const matched = dbOptions.find((d) => d.name === option.value)
        const isEditing = matched && editingId === matched.id
        if (isEditing && matched) {
          return (
            <div
              style={{ display: 'flex', alignItems: 'center', gap: 6 }}
              onClick={(e) => e.stopPropagation()}
            >
              <Input
                size="small"
                value={editingText}
                onChange={(e) => setEditingText(e.target.value)}
                onPressEnter={() => handleUpdate(matched.id, matched.name)}
                autoFocus
              />
              <Button
                size="small"
                type="primary"
                icon={<Check size={12} />}
                loading={saving}
                onClick={() => handleUpdate(matched.id, matched.name)}
              />
            </div>
          )
        }
        return (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>{option.label}</span>
            {matched && (
              <Button
                type="text"
                size="small"
                icon={<Pencil size={12} />}
                title="Edit option"
                onClick={(e) => {
                  e.stopPropagation()
                  setEditingId(matched.id)
                  setEditingText(matched.name)
                }}
              />
            )}
          </div>
        )
      }}
      dropdownRender={(menu) => (
        <>
          {menu}
          <Divider style={{ margin: '6px 0' }} />
          <Space style={{ padding: '0 8px 6px', width: '100%' }}>
            <Input
              size="small"
              placeholder="New option..."
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => e.stopPropagation()}
              onPressEnter={handleAdd}
            />
            <Button
              size="small"
              type="primary"
              icon={<Plus size={13} />}
              loading={saving}
              onClick={handleAdd}
            >
              Add
            </Button>
          </Space>
        </>
      )}
    />
  )
}
