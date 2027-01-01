import React, { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { brandingApi, resolveBackendUrl, type PublicBranding } from '../../services/api'

export interface BrandingContextValue {
  branding: PublicBranding
  resolvedLogoUrl: string | null
  refreshBranding: () => Promise<void>
  setBrandingLocal: (next: Partial<PublicBranding>) => void
}

const DEFAULT_BRANDING: PublicBranding = {
  companyName: 'ZANJ ERP',
  companyCode: 'ENTERPRISE SUITE',
  legalName: 'MSR Technologies',
  logoUrl: null,
}

declare global {
  interface Window {
    __ERP_BRANDING__?: {
      companyName: string
      companyCode: string
      legalName: string
      logoUrl: string | null
    }
  }
}

const BrandingContext = createContext<BrandingContextValue>({
  branding: DEFAULT_BRANDING,
  resolvedLogoUrl: null,
  refreshBranding: async () => {},
  setBrandingLocal: () => {},
})

export const BrandingProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [branding, setBranding] = useState<PublicBranding>(DEFAULT_BRANDING)

  const syncWindowBranding = useCallback((b: PublicBranding) => {
    window.__ERP_BRANDING__ = {
      companyName: b.companyName || DEFAULT_BRANDING.companyName,
      companyCode: b.companyCode || DEFAULT_BRANDING.companyCode,
      legalName: b.legalName || DEFAULT_BRANDING.legalName,
      logoUrl: resolveBackendUrl(b.logoUrl),
    }
  }, [])

  const refreshBranding = useCallback(async () => {
    try {
      const data = await brandingApi.getPublicBranding()
      if (data) {
        setBranding(data)
        syncWindowBranding(data)
      }
    } catch {
      syncWindowBranding(DEFAULT_BRANDING)
    }
  }, [syncWindowBranding])

  const setBrandingLocal = useCallback(
    (next: Partial<PublicBranding>) => {
      setBranding((prev) => {
        const merged = { ...prev, ...next }
        syncWindowBranding(merged)
        return merged
      })
    },
    [syncWindowBranding]
  )

  useEffect(() => {
    refreshBranding()
  }, [refreshBranding])

  return (
    <BrandingContext.Provider
      value={{
        branding,
        resolvedLogoUrl: resolveBackendUrl(branding.logoUrl),
        refreshBranding,
        setBrandingLocal,
      }}
    >
      {children}
    </BrandingContext.Provider>
  )
}

export function useBranding() {
  return useContext(BrandingContext)
}
