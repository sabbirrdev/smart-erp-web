import React, { useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { Tooltip } from 'antd'
import { ChevronDown, ChevronLeft, ChevronRight, Power, X } from 'lucide-react'
import type { NavGroup } from '../navigation/navConfig'
import { useBranding } from '../branding/BrandingContext'
import { BrandLogo } from './BrandLogo'

export interface AppSidebarProps {
  mobile: boolean
  setMobile: (open: boolean) => void
  collapsed: boolean
  toggleSidebar: () => void
  authorizedNavGroups: NavGroup[]
  displayName: string
  avatar?: string
  primaryRoleName: string
  onLogout: () => void
}

export const AppSidebar: React.FC<AppSidebarProps> = ({
  mobile,
  setMobile,
  collapsed,
  toggleSidebar,
  authorizedNavGroups,
  displayName,
  avatar,
  primaryRoleName,
  onLogout,
}) => {
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({})
  const { branding } = useBranding()
  const loc = useLocation()

  const toggleGroup = (title: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [title]: !prev[title] }))
  }

  return (
    <aside className={`erp-sidebar ${mobile ? 'mobile-visible' : ''} ${collapsed ? 'collapsed' : ''}`}>
      <div className="erp-brand">
        <BrandLogo size={34} className="brand-logo" />
        <div className="brand-text-wrap">
          <span className="brand-name">{branding.companyName || 'ZANJ ERP'}</span>
          <span className="brand-sub">{branding.companyCode || 'ENTERPRISE SUITE'}</span>
        </div>
        <button
          className="sidebar-collapse-btn"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          onClick={toggleSidebar}
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
        <button className="icon-btn mobile-x" onClick={() => setMobile(false)}>
          <X size={18} />
        </button>
      </div>

      <nav className="erp-nav">
        {authorizedNavGroups.map((group) => {
          const hasActiveItem = group.items.some(
            (item) => loc.pathname === item.to || loc.pathname.startsWith(item.to + '/')
          )
          const isGroupCollapsed = !collapsed && collapsedGroups[group.title] && !hasActiveItem
          const GroupIcon = group.icon
          return (
            <section key={group.title} className="nav-module-group">
              {!collapsed && (
                <button
                  type="button"
                  className={`nav-group-header ${hasActiveItem ? 'has-active' : ''}`}
                  onClick={() => toggleGroup(group.title)}
                >
                  <span className="nav-group-title">
                    <GroupIcon size={15} className="nav-group-icon" />
                    <span>{group.title}</span>
                  </span>
                  <ChevronDown
                    size={14}
                    className={`nav-group-chevron ${isGroupCollapsed ? 'rotated' : ''}`}
                  />
                </button>
              )}
              {(!isGroupCollapsed || collapsed) && (
                <div className="nav-group-items">
                  {group.items.map((item) => {
                    const linkNode = (
                      <NavLink
                        to={item.to}
                        onClick={() => setMobile(false)}
                        className={({ isActive }) => `erp-nav-link ${isActive ? 'selected' : ''}`}
                      >
                        <item.icon size={16} className="nav-link-icon" />
                        <span className="nav-link-label">{item.label}</span>
                      </NavLink>
                    )
                    return collapsed ? (
                      <Tooltip
                        key={item.to}
                        title={item.label}
                        placement="right"
                        mouseEnterDelay={0.05}
                      >
                        <div style={{ width: '100%', display: 'flex', justifyContent: 'center' }}>
                          {linkNode}
                        </div>
                      </Tooltip>
                    ) : (
                      <div key={item.to}>{linkNode}</div>
                    )
                  })}
                </div>
              )}
            </section>
          )
        })}
      </nav>

      <div className="sidebar-foot">
        <div className="user-mini">
          <div className="user-mini-avatar">
            {avatar || displayName?.slice(0, 2).toUpperCase() || 'U'}
          </div>
          <div className="user-mini-info">
            <b>{displayName}</b>
            <small>{primaryRoleName}</small>
          </div>
          <button className="sidebar-logout-btn" title="Sign Out" onClick={onLogout}>
            <Power size={15} />
          </button>
        </div>
      </div>
    </aside>
  )
}
