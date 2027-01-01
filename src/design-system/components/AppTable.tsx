import React, { useMemo, useState, type ReactNode } from 'react'
import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type OnChangeFn,
  type RowSelectionState,
  type SortingState,
  type VisibilityState,
} from '@tanstack/react-table'
import { Alert, Button, Checkbox, Dropdown, Input, Pagination, Spin } from 'antd'
import { ArrowDown, ArrowUp, ArrowUpDown, Columns3, Search } from 'lucide-react'
import { useTheme } from '../hooks/useTheme'
import { AppEmptyState } from './AppEmptyState'

export interface AppTableProps<T extends object> {
  columns: ColumnDef<T, unknown>[]
  data: T[]
  getRowId?: (row: T, index: number) => string
  loading?: boolean
  error?: string | null
  emptyMessage?: string

  // Search & Toolbar
  searchable?: boolean
  searchValue?: string
  onSearchChange?: (val: string) => void
  searchPlaceholder?: string
  filters?: ReactNode
  toolbarActions?: ReactNode

  // Sorting (server-side or client-side)
  sorting?: SortingState
  onSortingChange?: OnChangeFn<SortingState>
  manualSorting?: boolean

  // Pagination (server-side or automatic client-side fallback)
  paginated?: boolean
  page?: number
  pageSize?: number
  total?: number
  onPageChange?: (page: number, pageSize: number) => void

  // Row Selection & Bulk Actions
  selectable?: boolean
  rowSelection?: RowSelectionState
  onRowSelectionChange?: OnChangeFn<RowSelectionState>
  bulkActions?: (selectedRows: T[]) => ReactNode

  onRowClick?: (row: T) => void
}

