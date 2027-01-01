import { Suspense, useMemo, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import pkg from '../../../package.json'
import { useAuth } from '../../platform/useAuth'
import { AppSkeleton, ThemeCustomizerDrawer } from '../../design-system'
import { navGroups, pageTitles } from '../navigation/navConfig'
import { useBranding } from '../branding/BrandingContext'
import { AppSidebar } from './AppSidebar'
import { AppTopBar } from './AppTopBar'

export function EnterpriseShell({ children }: { children: ReactNode }) {
  const [mobile, setMobile] = useState(false)
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('sidebar-collapsed') === 'true')
  const [themeDrawerOpen, setThemeDrawerOpen] = useState(false)

  const { currentUser, assignedRoles, can, logout, session } = useAuth()
  const { branding } = useBranding()
  const loc = useLocation()

  const currentTitle = pageTitles[loc.pathname] || 'Enterprise Resource Planning'
  const primaryRoleName =
    assignedRoles.map((r) => r.userRoleMaster.name).join(', ') || currentUser?.userTypeName || 'User'
  const displayName = currentUser?.displayName || session?.displayName || 'User'
  const email = currentUser?.email || `${session?.username}@msrtechnologiesbd.com`

  const toggleSidebar = () => {
    setCollapsed((prev) => {
      const next = !prev
      localStorage.setItem('sidebar-collapsed', String(next))
      return next
    })
  }

  const authorizedNavGroups = useMemo(() => {
    return navGroups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => {
          if (!item.requiredPerm) return true
          return can.view(item.requiredPerm)
        }),
      }))
      .filter((group) => group.items.length > 0)
  }, [can])

  return (
    <div className="erp-shell">
      {mobile && <div className="mobile-scrim" onClick={() => setMobile(false)} />}

      <AppSidebar
        mobile={mobile}
        setMobile={setMobile}
        collapsed={collapsed}
        toggleSidebar={toggleSidebar}
        authorizedNavGroups={authorizedNavGroups}
        displayName={displayName}
        avatar={currentUser?.avatar}
        primaryRoleName={primaryRoleName}
        onLogout={logout}
      />

      <main className={`erp-main ${collapsed ? 'sidebar-collapsed' : ''}`}>
        <AppTopBar
          currentTitle={currentTitle}
          authorizedNavGroups={authorizedNavGroups}
          displayName={displayName}
          email={email}
          avatar={currentUser?.avatar}
          primaryRoleName={primaryRoleName}
          onOpenMobileMenu={() => setMobile(true)}
          onOpenThemeCustomizer={() => setThemeDrawerOpen(true)}
          onLogout={logout}
        />

        <motion.div
          key={loc.pathname}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.14 }}
          className="erp-page"
          style={{ flex: 1 }}
        >
          <Suspense fallback={<AppSkeleton rows={6} />}>{children}</Suspense>
        </motion.div>

        <footer className="erp-footer">
          <span>
            Developed by <strong>{branding.legalName || 'MSR Technologies'}</strong>
          </span>
          <span>
            {branding.companyName || 'ZANJ ERP'} v{pkg.version} · © {new Date().getFullYear()}
          </span>
        </footer>
      </main>

      <ThemeCustomizerDrawer open={themeDrawerOpen} onClose={() => setThemeDrawerOpen(false)} />
    </div>
  )
}
