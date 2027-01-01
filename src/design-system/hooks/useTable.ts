import { useCallback, useState } from 'react'
import type { SortingState, VisibilityState, RowSelectionState } from '@tanstack/react-table'
import { usePagination } from './usePagination'

export interface UseTableOptions {
  initialPageSize?: number
  initialSortBy?: string
  initialSortDesc?: boolean
}

export function useTable(options: UseTableOptions = {}) {
  const { initialPageSize = 15, initialSortBy, initialSortDesc = false } = options
  const pagination = usePagination(initialPageSize)
  const [search, setSearchState] = useState('')
  const [sorting, setSorting] = useState<SortingState>(
    initialSortBy ? [{ id: initialSortBy, desc: initialSortDesc }] : []
  )
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({})
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})
  const [filters, setFilters] = useState<Record<string, unknown>>({})

  const setSearch = useCallback(
    (value: string) => {
      setSearchState(value)
      pagination.resetPagination()
    },
    [pagination]
  )

  const updateFilter = useCallback(
    (key: string, value: unknown) => {
      setFilters((prev) => ({ ...prev, [key]: value }))
      pagination.resetPagination()
    },
    [pagination]
  )

  const clearFilters = useCallback(() => {
    setFilters({})
    setSearchState('')
    pagination.resetPagination()
  }, [pagination])

  const sortParam = sorting.length > 0 ? `${sorting[0].id},${sorting[0].desc ? 'desc' : 'asc'}` : undefined

  return {
    ...pagination,
    search,
    setSearch,
    sorting,
    setSorting,
    sortParam,
    columnVisibility,
    setColumnVisibility,
    rowSelection,
    setRowSelection,
    filters,
    updateFilter,
    clearFilters,
  }
}
