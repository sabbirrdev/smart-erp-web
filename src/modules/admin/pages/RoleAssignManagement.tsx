import { useState, useMemo, useEffect, Fragment } from 'react'
import { Search, ShieldCheck, Check, UserCheck, Users, X, ChevronRight } from 'lucide-react'
import { useAuth } from '../../../platform/useAuth'
import { notifyError } from '../../../design-system'
import { AppUserDto, UserRoleAssignModel } from '../../../types/auth'

export default function RoleAssignManagement() {
  const { users, roleMasters, roleAssignments, systemMenuItems, can, saveRoleAssign, syncFromBackend } = useAuth()
  const [search, setSearch] = useState('')
  const [selectedUserId, setSelectedUserId] = useState<number>(users[0]?.id || 1)
  const [assignModalOpen, setAssignModalOpen] = useState(false)
  const [editingAssign, setEditingAssign] = useState<UserRoleAssignModel | null>(null)
  const [selectedRoleIds, setSelectedRoleIds] = useState<number[]>([])
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)

  useEffect(() => {
    syncFromBackend()
  }, [syncFromBackend])

  const showToast = (msg: string) => {
    setFeedback(msg)
    setTimeout(() => setFeedback(null), 3000)
  }

  const selectedUser = useMemo(() => {
    return users.find(u => u.id === selectedUserId) || users[0]
  }, [users, selectedUserId])

  const currentAssignment = useMemo(() => {
    if (!selectedUser) return undefined
    return roleAssignments.find(a => a.master.appUserId === selectedUser.id)
  }, [roleAssignments, selectedUser])

  const filteredUsers = useMemo(() => {
    const q = search.toLowerCase()
    return users.filter(u =>
      u.displayName.toLowerCase().includes(q) ||
      u.username.toLowerCase().includes(q) ||
      (u.departmentName && u.departmentName.toLowerCase().includes(q))
    )
  }, [users, search])

  const groupedMenus = useMemo(() => {
    const groups = new Map<string, typeof systemMenuItems>()
    systemMenuItems.forEach(menu => {
      const groupName = menu.menuTypeName || 'General'
      if (!groups.has(groupName)) groups.set(groupName, [])
      groups.get(groupName)!.push(menu)
    })
    return Array.from(groups.entries())
  }, [systemMenuItems])

  const openAssignModal = (user: AppUserDto) => {
    setSelectedUserId(user.id)
    const existing = roleAssignments.find(a => a.master.appUserId === user.id)
    if (existing) {
      setEditingAssign(existing)
      setSelectedRoleIds(existing.detailsList.filter(d => d.active !== false).map(d => d.userRoleId))
    } else {
      setEditingAssign({
        master: { id: 0, appUserId: user.id, appUserName: user.displayName, active: true },
        detailsList: []
      })
      setSelectedRoleIds([])
    }
    setAssignModalOpen(true)
  }

  const toggleRoleSelection = (roleId: number) => {
    setSelectedRoleIds(prev =>
      prev.includes(roleId) ? prev.filter(id => id !== roleId) : [...prev, roleId]
    )
  }

  const handleSaveAssignment = async () => {
    const user = selectedUser
    if (!user) return

    const detailsList = selectedRoleIds.map((rid, idx) => {
      const role = roleMasters.find(r => r.userRoleMaster.id === rid)
      return {
        id: idx + 1,
        masterId: editingAssign?.master.id || 0,
        userRoleId: rid,
        userRoleName: role?.userRoleMaster.name || 'Role',
        active: true
      }
    })

    const model: UserRoleAssignModel = {
      master: {
        id: editingAssign?.master.id || 0,
        appUserId: user.id,
        appUserName: user.displayName,
        active: true
      },
      detailsList
    }

    setSaving(true)
    try {
      await saveRoleAssign(model)
      showToast(`Roles updated for ${user.displayName}`)
      setAssignModalOpen(false)
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Failed to save role assignment')
    } finally {
      setSaving(false)
    }
  }

  const effectivePermissionsMap = useMemo(() => {
    const map = new Map<string, { view: boolean; insert: boolean; edit: boolean; delete: boolean; approve: boolean }>()
    if (!currentAssignment || !currentAssignment.detailsList.length) {
      return map
    }
    const roleIds = currentAssignment.detailsList.filter(d => d.active !== false).map(d => d.userRoleId)
    const activeRoles = roleMasters.filter(r => roleIds.includes(r.userRoleMaster.id))

    systemMenuItems.forEach(menu => {
      let view = false
      let insert = false
      let edit = false
      let del = false
      let approve = false

      activeRoles.forEach(r => {
        const detail = r.userRoleDetailsList.find(d =>
          d.menuItemUrl ? d.menuItemUrl === menu.menuUrl : d.menuItemId === menu.id
        )
        if (detail) {
          if (detail.view) view = true
          if (detail.insert) insert = true
          if (detail.edit) edit = true
          if (detail.delete) del = true
          if (detail.approve) approve = true
        }
      })

      map.set(menu.menuUrl, { view, insert, edit, delete: del, approve })
    })
    return map
  }, [currentAssignment, roleMasters])

  return (
    <div className="page-stack">
      {feedback && (
        <div className="erp-toast">
          <Check size={16} />
          <span>{feedback}</span>
        </div>
      )}

      <div className="module-heading">
        <div>
          <div className="eyebrow">
            <UserCheck size={14} /> System Administration · Access Control
          </div>
          <h1>User Role Assignment</h1>
        </div>
      </div>

      <div className="access-layout">
        {/* Left Sidebar: User Directory */}
        <aside className="role-list-panel">
          <div className="role-list-header">
            <h3>
              Users <span className="count-pill">{users.length}</span>
            </h3>
            <Users size={17} className="role-head-icon" />
          </div>

          <div className="search-wrap-mini">
            <Search size={14} style={{ color: 'var(--text-muted)' }} />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search user..."
            />
          </div>

          <div className="role-nav-list">
            {filteredUsers.map(u => {
              const assign = roleAssignments.find(a => a.master.appUserId === u.id)
              const count = assign?.detailsList.length || 0
              const isSelected = u.id === selectedUser?.id

              return (
                <button
                  key={u.id}
                  type="button"
                  className={`user-select-card ${isSelected ? 'active' : ''}`}
                  onClick={() => setSelectedUserId(u.id)}
                >
                  <div className="user-avatar-badge">{u.avatar || u.displayName.slice(0, 2).toUpperCase()}</div>
                  <div className="user-select-info">
                    <b>{u.displayName}</b>
                    <small>@{u.username}{u.departmentName ? ` · ${u.departmentName}` : ''}</small>
                    <span className="user-assigned-roles-pill">
                      {count === 0 ? 'Unassigned' : `${count} role${count > 1 ? 's' : ''}`}
                    </span>
                  </div>
                  <ChevronRight size={14} className="user-chevron" />
                </button>
              )
            })}
          </div>
        </aside>

        {/* Right Panel: Selected User Roles & Effective Matrix */}
        <section className="permission-panel">
          {!selectedUser ? (
            <div className="empty-state" style={{ padding: '3rem 1rem', textAlign: 'center' }}>
              <Users size={28} />
              <b>No users found</b>
            </div>
          ) : (
            <>
              <div className="perm-header">
                <div>
                  <div className="user-hero-title">
                    <h2>{selectedUser.displayName}</h2>
                    <span className="user-tag-badge">{selectedUser.userTypeName}</span>
                    {selectedUser.email && (
                      <span className="user-email-badge">{selectedUser.email}</span>
                    )}
                  </div>
                </div>

                {can.edit('/admin/role-assign') && (
                  <button className="btn btn-primary" onClick={() => openAssignModal(selectedUser)}>
                    <ShieldCheck size={15} /> Assign Roles
                  </button>
                )}
              </div>

              <div className="assigned-roles-overview">
                <h4>Assigned Roles</h4>
                <div className="assigned-chips-container">
                  {currentAssignment && currentAssignment.detailsList.length > 0 ? (
                    currentAssignment.detailsList.map(r => (
                      <div key={r.userRoleId} className="active-role-card">
                        <ShieldCheck size={16} />
                        <b>{r.userRoleName}</b>
                      </div>
                    ))
                  ) : (
                    <div className="no-assigned-roles">
                      <ShieldCheck size={18} />
                      <span>No roles assigned.</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="effective-matrix-section">
                <div className="matrix-subhead">
                  <h4>Effective Permissions</h4>
                  <span className="badge badge-success">Active</span>
                </div>

                <div className="permission-matrix-wrap">
                  <table className="perm-matrix-table">
                    <thead>
                      <tr>
                        <th style={{ width: '44%' }}>MODULE</th>
                        <th style={{ textAlign: 'center' }}>VIEW</th>
                        <th style={{ textAlign: 'center' }}>CREATE</th>
                        <th style={{ textAlign: 'center' }}>EDIT</th>
                        <th style={{ textAlign: 'center' }}>DELETE</th>
                        <th style={{ textAlign: 'center' }}>APPROVE</th>
                      </tr>
                    </thead>
                    <tbody>
                      {groupedMenus.map(([groupName, menus]) => (
                        <Fragment key={groupName}>
                          <tr className="perm-group-row">
                            <td colSpan={6}>{groupName}</td>
                          </tr>
                          {menus.map(menu => {
                            const perm = effectivePermissionsMap.get(menu.menuUrl)
                            return (
                              <tr key={menu.menuUrl}>
                                <td>
                                  <div className="menu-cell-info">
                                    <b>{menu.name}</b>
                                    <small>{menu.menuUrl}</small>
                                  </div>
                                </td>
                                <td style={{ textAlign: 'center' }}>
                                  <span className={`perm-indicator ${perm?.view ? 'on' : 'off'}`}>
                                    {perm?.view ? <Check size={13} /> : '—'}
                                  </span>
                                </td>
                                <td style={{ textAlign: 'center' }}>
                                  <span className={`perm-indicator ${perm?.insert ? 'on' : 'off'}`}>
                                    {perm?.insert ? <Check size={13} /> : '—'}
                                  </span>
                                </td>
                                <td style={{ textAlign: 'center' }}>
                                  <span className={`perm-indicator ${perm?.edit ? 'on' : 'off'}`}>
                                    {perm?.edit ? <Check size={13} /> : '—'}
                                  </span>
                                </td>
                                <td style={{ textAlign: 'center' }}>
                                  <span className={`perm-indicator ${perm?.delete ? 'on' : 'off'}`}>
                                    {perm?.delete ? <Check size={13} /> : '—'}
                                  </span>
                                </td>
                                <td style={{ textAlign: 'center' }}>
                                  <span className={`perm-indicator ${perm?.approve ? 'on' : 'off'}`}>
                                    {perm?.approve ? <Check size={13} /> : '—'}
                                  </span>
                                </td>
                              </tr>
                            )
                          })}
                        </Fragment>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </section>
      </div>

      {/* Role Assignment Modal */}
      {assignModalOpen && selectedUser && (
        <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setAssignModalOpen(false) }}>
          <div className="erp-modal modal-md">
            <div className="modal-head">
              <div>
                <h2>Assign Roles — {selectedUser.displayName}</h2>
              </div>
              <button className="modal-close" onClick={() => setAssignModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body" style={{ maxHeight: '60vh', overflowY: 'auto' }}>
              <div className="role-checkbox-list">
                {roleMasters.map(r => {
                  const isChecked = selectedRoleIds.includes(r.userRoleMaster.id)
                  const accessibleCount = r.userRoleDetailsList.filter(d => d.view).length
                  return (
                    <label
                      key={r.userRoleMaster.id}
                      className={`role-checkbox-item ${isChecked ? 'checked' : ''}`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleRoleSelection(r.userRoleMaster.id)}
                      />
                      <div className="role-check-info">
                        <b>{r.userRoleMaster.name}</b>
                        <small>{accessibleCount} modules accessible</small>
                      </div>
                    </label>
                  )
                })}
              </div>
            </div>
            <div className="modal-foot">
              <button type="button" className="btn btn-secondary" onClick={() => setAssignModalOpen(false)}>
                Cancel
              </button>
              <button type="button" className="btn btn-primary" onClick={handleSaveAssignment}>
                <Check size={16} /> Save Assignments
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
