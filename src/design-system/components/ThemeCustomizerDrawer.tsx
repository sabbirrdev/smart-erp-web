import React from 'react'
import { Button, Drawer, Input, Segmented, Slider, Space, Typography } from 'antd'
import { Moon, Palette, RotateCcw, Sun } from 'lucide-react'
import { useTheme } from '../hooks/useTheme'
import type { CustomThemeColorKey, CustomThemeSettings } from '../theme/ThemeContext'
import { hexToRgb, rgbToHex } from '../theme/colorUtils'

const { Text } = Typography

interface ColorTokenControl {
  key: CustomThemeColorKey
  label: string
  swatches: string[]
  getDefault: (colors: ReturnType<typeof useTheme>['tokens']['colors']) => string
}

const COLOR_CONTROLS: ColorTokenControl[] = [
  {
    key: 'navbarBg',
    label: 'Navbar Background',
    swatches: ['#FFFFFF', '#0F172A', '#17324D', '#1E1B4B', '#064E3B', '#18181B'],
    getDefault: (c) => c.sidebarBg,
  },
  {
    key: 'primary',
    label: 'Button & Primary Color',
    swatches: ['#1677FF', '#17324D', '#4F46E5', '#0D9488', '#059669', '#BE123C'],
    getDefault: (c) => c.primaryNavy,
  },
  {
    key: 'text',
    label: 'Text Color',
    swatches: ['#253449', '#0F172A', '#1E293B', '#334155', '#E6EDF5', '#F8FAFC'],
    getDefault: (c) => c.text,
  },
]

const PRESETS: { name: string; swatch: string; preset: CustomThemeSettings }[] = [
  { name: 'Classic Light', swatch: '#17324D', preset: { navbarBg: '#FFFFFF', primary: '#17324D', text: '#253449' } },
  { name: 'Midnight Navy', swatch: '#0F172A', preset: { navbarBg: '#0F172A', primary: '#1677FF', text: '#1E293B' } },
  { name: 'Indigo Pro', swatch: '#1E1B4B', preset: { navbarBg: '#1E1B4B', primary: '#4F46E5', text: '#1E293B' } },
  { name: 'Emerald Dark', swatch: '#064E3B', preset: { navbarBg: '#064E3B', primary: '#059669', text: '#1F2937' } },
]

export interface ThemeCustomizerDrawerProps {
  open: boolean
  onClose: () => void
}

export const ThemeCustomizerDrawer: React.FC<ThemeCustomizerDrawerProps> = ({ open, onClose }) => {
  const {
    mode,
    setMode,
    tokens,
    customSettings,
    updateCustomColor,
    applyCustomPreset,
    resetCustomSettings,
  } = useTheme()

  return (
    <Drawer
      title={
        <Space>
          <Palette size={17} style={{ color: tokens.colors.primaryNavy }} />
          <span>Theme Settings</span>
        </Space>
      }
      placement="right"
      width={360}
      open={open}
      onClose={onClose}
      extra={
        <Button size="small" icon={<RotateCcw size={13} />} onClick={resetCustomSettings}>
          Reset
        </Button>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <Segmented
          block
          value={mode}
          onChange={(val) => setMode(val as 'light' | 'dark')}
          options={[
            { label: <Space size={6}><Sun size={14} /> Light</Space>, value: 'light' },
            { label: <Space size={6}><Moon size={14} /> Dark</Space>, value: 'dark' },
          ]}
        />

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          {PRESETS.map((item) => (
            <button
              key={item.name}
              type="button"
              onClick={() => applyCustomPreset(item.preset)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 10px',
                borderRadius: tokens.radii.md,
                border: `1px solid ${tokens.colors.border}`,
                background: tokens.colors.surfaceSecondary,
                color: tokens.colors.text,
                cursor: 'pointer',
                fontSize: 12.5,
                fontWeight: 500,
              }}
            >
              <span
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: '50%',
                  background: item.swatch,
                  flexShrink: 0,
                }}
              />
              <span>{item.name}</span>
            </button>
          ))}
        </div>

        {COLOR_CONTROLS.map((ctrl) => {
          const currentHex = customSettings[ctrl.key] || ctrl.getDefault(tokens.colors)
          const rgb = hexToRgb(currentHex)

          const updateChannel = (channel: 'r' | 'g' | 'b', val: number) => {
            updateCustomColor(ctrl.key, rgbToHex({ ...rgb, [channel]: val }))
          }

          return (
            <div
              key={ctrl.key}
              style={{
                padding: 12,
                borderRadius: tokens.radii.md,
                border: `1px solid ${tokens.colors.border}`,
                background: tokens.colors.surfaceSecondary,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <Text strong style={{ fontSize: 13, color: tokens.colors.text }}>{ctrl.label}</Text>
                <input
                  type="color"
                  aria-label={ctrl.label}
                  value={rgbToHex(rgb)}
                  onChange={(e) => updateCustomColor(ctrl.key, e.target.value.toUpperCase())}
                  style={{
                    width: 28,
                    height: 28,
                    padding: 0,
                    border: `1px solid ${tokens.colors.border}`,
                    borderRadius: 6,
                    cursor: 'pointer',
                    background: 'transparent',
                  }}
                />
              </div>

              <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
                {ctrl.swatches.map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    title={swatch}
                    onClick={() => updateCustomColor(ctrl.key, swatch)}
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: 4,
                      background: swatch,
                      border:
                        rgbToHex(rgb) === swatch.toUpperCase()
                          ? `2px solid ${tokens.colors.primaryNavy}`
                          : '1px solid rgba(0,0,0,0.2)',
                      cursor: 'pointer',
                      padding: 0,
                    }}
                  />
                ))}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '16px 1fr 32px', gap: 6, alignItems: 'center' }}>
                <Text style={{ fontSize: 11, fontWeight: 700, color: '#DC2626' }}>R</Text>
                <Slider
                  min={0}
                  max={255}
                  value={rgb.r}
                  onChange={(v) => updateChannel('r', v)}
                  styles={{ track: { background: '#DC2626' } }}
                  style={{ margin: '2px 0' }}
                />
                <Text style={{ fontSize: 11, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{rgb.r}</Text>

                <Text style={{ fontSize: 11, fontWeight: 700, color: '#16A34A' }}>G</Text>
                <Slider
                  min={0}
                  max={255}
                  value={rgb.g}
                  onChange={(v) => updateChannel('g', v)}
                  styles={{ track: { background: '#16A34A' } }}
                  style={{ margin: '2px 0' }}
                />
                <Text style={{ fontSize: 11, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{rgb.g}</Text>

                <Text style={{ fontSize: 11, fontWeight: 700, color: '#2563EB' }}>B</Text>
                <Slider
                  min={0}
                  max={255}
                  value={rgb.b}
                  onChange={(v) => updateChannel('b', v)}
                  styles={{ track: { background: '#2563EB' } }}
                  style={{ margin: '2px 0' }}
                />
                <Text style={{ fontSize: 11, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{rgb.b}</Text>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
                <Text type="secondary" style={{ fontSize: 11 }}>
                  rgb({rgb.r}, {rgb.g}, {rgb.b})
                </Text>
                <Input
                  size="small"
                  value={rgbToHex(rgb)}
                  onChange={(e) => {
                    const val = e.target.value
                    if (/^#[0-9a-fA-F]{6}$/.test(val)) {
                      updateCustomColor(ctrl.key, val.toUpperCase())
                    }
                  }}
                  style={{ width: 88, fontFamily: 'monospace', fontSize: 11.5 }}
                />
              </div>
            </div>
          )
        })}
      </div>
    </Drawer>
  )
}
