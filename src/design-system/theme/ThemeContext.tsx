import React, { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { App as AntdApp, ConfigProvider } from 'antd'
import { MotionConfig } from 'framer-motion'
import { lightTheme } from './lightTheme'
import { darkTheme } from './darkTheme'
import { createAntdTheme } from './antdTheme'
import { createChartTheme } from './chartTheme'
import type { ErpThemeTokens } from './tokens'
import { adjustHexBrightness, hexToRgb, rgbaFromHex } from './colorUtils'
import { CurrencyProvider } from '../currency/CurrencyContext'
import { registerAntdFeedback } from '../utils/uiFeedback'
import { BrandingProvider } from '../../core/branding/BrandingContext'

const FeedbackRegistrar: React.FC = () => {
  const { message, modal } = AntdApp.useApp()
  useEffect(() => {
    registerAntdFeedback(message, modal)
  }, [message, modal])
  return null
}

export type CustomThemeColorKey = 'navbarBg' | 'primary' | 'text'

export interface CustomThemeSettings {
  navbarBg?: string
  primary?: string
  text?: string
}

export interface ThemeContextValue {
  mode: 'light' | 'dark'
  tokens: ErpThemeTokens
  customSettings: CustomThemeSettings
  chartTheme: ReturnType<typeof createChartTheme>
  toggleTheme: () => void
  setMode: (mode: 'light' | 'dark') => void
  updateCustomColor: (key: CustomThemeColorKey, hexColor: string) => void
  applyCustomPreset: (preset: CustomThemeSettings) => void
  resetCustomSettings: () => void
}

export const ThemeContext = createContext<ThemeContextValue | null>(null)

const THEME_STORAGE_KEY = 'smart_erp_theme_mode'
const CUSTOM_SETTINGS_STORAGE_KEY = 'smart_erp_theme_custom_settings'

function isDarkHex(hex: string): boolean {
  const { r, g, b } = hexToRgb(hex)
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  return luminance < 0.55
}

function loadStoredCustomSettings(): CustomThemeSettings {
  try {
    const raw = localStorage.getItem(CUSTOM_SETTINGS_STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return {}
    const clean: CustomThemeSettings = {}
    if (typeof parsed.navbarBg === 'string') clean.navbarBg = parsed.navbarBg
    if (typeof parsed.primary === 'string') clean.primary = parsed.primary
    if (typeof parsed.text === 'string') clean.text = parsed.text
    return clean
  } catch {
    return {}
  }
}

function mergeCustomTokens(base: ErpThemeTokens, custom: CustomThemeSettings): ErpThemeTokens {
  const isDark = base.mode === 'dark'
  const c = { ...base.colors }

  if (custom.navbarBg) {
    const navDark = isDarkHex(custom.navbarBg)
    c.sidebarBg = custom.navbarBg
    c.sidebarSecondary = adjustHexBrightness(custom.navbarBg, navDark ? 10 : -8)
    c.sidebarActive = navDark ? 'rgba(255, 255, 255, 0.14)' : rgbaFromHex(custom.primary || c.primaryNavy, 0.1)
    c.sidebarText = navDark ? '#CBD5E1' : '#475569'
    c.sidebarTextActive = navDark ? '#FFFFFF' : (custom.primary || c.primaryNavy)
  }

  if (custom.primary) {
    c.primaryNavy = custom.primary
    c.primaryBlue = adjustHexBrightness(custom.primary, isDark ? 20 : 18)
    c.primaryHover = adjustHexBrightness(custom.primary, isDark ? 14 : -16)
    c.primaryLight = rgbaFromHex(custom.primary, isDark ? 0.18 : 0.1)
    if (!custom.navbarBg) {
      c.sidebarActive = rgbaFromHex(custom.primary, isDark ? 0.22 : 0.1)
      c.sidebarTextActive = isDark ? '#F1F5F9' : custom.primary
    }
  }

  if (custom.text) {
    c.text = custom.text
  }

  return { ...base, colors: c }
}

export const ErpThemeProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [mode, setModeState] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY)
    return saved === 'dark' ? 'dark' : 'light'
  })
  const [customSettings, setCustomSettings] = useState<CustomThemeSettings>(loadStoredCustomSettings)

  const setMode = useCallback((next: 'light' | 'dark') => {
    setModeState(next)
    localStorage.setItem(THEME_STORAGE_KEY, next)
  }, [])

  const toggleTheme = useCallback(() => {
    setMode(mode === 'light' ? 'dark' : 'light')
  }, [mode, setMode])

  const updateCustomColor = useCallback((key: CustomThemeColorKey, hexColor: string) => {
    setCustomSettings((prev) => {
      const next = { ...prev, [key]: hexColor }
      localStorage.setItem(CUSTOM_SETTINGS_STORAGE_KEY, JSON.stringify(next))
      return next
    })
  }, [])

  const applyCustomPreset = useCallback((preset: CustomThemeSettings) => {
    setCustomSettings(preset)
    localStorage.setItem(CUSTOM_SETTINGS_STORAGE_KEY, JSON.stringify(preset))
  }, [])

  const resetCustomSettings = useCallback(() => {
    setCustomSettings({})
    localStorage.removeItem(CUSTOM_SETTINGS_STORAGE_KEY)
  }, [])

  const baseTokens = mode === 'dark' ? darkTheme : lightTheme
  const tokens = useMemo(() => mergeCustomTokens(baseTokens, customSettings), [baseTokens, customSettings])
  const antdTheme = useMemo(() => createAntdTheme(tokens), [tokens])
  const chartTheme = useMemo(() => createChartTheme(tokens), [tokens])

  useEffect(() => {
    const root = document.documentElement
    root.setAttribute('data-theme', mode)
    root.style.setProperty('--primary', tokens.colors.primaryNavy)
    root.style.setProperty('--primary-hover', tokens.colors.primaryHover)
    root.style.setProperty('--primary-light', tokens.colors.primaryLight)
    root.style.setProperty('--secondary', tokens.colors.primaryBlue)
    root.style.setProperty('--accent', tokens.colors.accentTeal)
    root.style.setProperty('--accent-light', tokens.colors.accentLight)
    root.style.setProperty('--bg-main', tokens.colors.background)
    root.style.setProperty('--bg-card', tokens.colors.surface)
    root.style.setProperty('--bg-secondary', tokens.colors.surfaceSecondary)
    root.style.setProperty('--bg-hover', tokens.colors.surfaceHover)
    root.style.setProperty('--sidebar-bg', tokens.colors.sidebarBg)
    root.style.setProperty('--sidebar-secondary', tokens.colors.sidebarSecondary)
    root.style.setProperty('--sidebar-active', tokens.colors.sidebarActive)
    root.style.setProperty('--sidebar-hover', isDarkHex(tokens.colors.sidebarBg) ? 'rgba(255, 255, 255, 0.12)' : 'rgba(15, 23, 42, 0.06)')
    root.style.setProperty('--sidebar-text', tokens.colors.sidebarText)
    root.style.setProperty('--sidebar-text-active', tokens.colors.sidebarTextActive)
    root.style.setProperty('--text-primary', tokens.colors.text)
    root.style.setProperty('--text-secondary', tokens.colors.textSecondary)
    root.style.setProperty('--text-muted', tokens.colors.textMuted)
    root.style.setProperty('--border', tokens.colors.border)
    root.style.setProperty('--success', tokens.colors.success)
    root.style.setProperty('--success-bg', tokens.colors.successBg)
    root.style.setProperty('--warning', tokens.colors.warning)
    root.style.setProperty('--warning-bg', tokens.colors.warningBg)
    root.style.setProperty('--danger', tokens.colors.danger)
    root.style.setProperty('--danger-bg', tokens.colors.dangerBg)
    root.style.setProperty('--info', tokens.colors.info)
    root.style.setProperty('--info-bg', tokens.colors.infoBg)
  }, [mode, tokens])

  const value = useMemo(
    () => ({
      mode,
      tokens,
      customSettings,
      chartTheme,
      toggleTheme,
      setMode,
      updateCustomColor,
      applyCustomPreset,
      resetCustomSettings,
    }),
    [mode, tokens, customSettings, chartTheme, toggleTheme, setMode, updateCustomColor, applyCustomPreset, resetCustomSettings]
  )

  return (
    <ThemeContext.Provider value={value}>
      <ConfigProvider theme={antdTheme}>
        <AntdApp>
          <FeedbackRegistrar />
          <CurrencyProvider>
            <BrandingProvider>
              <MotionConfig reducedMotion="user">{children}</MotionConfig>
            </BrandingProvider>
          </CurrencyProvider>
        </AntdApp>
      </ConfigProvider>
    </ThemeContext.Provider>
  )
}