export function AppTable<T extends object>({
  columns,
  data,
  getRowId,
  loading = false,
  error = null,
  emptyMessage = 'No records found',
  // Search & Toolbar
  searchable = true,
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search...',
  filters,
  toolbarActions,
  sorting: externalSorting,
  onSortingChange: externalOnSortingChange,
  manualSorting = false,
  paginated = true,
  page = 1,
  pageSize = 15,
  total,
  onPageChange,
  selectable = false,
  rowSelection: externalRowSelection,
  onRowSelectionChange: externalOnRowSelectionChange,
  bulkActions,
  onRowClick,
}: AppTableProps<T>) {
  const { tokens } = useTheme()
  const [internalSorting, setInternalSorting] = useState<SortingState>([])
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({})
  const [internalSelection, setInternalSelection] = useState<RowSelectionState>({})
  const [internalSearch, setInternalSearch] = useState('')
  const [internalPage, setInternalPage] = useState(1)
  const [internalPageSize, setInternalPageSize] = useState(pageSize)

  const isServerSearch = typeof onSearchChange === 'function'
  const isServerPagination = typeof onPageChange === 'function'
  const activeSearch = isServerSearch ? (searchValue ?? '') : internalSearch
  const activePage = isServerPagination ? page : internalPage
  const activePageSize = isServerPagination ? pageSize : internalPageSize

  const handleSearchChange = (val: string) => {
    if (isServerSearch) {
      onSearchChange(val)
    } else {
      setInternalSearch(val)
      setInternalPage(1)
    }
  }

  const handlePageChange = (p: number, ps: number) => {
    if (isServerPagination) {
      onPageChange(p, ps)
    } else {
      setInternalPage(ps !== internalPageSize ? 1 : p)
      setInternalPageSize(ps)
    }
  }

  const filteredData = useMemo(() => {
    if (isServerSearch) return data
    const query = activeSearch.trim().toLowerCase()
    if (!query) return data
    return data.filter((row) => {
      try {
        return JSON.stringify(row).toLowerCase().includes(query)
      } catch {
        return Object.values(row as Record<string, unknown>).some((val) =>
          String(val ?? '').toLowerCase().includes(query),
        )
      }
    })
  }, [data, isServerSearch, activeSearch])

  const effectiveTotal =
    isServerPagination && typeof total === 'number' ? total : filteredData.length
  const maxPage = Math.max(1, Math.ceil(effectiveTotal / Math.max(1, activePageSize)))
  const safePage = Math.min(activePage, maxPage)

  const pagedData = useMemo(() => {
    if (isServerPagination || !paginated) return filteredData
    const start = (safePage - 1) * activePageSize
    return filteredData.slice(start, start + activePageSize)
  }, [filteredData, isServerPagination, paginated, safePage, activePageSize])

  const sorting = externalSorting ?? internalSorting
  const onSortingChange = externalOnSortingChange ?? setInternalSorting
  const rowSelection = externalRowSelection ?? internalSelection
  const onRowSelectionChange = externalOnRowSelectionChange ?? setInternalSelection

  const tableColumns = useMemo<ColumnDef<T, unknown>[]>(() => {
    if (!selectable) return columns
    const selectCol: ColumnDef<T, unknown> = {
      id: '__select__',
      size: 40,
      enableSorting: false,
      enableHiding: false,
      header: ({ table }) => (
        <Checkbox
          checked={table.getIsAllPageRowsSelected()}
          indeterminate={table.getIsSomePageRowsSelected()}
          onChange={table.getToggleAllPageRowsSelectedHandler()}
        />
      ),
      cell: ({ row }) => (
        <div onClick={(e) => e.stopPropagation()}>
          <Checkbox
            checked={row.getIsSelected()}
            disabled={!row.getCanSelect()}
            onChange={row.getToggleSelectedHandler()}
          />
        </div>
      ),
    }
    return [selectCol, ...columns]
  }, [columns, selectable])

  const table = useReactTable({
    data: pagedData,
    columns: tableColumns,
    getRowId: getRowId ? (row, idx) => getRowId(row, idx) : undefined,
    state: {
      sorting,
      columnVisibility,
      rowSelection,
    },
    manualSorting,
    enableRowSelection: selectable,
    onSortingChange,
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: manualSorting ? undefined : getSortedRowModel(),
  })

  const selectedRows = table.getSelectedRowModel().rows.map((r) => r.original)

  const visibilityMenuItems = table
    .getAllLeafColumns()
    .filter((col) => col.getCanHide())
    .map((col) => ({
      key: col.id,
      label: (
        <Checkbox
          checked={col.getIsVisible()}
          onChange={col.getToggleVisibilityHandler()}
        >
          {typeof col.columnDef.header === 'string' ? col.columnDef.header : col.id}
        </Checkbox>
      ),
    }))

  return (
    <div
      style={{
        background: tokens.colors.surface,
        border: `1px solid ${tokens.colors.border}`,
        borderRadius: tokens.radii.lg,
        boxShadow: tokens.shadows.xs,
        overflow: 'hidden',
      }}
    >
      {/* Toolbar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          padding: '10px 14px',
          borderBottom: `1px solid ${tokens.colors.border}`,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {searchable && (
            <Input
              allowClear
              prefix={<Search size={14} style={{ color: tokens.colors.textMuted }} />}
              value={activeSearch}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              style={{ width: 240 }}
            />
          )}
          {filters}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {toolbarActions}
          {visibilityMenuItems.length > 0 && (
            <Dropdown menu={{ items: visibilityMenuItems }} trigger={['click']}>
              <Button icon={<Columns3 size={14} />}>Columns</Button>
            </Dropdown>
          )}
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectable && selectedRows.length > 0 && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '8px 14px',
            background: tokens.colors.primaryLight,
            borderBottom: `1px solid ${tokens.colors.border}`,
            fontSize: 13,
            fontWeight: 500,
            color: tokens.colors.primaryNavy,
          }}
        >
          <span>{selectedRows.length} selected</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {bulkActions?.(selectedRows)}
          </div>
        </div>
      )}

      {/* Error Banner */}
      {error && (
        <div style={{ padding: 12 }}>
          <Alert type="error" message={error} showIcon />
        </div>
      )}

      {/* Table Body */}
      <div style={{ width: '100%', overflowX: 'auto', maxHeight: 620 }}>
        <Spin spinning={loading}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
            <thead>
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id}>
                  {hg.headers.map((header) => {
                    const canSort = header.column.getCanSort()
                    const sorted = header.column.getIsSorted()
                    return (
                      <th
                        key={header.id}
                        onClick={canSort ? header.column.getToggleSortingHandler() : undefined}
                        style={{
                          position: 'sticky',
                          top: 0,
                          zIndex: 2,
                          background: tokens.colors.surfaceSecondary,
                          color: tokens.colors.textSecondary,
                          fontWeight: 500,
                          fontSize: 12,
                          textTransform: 'uppercase',
                          letterSpacing: '0.03em',
                          padding: '9px 12px',
                          borderBottom: `1px solid ${tokens.colors.border}`,
                          whiteSpace: 'nowrap',
                          cursor: canSort ? 'pointer' : 'default',
                          userSelect: 'none',
                          width: header.getSize() !== 150 ? header.getSize() : undefined,
                        }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          {header.isPlaceholder
                            ? null
                            : flexRender(header.column.columnDef.header, header.getContext())}
                          {canSort &&
                            (sorted === 'asc' ? (
                              <ArrowUp size={12} />
                            ) : sorted === 'desc' ? (
                              <ArrowDown size={12} />
                            ) : (
                              <ArrowUpDown size={12} style={{ opacity: 0.4 }} />
                            ))}
                        </span>
                      </th>
                    )
                  })}
                </tr>
              ))}
            </thead>
            <tbody>
              {table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td colSpan={tableColumns.length} style={{ padding: 0 }}>
                    <AppEmptyState description={emptyMessage} />
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    onClick={() => onRowClick?.(row.original)}
                    style={{
                      borderBottom: `1px solid ${tokens.colors.border}`,
                      background: row.getIsSelected() ? tokens.colors.primaryLight : 'transparent',
                      cursor: onRowClick ? 'pointer' : 'default',
                    }}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td
                        key={cell.id}
                        style={{
                          padding: '9px 12px',
                          color: tokens.colors.text,
                          verticalAlign: 'middle',
                          height: 40,
                        }}
                      >
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </Spin>
      </div>

      {/* Pagination Footer */}
      {(paginated || isServerPagination) && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 14px',
            borderTop: `1px solid ${tokens.colors.border}`,
            background: tokens.colors.surfaceSecondary,
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <span style={{ fontSize: 12, color: tokens.colors.textSecondary }}>
            Total {effectiveTotal} records
          </span>
          <Pagination
            size="small"
            current={safePage}
            pageSize={activePageSize}
            total={effectiveTotal}
            showSizeChanger
            pageSizeOptions={['10', '15', '25', '50']}
            onChange={handlePageChange}
          />
        </div>
      )}
    </div>
  )
}
