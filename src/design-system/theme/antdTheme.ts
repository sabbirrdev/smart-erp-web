import { theme as antdBuiltinTheme, type ThemeConfig } from 'antd'
import { typography } from '../typography/typography'
import type { ErpThemeTokens } from './tokens'

export function createAntdTheme(tokens: ErpThemeTokens): ThemeConfig {
  const isDark = tokens.mode === 'dark'

  return {
    algorithm: isDark ? antdBuiltinTheme.darkAlgorithm : antdBuiltinTheme.defaultAlgorithm,
    token: {
      colorPrimary: tokens.colors.primaryNavy,
      colorInfo: tokens.colors.info,
      colorSuccess: tokens.colors.success,
      colorWarning: tokens.colors.warning,
      colorError: tokens.colors.danger,
      colorBgBase: tokens.colors.surface,
      colorBgLayout: tokens.colors.background,
      colorBgContainer: tokens.colors.surface,
      colorBgElevated: tokens.colors.surface,
      colorTextBase: tokens.colors.text,
      colorText: tokens.colors.text,
      colorTextSecondary: tokens.colors.textSecondary,
      colorBorder: tokens.colors.border,
      colorBorderSecondary: tokens.colors.border,
      fontFamily: typography.fontFamily,
      fontSize: typography.sizes.body,
      borderRadius: tokens.radii.md,
      borderRadiusSM: tokens.radii.sm,
      borderRadiusLG: tokens.radii.lg,
      controlHeight: tokens.controlHeights.md,
      controlHeightSM: tokens.controlHeights.sm,
      controlHeightLG: tokens.controlHeights.lg,
      boxShadow: tokens.shadows.sm,
      boxShadowSecondary: tokens.shadows.md,
    },
    components: {
      Button: {
        fontWeight: typography.weights.medium,
        controlHeight: tokens.controlHeights.md,
        borderRadius: tokens.radii.md,
      },
      Input: {
        controlHeight: tokens.controlHeights.md,
        borderRadius: tokens.radii.md,
        activeBorderColor: tokens.colors.primaryBlue,
        hoverBorderColor: tokens.colors.primaryBlue,
      },
      Select: {
        controlHeight: tokens.controlHeights.md,
        borderRadius: tokens.radii.md,
      },
      Table: {
        headerBg: tokens.colors.surfaceSecondary,
        headerColor: tokens.colors.textSecondary,
        headerSplitColor: tokens.colors.border,
        rowHoverBg: tokens.colors.surfaceHover,
        borderColor: tokens.colors.border,
        cellPaddingBlock: 9,
        cellPaddingInline: 12,
        fontSize: typography.sizes.tableContent,
      },
      Modal: {
        borderRadiusLG: tokens.radii.lg,
        headerBg: tokens.colors.surface,
        contentBg: tokens.colors.surface,
      },
      Drawer: {
        colorBgElevated: tokens.colors.surface,
      },
      Alert: {
        colorSuccessBg: tokens.colors.successBg,
        colorSuccessBorder: tokens.colors.success,
        colorWarningBg: tokens.colors.warningBg,
        colorWarningBorder: tokens.colors.warning,
        colorErrorBg: tokens.colors.dangerBg,
        colorErrorBorder: tokens.colors.danger,
        colorInfoBg: tokens.colors.infoBg,
        colorInfoBorder: tokens.colors.info,
      },
      Menu: {
        itemBorderRadius: tokens.radii.md,
        itemBg: tokens.colors.sidebarBg,
        subMenuItemBg: tokens.colors.sidebarSecondary,
        itemSelectedBg: tokens.colors.sidebarActive,
        itemColor: tokens.colors.sidebarText,
        itemSelectedColor: tokens.colors.sidebarTextActive,
        darkItemBg: tokens.colors.sidebarBg,
        darkSubMenuItemBg: tokens.colors.sidebarSecondary,
        darkItemSelectedBg: tokens.colors.sidebarActive,
        darkItemColor: tokens.colors.sidebarText,
        darkItemSelectedColor: tokens.colors.sidebarTextActive,
      },
      Dropdown: {
        borderRadiusLG: tokens.radii.md,
      },
      Notification: {
        borderRadiusLG: tokens.radii.lg,
      },
      Tabs: {
        inkBarColor: tokens.colors.primaryNavy,
        itemSelectedColor: tokens.colors.primaryNavy,
        itemHoverColor: tokens.colors.primaryBlue,
      },
      Card: {
        headerBg: tokens.colors.surfaceSecondary,
        colorBgContainer: tokens.colors.surface,
        colorBorderSecondary: tokens.colors.border,
        borderRadiusLG: tokens.radii.lg,
        paddingLG: 16,
      },
    },
  }
}
