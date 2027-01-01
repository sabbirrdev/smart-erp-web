import { useCallback, useState } from 'react'

export interface PaginationState {
  page: number
  pageSize: number
  total: number
}

export function usePagination(initialPageSize = 15) {
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(initialPageSize)
  const [total, setTotal] = useState(0)

  const handlePageChange = useCallback((nextPage: number, nextSize?: number) => {
    setPage(nextPage)
    if (typeof nextSize === 'number' && nextSize !== pageSize) {
      setPageSize(nextSize)
    }
  }, [pageSize])

  const resetPagination = useCallback(() => {
    setPage(1)
  }, [])

  return {
    page,
    pageSize,
    total,
    setPage,
    setPageSize,
    setTotal,
    handlePageChange,
    resetPagination,
  }
}
