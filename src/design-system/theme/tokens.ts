export interface ErpThemeTokens {
  mode: 'light' | 'dark'
  colors: {
    primaryNavy: string
    primaryBlue: string
    primaryHover: string
    primaryLight: string
    accentTeal: string
    accentLight: string
    background: string
    surface: string
    surfaceSecondary: string
    surfaceHover: string
    sidebarBg: string
    sidebarSecondary: string
    sidebarActive: string
    sidebarText: string
    sidebarTextActive: string
    text: string
    textSecondary: string
    textMuted: string
    border: string
    borderStrong: string
    success: string
    successBg: string
    warning: string
    warningBg: string
    danger: string
    dangerBg: string
    info: string
    infoBg: string
  }
  radii: {
    sm: number
    md: number
    lg: number
    xl: number
  }
  controlHeights: {
    sm: number
    md: number
    lg: number
  }
  spacing: {
    xs: number
    sm: number
    md: number
    lg: number
    xl: number
  }
  shadows: {
    xs: string
    sm: string
    md: string
  }
}

export const SHARED_LAYOUT_TOKENS = {
  radii: {
    sm: 4,
    md: 6,
    lg: 8,
    xl: 10,
  },
  controlHeights: {
    sm: 28,
    md: 34,
    lg: 40,
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
  },
}
