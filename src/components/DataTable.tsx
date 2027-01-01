import React, { useMemo, useState, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Search } from 'lucide-react'

export interface DataTableColumn<T> {
  key: string
  header: string
  width?: string
  align?: 'left' | 'center' | 'right'
  sortable?: boolean
  render: (row: T) => ReactNode
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[]
  data: T[]
  rowKey: (row: T) => string | number
  loading?: boolean
  emptyMessage?: string

  // Search & Filters
  searchValue?: string
  onSearchChange?: (val: string) => void
  searchPlaceholder?: string
  filters?: ReactNode
  toolbarActions?: ReactNode

  // Sorting
  sortBy?: string
  sortDir?: 'asc' | 'desc'
  onSortChange?: (key: string, dir: 'asc' | 'desc') => void

  // Pagination (Server-side or Client-side)
  page?: number
  pageSize?: number
  totalItems?: number
  onPageChange?: (page: number) => void
  onPageSizeChange?: (size: number) => void

  // Selection & Bulk Actions
  selectable?: boolean
  selectedKeys?: Array<string | number>
  onSelectionChange?: (keys: Array<string | number>) => void
  bulkActions?: ReactNode

  onRowClick?: (row: T) => void
}

export function DataTable<T>({
  columns,
  data,
  rowKey,
  loading = false,
  emptyMessage = 'No records found.',
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search records...',
  filters,
  toolbarActions,
  sortBy,
  sortDir = 'asc',
  onSortChange,
  page = 1,
  pageSize = 15,
  totalItems,
  onPageChange,
  onPageSizeChange,
  selectable = false,
  selectedKeys = [],
  onSelectionChange,
  bulkActions,
  onRowClick,
}: DataTableProps<T>) {
  const [internalPage, setInternalPage] = useState(1)
  const isServerPaginated = typeof totalItems === 'number' && typeof onPageChange === 'function'
  const activePage = isServerPaginated ? page : internalPage
  const effectiveTotal = isServerPaginated ? totalItems! : data.length
  const totalPages = Math.max(1, Math.ceil(effectiveTotal / pageSize))

  const visibleRows = useMemo(() => {
    if (isServerPaginated) return data
    const start = (activePage - 1) * pageSize
    return data.slice(start, start + pageSize)
  }, [data, isServerPaginated, activePage, pageSize])

  const selectedSet = useMemo(() => new Set(selectedKeys), [selectedKeys])
  const allVisibleSelected =
    visibleRows.length > 0 && visibleRows.every((r) => selectedSet.has(rowKey(r)))

  const toggleAllVisible = () => {
    if (!onSelectionChange) return
    if (allVisibleSelected) {
      const visibleKeys = new Set(visibleRows.map(rowKey))
      onSelectionChange(selectedKeys.filter((k) => !visibleKeys.has(k)))
    } else {
      const merged = new Set(selectedKeys)
      visibleRows.forEach((r) => merged.add(rowKey(r)))
      onSelectionChange(Array.from(merged))
    }
  }

  const toggleRow = (key: string | number) => {
    if (!onSelectionChange) return
    if (selectedSet.has(key)) {
      onSelectionChange(selectedKeys.filter((k) => k !== key))
    } else {
      onSelectionChange([...selectedKeys, key])
    }
  }

  const handleSort = (col: DataTableColumn<T>) => {
    if (!col.sortable || !onSortChange) return
    const nextDir: 'asc' | 'desc' = sortBy === col.key && sortDir === 'asc' ? 'desc' : 'asc'
    onSortChange(col.key, nextDir)
  }

  const goToPage = (next: number) => {
    const clamped = Math.max(1, Math.min(totalPages, next))
    if (isServerPaginated) {
      onPageChange?.(clamped)
    } else {
      setInternalPage(clamped)
    }
  }

  const startIndex = effectiveTotal === 0 ? 0 : (activePage - 1) * pageSize + 1
  const endIndex = Math.min(effectiveTotal, activePage * pageSize)

  return (
    <div className="erp-dt-card">
      {(onSearchChange || filters || toolbarActions) && (
        <div className="erp-dt-toolbar">
          <div className="erp-dt-toolbar-left">
            {onSearchChange && (
              <div className="erp-dt-search">
                <Search size={14} />
                <input
                  type="text"
                  value={searchValue ?? ''}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder={searchPlaceholder}
                />
              </div>
            )}
            {filters}
          </div>
          {toolbarActions && <div className="erp-dt-toolbar-right">{toolbarActions}</div>}
        </div>
      )}

      {selectable && selectedKeys.length > 0 && (
        <div className="erp-dt-bulk-bar">
          <span>{selectedKeys.length} selected</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>{bulkActions}</div>
        </div>
      )}

      <div className="erp-dt-scroll">
        <table className="erp-dt-table">
          <thead>
            <tr>
              {selectable && (
                <th style={{ width: '38px', textAlign: 'center' }}>
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={toggleAllVisible}
                    aria-label="Select all rows"
                  />
                </th>
              )}
              {columns.map((col) => (
                <th
                  key={col.key}
                  style={{ width: col.width, textAlign: col.align ?? 'left' }}
                  className={col.sortable ? 'sortable' : ''}
                  onClick={() => handleSort(col)}
                >
                  <span className="erp-dt-th-inner">
                    {col.header}
                    {col.sortable && (
                      sortBy === col.key ? (
                        sortDir === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />
                      ) : (
                        <ArrowUpDown size={12} style={{ opacity: 0.4 }} />
                      )
                    )}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={columns.length + (selectable ? 1 : 0)} className="erp-dt-empty">
                  Loading records...
                </td>
              </tr>
            ) : visibleRows.length === 0 ? (
              <tr>
                <td colSpan={columns.length + (selectable ? 1 : 0)} className="erp-dt-empty">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              visibleRows.map((row) => {
                const key = rowKey(row)
                const isSelected = selectedSet.has(key)
                return (
                  <tr
                    key={key}
                    className={isSelected ? 'selected' : ''}
                    style={onRowClick ? { cursor: 'pointer' } : undefined}
                    onClick={() => onRowClick?.(row)}
                  >
                    {selectable && (
                      <td
                        style={{ textAlign: 'center' }}
                        onClick={(e) => {
                          e.stopPropagation()
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleRow(key)}
                          aria-label={`Select row ${key}`}
                        />
                      </td>
                    )}
                    {columns.map((col) => (
                      <td key={col.key} style={{ textAlign: col.align ?? 'left' }}>
                        {col.render(row)}
                      </td>
                    ))}
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="erp-dt-footer">
        <div>
          Showing {startIndex}–{endIndex} of {effectiveTotal}
        </div>
        <div className="erp-dt-pagination">
          {onPageSizeChange && (
            <select
              className="erp-select"
              style={{ height: '28px', width: 'auto', fontSize: '12px' }}
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
            >
              {[10, 15, 25, 50].map((s) => (
                <option key={s} value={s}>
                  {s} / page
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            className="erp-dt-page-btn"
            disabled={activePage <= 1}
            onClick={() => goToPage(activePage - 1)}
            aria-label="Previous page"
          >
            <ChevronLeft size={14} />
          </button>
          <span style={{ padding: '0 6px', fontSize: '12.5px' }}>
            Page {activePage} of {totalPages}
          </span>
          <button
            type="button"
            className="erp-dt-page-btn"
            disabled={activePage >= totalPages}
            onClick={() => goToPage(activePage + 1)}
            aria-label="Next page"
          >
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </div>
  )
}
