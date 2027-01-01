import React from 'react'
import { Command } from 'lucide-react'
import { useBranding } from '../branding/BrandingContext'

export interface BrandLogoProps {
  size?: number
  className?: string
  style?: React.CSSProperties
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 34, className, style }) => {
  const { branding, resolvedLogoUrl } = useBranding()

  if (resolvedLogoUrl) {
    return (
      <img
        src={resolvedLogoUrl}
        alt={branding.companyName || 'Company Logo'}
        className={className}
        style={{
          width: size,
          height: size,
          objectFit: 'contain',
          borderRadius: 8,
          background: '#FFFFFF',
          padding: 2,
          flexShrink: 0,
          ...style,
        }}
      />
    )
  }

  return (
    <div
      className={className}
      style={{
        width: size,
        height: size,
        borderRadius: 8,
        background: 'var(--primary)',
        color: '#FFFFFF',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        ...style,
      }}
    >
      <Command size={Math.max(14, Math.round(size * 0.52))} />
    </div>
  )
}
