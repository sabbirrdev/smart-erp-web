export interface RgbColor {
  r: number
  g: number
  b: number
}

export function clampRgbChannel(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.max(0, Math.min(255, Math.round(value)))
}

export function rgbToHex({ r, g, b }: RgbColor): string {
  const toHex = (n: number) => clampRgbChannel(n).toString(16).padStart(2, '0').toUpperCase()
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

export function hexToRgb(hex: string): RgbColor {
  const cleaned = (hex || '').trim().replace(/^#/, '')
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    return {
      r: parseInt(cleaned[0] + cleaned[0], 16),
      g: parseInt(cleaned[1] + cleaned[1], 16),
      b: parseInt(cleaned[2] + cleaned[2], 16),
    }
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return {
      r: parseInt(cleaned.slice(0, 2), 16),
      g: parseInt(cleaned.slice(2, 4), 16),
      b: parseInt(cleaned.slice(4, 6), 16),
    }
  }
  // Fallback for rgb(...) strings
  const rgbMatch = (hex || '').match(/rgba?\((\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i)
  if (rgbMatch) {
    return {
      r: clampRgbChannel(Number(rgbMatch[1])),
      g: clampRgbChannel(Number(rgbMatch[2])),
      b: clampRgbChannel(Number(rgbMatch[3])),
    }
  }
  return { r: 23, g: 50, b: 77 }
}

export function rgbaFromHex(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

export function adjustHexBrightness(hex: string, delta: number): string {
  const { r, g, b } = hexToRgb(hex)
  return rgbToHex({
    r: clampRgbChannel(r + delta),
    g: clampRgbChannel(g + delta),
    b: clampRgbChannel(b + delta),
  })
}
