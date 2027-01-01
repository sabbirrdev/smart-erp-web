import React, { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, X } from 'lucide-react'

export interface MultiSelectOption {
  value: string | number
  label: string
  meta?: string
}

interface MultiSelectProps {
  options: MultiSelectOption[]
  selected: Array<string | number>
  onChange: (next: Array<string | number>) => void
  placeholder?: string
}

export const MultiSelect: React.FC<MultiSelectProps> = ({
  options,
  selected,
  onChange,
  placeholder = 'Select items...',
}) => {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  const selectedSet = useMemo(() => new Set(selected), [selected])
  const optionMap = useMemo(() => {
    const map = new Map<string | number, MultiSelectOption>()
    options.forEach((opt) => map.set(opt.value, opt))
    return map
  }, [options])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return options
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.meta && opt.meta.toLowerCase().includes(q))
    )
  }, [options, search])

  const toggleValue = (val: string | number) => {
    if (selectedSet.has(val)) {
      onChange(selected.filter((v) => v !== val))
    } else {
      onChange([...selected, val])
    }
  }

  return (
    <div className="erp-multiselect" ref={containerRef}>
      <div
        className="erp-multiselect-trigger"
        onClick={() => setOpen((prev) => !prev)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            setOpen((prev) => !prev)
          }
        }}
      >
        <div className="erp-multiselect-chips">
          {selected.length === 0 ? (
            <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>{placeholder}</span>
          ) : (
            selected.map((val) => {
              const opt = optionMap.get(val)
              return (
                <span key={String(val)} className="erp-multiselect-chip">
                  {opt?.label ?? String(val)}
                  <button
                    type="button"
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', display: 'inline-flex' }}
                    onClick={(e) => {
                      e.stopPropagation()
                      toggleValue(val)
                    }}
                    aria-label={`Remove ${opt?.label ?? val}`}
                  >
                    <X size={12} />
                  </button>
                </span>
              )
            })
          )}
        </div>
        <ChevronDown size={15} style={{ color: 'var(--text-secondary)', flexShrink: 0 }} />
      </div>

      {open && (
        <div className="erp-multiselect-menu">
          <div className="erp-multiselect-search">
            <input
              type="text"
              className="erp-input"
              style={{ height: '30px', fontSize: '12.5px' }}
              placeholder="Filter..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              autoFocus
            />
          </div>
          <div className="erp-multiselect-list">
            {filtered.length === 0 ? (
              <div style={{ padding: '8px', fontSize: '12px', color: 'var(--text-secondary)' }}>
                No matching options
              </div>
            ) : (
              filtered.map((opt) => (
                <label key={String(opt.value)} className="erp-multiselect-option">
                  <input
                    type="checkbox"
                    checked={selectedSet.has(opt.value)}
                    onChange={() => toggleValue(opt.value)}
                  />
                  <span>{opt.label}</span>
                  {opt.meta && (
                    <span style={{ marginLeft: 'auto', fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                      {opt.meta}
                    </span>
                  )}
                </label>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
