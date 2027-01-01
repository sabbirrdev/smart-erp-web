import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Select } from 'antd'
import { ChevronDown, LogOut, Menu, Moon, Palette, Search, Sun } from 'lucide-react'
import { useCurrency, useTheme } from '../../design-system'
import { useBranding } from '../branding/BrandingContext'
import type { NavGroup } from '../navigation/navConfig'
import { NotificationCenter } from './NotificationCenter'

export interface AppTopBarProps {
  currentTitle: string
  authorizedNavGroups: NavGroup[]
  displayName: string
  email?: string
  avatar?: string
  primaryRoleName: string
  onOpenMobileMenu: () => void
  onOpenThemeCustomizer: () => void
  onLogout: () => void
}

export const AppTopBar: React.FC<AppTopBarProps> = ({
  currentTitle,
  authorizedNavGroups,
  displayName,
  email,
  avatar,
  primaryRoleName,
  onOpenMobileMenu,
  onOpenThemeCustomizer,
  onLogout,
}) => {
  const [query, setQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)

  const searchRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const userMenuRef = useRef<HTMLDivElement>(null)

  const { mode, toggleTheme } = useTheme()
  const { currencies, activeCurrency, setDisplayCurrency } = useCurrency()
  const { branding } = useBranding()
  const navigate = useNavigate()

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen(true)
        searchInputRef.current?.focus()
      } else if (e.key === 'Escape') {
        setSearchOpen(false)
        setUserMenuOpen(false)
      }
    }
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node
      if (searchRef.current && !searchRef.current.contains(target)) setSearchOpen(false)
      if (userMenuRef.current && !userMenuRef.current.contains(target)) setUserMenuOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    document.addEventListener('mousedown', onMouseDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('mousedown', onMouseDown)
    }
  }, [])

  const searchMatches = useMemo(() => {
    const q = query.trim().toLowerCase()
    const allItems = authorizedNavGroups.flatMap((g) =>
      g.items.map((item) => ({ ...item, group: g.title }))
    )
    if (!q) return allItems.slice(0, 8)
    return allItems
      .filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          item.group.toLowerCase().includes(q) ||
          item.to.toLowerCase().includes(q)
      )
      .slice(0, 10)
  }, [authorizedNavGroups, query])

  return (
    <header className="erp-topbar">
      <div className="top-left">
        <button className="icon-btn mobile-menu" onClick={onOpenMobileMenu}>
          <Menu size={20} />
        </button>
        <div className="crumb">
          <span>{branding.companyName || 'ZANJ ERP'}</span>
          <span className="crumb-sep">/</span>
          <strong>{currentTitle}</strong>
        </div>
      </div>

      <div className="top-actions">
        <div ref={searchRef} className={`global-search ${searchOpen ? 'open' : ''}`} style={{ position: 'relative' }}>
          <Search size={15} />
          <input
            ref={searchInputRef}
            value={query}
            onFocus={() => setSearchOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value)
              setSearchOpen(true)
            }}
            placeholder="Jump to module or search..."
          />
          <kbd>Ctrl K</kbd>
          {searchOpen && (
            <div className="erp-topbar-popover" style={{ left: 0, right: 'auto', width: '360px' }}>
              <div className="erp-popover-head">
                <span>Quick Navigation</span>
                <button
                  type="button"
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-secondary)',
                    cursor: 'pointer',
                    fontSize: '12px',
                  }}
                  onClick={() => {
                    setQuery('')
                    setSearchOpen(false)
                  }}
                >
                  Esc
                </button>
              </div>
              <div className="erp-popover-list">
                {searchMatches.length === 0 ? (
                  <div style={{ padding: '14px', fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                    No authorized modules match &ldquo;{query}&rdquo;.
                  </div>
                ) : (
                  searchMatches.map((item) => (
                    <button
                      key={item.to}
                      type="button"
                      className="erp-popover-item"
                      onClick={() => {
                        navigate(item.to)
                        setQuery('')
                        setSearchOpen(false)
                      }}
                    >
                      <item.icon size={15} style={{ color: 'var(--primary)', marginTop: '2px', flexShrink: 0 }} />
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)' }}>
                          {item.label}
                        </div>
                        <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>{item.group}</div>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <Select
          size="small"
          value={activeCurrency.code}
          onChange={setDisplayCurrency}
          style={{ width: 108 }}
          options={currencies.map((c) => ({
            value: c.code,
            label: `${c.symbol} ${c.code}`,
          }))}
          aria-label="Select display currency"
        />

        <button
          type="button"
          className="icon-btn"
          title="Customize RGB Theme Colors"
          onClick={onOpenThemeCustomizer}
        >
          <Palette size={17} />
        </button>

        <button
          type="button"
          className="icon-btn"
          title={mode === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
          onClick={toggleTheme}
        >
          {mode === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
        </button>

        <NotificationCenter />

        <div className="top-divider" />

        <div ref={userMenuRef} className="user-profile-relative">
          <button type="button" className="profile-chip" onClick={() => setUserMenuOpen(!userMenuOpen)}>
            <div className="profile-avatar">{avatar || 'U'}</div>
            <div>
              <span className="profile-name">{displayName}</span>
              <span className="profile-role">{primaryRoleName}</span>
            </div>
            <ChevronDown size={14} />
          </button>

          {userMenuOpen && (
            <div className="user-dropdown-panel">
              <div className="dropdown-head">
                <b>{displayName}</b>
                <small>{email}</small>
                <span className="user-tag-badge">{primaryRoleName}</span>
              </div>
              <div className="dropdown-divider" />
              <button
                type="button"
                className="dropdown-logout-btn"
                onClick={() => {
                  setUserMenuOpen(false)
                  onLogout()
                }}
              >
                <LogOut size={15} />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
