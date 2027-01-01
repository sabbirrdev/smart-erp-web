import React, { useEffect, useRef } from 'react'
import * as echarts from 'echarts'
import type { EChartsOption } from 'echarts'
import { Download } from 'lucide-react'
import { Button, Spin } from 'antd'
import { useTheme } from '../hooks/useTheme'
import { AppEmptyState } from './AppEmptyState'

interface AppChartProps {
  title?: string
  subtitle?: string
  option: EChartsOption
  height?: number
  loading?: boolean
  empty?: boolean
  exportFileName?: string
  extra?: React.ReactNode
}

export const AppChart: React.FC<AppChartProps> = ({
  title,
  subtitle,
  option,
  height = 290,
  loading = false,
  empty = false,
  exportFileName,
  extra,
}) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<echarts.ECharts | null>(null)
  const { tokens, chartTheme } = useTheme()

  useEffect(() => {
    if (!containerRef.current || empty) return
    const instance = echarts.init(containerRef.current)
    chartRef.current = instance

    const handleResize = () => instance.resize()
    const observer = new ResizeObserver(handleResize)
    observer.observe(containerRef.current)

    return () => {
      observer.disconnect()
      instance.dispose()
      chartRef.current = null
    }
  }, [empty])

  useEffect(() => {
    if (!chartRef.current || empty) return
    chartRef.current.setOption(
      {
        color: chartTheme.color,
        textStyle: chartTheme.textStyle,
        tooltip: chartTheme.tooltip,
        legend: chartTheme.legend,
        ...option,
      },
      true
    )
  }, [option, chartTheme, empty])

  const handleExport = () => {
    if (!chartRef.current) return
    const url = chartRef.current.getDataURL({
      type: 'png',
      pixelRatio: 2,
      backgroundColor: tokens.colors.surface,
    })
    const a = document.createElement('a')
    a.href = url
    a.download = `${exportFileName || 'chart'}.png`
    a.click()
  }

  return (
    <div
      style={{
        background: tokens.colors.surface,
        border: `1px solid ${tokens.colors.border}`,
        borderRadius: tokens.radii.lg,
        padding: 16,
        boxShadow: tokens.shadows.xs,
      }}
    >
      {(title || extra || exportFileName) && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            marginBottom: 12,
          }}
        >
          <div>
            {title && (
              <div style={{ fontSize: 15, fontWeight: 700, color: tokens.colors.text }}>
                {title}
              </div>
            )}
            {subtitle && (
              <div style={{ fontSize: 12, color: tokens.colors.textSecondary }}>{subtitle}</div>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {extra}
            {exportFileName && !empty && (
              <Button
                size="small"
                type="text"
                icon={<Download size={14} />}
                onClick={handleExport}
                title="Export PNG"
              />
            )}
          </div>
        </div>
      )}

      {loading ? (
        <div style={{ height, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Spin />
        </div>
      ) : empty ? (
        <div style={{ height, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <AppEmptyState description="No chart data available for selected filters" />
        </div>
      ) : (
        <div ref={containerRef} style={{ width: '100%', height }} />
      )}
    </div>
  )
}
