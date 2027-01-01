import React, { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell } from 'lucide-react'
import { BackendNotification, notificationApi } from '../../services/api'

export const NotificationCenter: React.FC = () => {
  const [open, setOpen] = useState(false)
  const [notifications, setNotifications] = useState<BackendNotification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const notifRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()

  const fetchNotifications = () => {
    notificationApi
      .getMyNotifications()
      .then((res) => {
        setNotifications(res?.items || [])
        setUnreadCount(Number(res?.unreadCount || 0))
      })
      .catch(() => {})
  }

  useEffect(() => {
    fetchNotifications()
    const timer = window.setInterval(fetchNotifications, 30000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    const onMouseDown = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    document.addEventListener('mousedown', onMouseDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('mousedown', onMouseDown)
    }
  }, [])

  return (
    <div ref={notifRef} style={{ position: 'relative' }}>
      <button
        type="button"
        className="icon-btn top-notify"
        title="Notifications & Pending Approvals"
        onClick={() => {
          const next = !open
          setOpen(next)
          if (next) fetchNotifications()
        }}
      >
        <Bell size={17} />
        {unreadCount > 0 && (
          <span
            style={{
              position: 'absolute',
              top: -2,
              right: -2,
              minWidth: 16,
              height: 16,
              borderRadius: 999,
              background: 'var(--danger, #C34F52)',
              color: '#fff',
              fontSize: 10,
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0 4px',
            }}
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="erp-topbar-popover" style={{ width: 350, maxHeight: 420, overflowY: 'auto' }}>
          <div className="erp-popover-head">
            <span>Notifications ({unreadCount} unread)</span>
            <div style={{ display: 'flex', gap: 10 }}>
              {unreadCount > 0 && (
                <button
                  type="button"
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--primary)',
                    cursor: 'pointer',
                    fontSize: '12px',
                    fontWeight: 500,
                  }}
                  onClick={() => {
                    notificationApi
                      .markAllAsRead()
                      .then(() => fetchNotifications())
                      .catch(() => {})
                  }}
                >
                  Mark all read
                </button>
              )}
              <button
                type="button"
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--primary)',
                  cursor: 'pointer',
                  fontSize: '12px',
                  fontWeight: 500,
                }}
                onClick={() => {
                  setOpen(false)
                  navigate('/workflow')
                }}
              >
                Approval Inbox
              </button>
            </div>
          </div>

          <div className="erp-popover-list">
            {notifications.length === 0 ? (
              <div style={{ padding: '18px 14px', textAlign: 'center', fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                You are all caught up. Production order, task assignment, and workflow notifications will appear here.
              </div>
            ) : (
              notifications.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    if (!n.isRead) {
                      notificationApi
                        .markAsRead(n.id)
                        .then(() => fetchNotifications())
                        .catch(() => {})
                    }
                    setOpen(false)
                    navigate(n.targetRoute || (n.category === 'TASK' ? '/tasks' : '/production'))
                  }}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '10px 12px',
                    border: 'none',
                    borderBottom: '1px solid var(--border)',
                    background: n.isRead ? 'transparent' : 'var(--accent-light, rgba(22, 140, 131, 0.08))',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 3,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <strong style={{ fontSize: 12.5, color: 'var(--text-primary)' }}>{n.title}</strong>
                    {!n.isRead && (
                      <span style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--accent, #168C83)', flexShrink: 0 }} />
                    )}
                  </div>
                  <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{n.message}</span>
                  <span style={{ fontSize: 11, color: 'var(--text-secondary)', opacity: 0.8 }}>
                    {n.category}
                    {n.createdByName ? ` · by ${n.createdByName}` : ''}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
