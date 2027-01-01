import type { ErpThemeTokens } from './tokens'
import { typography } from '../typography/typography'

export function createChartTheme(tokens: ErpThemeTokens) {
  return {
    color: [
      tokens.colors.primaryNavy,
      tokens.colors.accentTeal,
      tokens.colors.primaryBlue,
      tokens.colors.warning,
      tokens.colors.success,
      tokens.colors.danger,
      '#64748B',
    ],
    backgroundColor: 'transparent',
    textStyle: {
      fontFamily: typography.fontFamily,
      color: tokens.colors.text,
      fontSize: 12,
    },
    title: {
      textStyle: {
        color: tokens.colors.text,
        fontWeight: typography.weights.bold,
        fontSize: typography.sizes.cardHeading,
      },
      subtextStyle: {
        color: tokens.colors.textSecondary,
        fontSize: typography.sizes.secondaryText,
      },
    },
    legend: {
      textStyle: {
        color: tokens.colors.textSecondary,
        fontSize: 12,
      },
    },
    tooltip: {
      backgroundColor: tokens.colors.surface,
      borderColor: tokens.colors.border,
      borderWidth: 1,
      textStyle: {
        color: tokens.colors.text,
        fontSize: 12,
      },
    },
    categoryAxis: {
      axisLine: { lineStyle: { color: tokens.colors.border } },
      axisTick: { show: false },
      axisLabel: { color: tokens.colors.textSecondary, fontSize: 11 },
      splitLine: { show: false },
    },
    valueAxis: {
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: tokens.colors.textSecondary, fontSize: 11 },
      splitLine: { lineStyle: { color: tokens.colors.border, type: 'dashed' as const } },
    },
  }
}
