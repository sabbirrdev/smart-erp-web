import { useState, useMemo, useEffect, Fragment } from 'react'
import { Plus, ShieldCheck, Check, Pencil, Trash2, X, Layers, Lock, Search } from 'lucide-react'
import { useAuth } from '../../../platform/useAuth'
import { confirmAction, notifyError, notifyWarning } from '../../../design-system'
import { UserRoleDetailsDto, UserRoleMasterDto, UserRoleModel } from '../../../types/auth'

export default function RoleMasterManagement() {
  const { roleMasters, systemMenuItems, can, saveRole, updateRole, deleteRole, syncFromBackend } = useAuth()
  const [selectedRoleId, setSelectedRoleId] = useState<number>(roleMasters[0]?.userRoleMaster.id || 1)
  const [roleSearch, setRoleSearch] = useState('')
  const [editingRole, setEditingRole] = useState<UserRoleModel | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)

  useEffect(() => {
    syncFromBackend()
  }, [syncFromBackend])

  const currentRoleModel = useMemo(() => {
    return roleMasters.find(r => r.userRoleMaster.id === selectedRoleId) || roleMasters[0]
  }, [roleMasters, selectedRoleId])

  const filteredRoles = useMemo(() => {
    if (!roleSearch.trim()) return roleMasters
    const q = roleSearch.toLowerCase()
    return roleMasters.filter(r =>
      r.userRoleMaster.name.toLowerCase().includes(q) ||
      (r.userRoleMaster.code || '').toLowerCase().includes(q)
    )
  }, [roleMasters, roleSearch])

  const groupedMenus = useMemo(() => {
    const groups = new Map<string, typeof systemMenuItems>()
    systemMenuItems.forEach(menu => {
      const groupName = menu.menuTypeName || 'General'
      if (!groups.has(groupName)) groups.set(groupName, [])
      groups.get(groupName)!.push(menu)
    })
    return Array.from(groups.entries())
  }, [systemMenuItems])

  const [draftMaster, setDraftMaster] = useState<UserRoleMasterDto>({
    id: 0,
    name: '',
    code: '',
    devCode: 100,
    active: true
  })
  const [draftDetails, setDraftDetails] = useState<UserRoleDetailsDto[]>([])

  const showToast = (msg: string) => {
    setFeedback(msg)
    setTimeout(() => setFeedback(null), 3000)
  }

  const findDetail = (details: UserRoleDetailsDto[], menuId: number, menuUrl: string) => {
    return details.find(d => (d.menuItemUrl ? d.menuItemUrl === menuUrl : d.menuItemId === menuId))
  }

  const openNew = () => {
    setEditingRole(null)
    setDraftMaster({
      id: 0,
      name: '',
      code: `ROLE_${100 + roleMasters.length}`,
      devCode: 100 + roleMasters.length,
      active: true
    })
    setDraftDetails(
      systemMenuItems.map(m => ({
        menuItemId: m.id,
        menuItemName: m.name,
        menuItemUrl: m.menuUrl,
        view: false,
        insert: false,
        edit: false,
        delete: false,
        approve: false,
        active: true
      }))
    )
    setModalOpen(true)
  }

  const openEdit = (role: UserRoleModel) => {
    setEditingRole(role)
    setDraftMaster({ ...role.userRoleMaster })
    const fullDetails = systemMenuItems.map(m => {
      const existing = findDetail(role.userRoleDetailsList, m.id, m.menuUrl)
      return existing
        ? { ...existing, menuItemId: m.id, menuItemUrl: m.menuUrl, menuItemName: m.name }
        : {
            menuItemId: m.id,
            menuItemName: m.name,
            menuItemUrl: m.menuUrl,
            view: false,
            insert: false,
            edit: false,
            delete: false,
            approve: false,
            active: true
          }
    })
    setDraftDetails(fullDetails)
    setModalOpen(true)
  }

  const toggleDraftPerm = (menuUrl: string, action: 'view' | 'insert' | 'edit' | 'delete' | 'approve') => {
    setDraftDetails(prev =>
      prev.map(d => {
        if (d.menuItemUrl !== menuUrl) return d
        const nextVal = !d[action]
        const nextView = nextVal && action !== 'view' ? true : d.view
        return {
          ...d,
          [action]: nextVal,
          view: action === 'view' && !nextVal ? false : nextView
        }
      })
    )
  }

  const toggleRowAll = (menuUrl: string) => {
    setDraftDetails(prev =>
      prev.map(d => {
        if (d.menuItemUrl !== menuUrl) return d
        const allChecked = d.view && d.insert && d.edit && d.delete && d.approve
        return {
          ...d,
          view: !allChecked,
          insert: !allChecked,
          edit: !allChecked,
          delete: !allChecked,
          approve: !allChecked
        }
      })
    )
  }

  const toggleColumnAll = (action: 'view' | 'insert' | 'edit' | 'delete' | 'approve') => {
    const allChecked = draftDetails.every(d => d[action])
    setDraftDetails(prev =>
      prev.map(d => ({
        ...d,
        [action]: !allChecked,
        view: action !== 'view' && !allChecked ? true : d.view
      }))
    )
  }

  const handleSave = async () => {
    if (!draftMaster.name.trim()) {
      notifyWarning('Role Name is required.')
      return
    }

    const payload: UserRoleModel = {
      userRoleMaster: draftMaster,
      userRoleDetailsList: draftDetails
    }

    setSaving(true)
    try {
      if (editingRole) {
        await updateRole(payload)
        showToast('Role permissions updated')
      } else {
        const saved = await saveRole(payload)
        if (saved?.userRoleMaster?.id) {
          setSelectedRoleId(saved.userRoleMaster.id)
        }
        showToast('Role created')
      }
      setModalOpen(false)
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Failed to save role')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (role: UserRoleModel) => {
    if (role.userRoleMaster.name === 'ROLE_ADMIN' || role.userRoleMaster.name === 'ROLE_EMPLOYEE') {
      notifyWarning('Core system roles cannot be deleted.')
      return
    }
    if (await confirmAction('Delete Role', `Delete role "${role.userRoleMaster.name}"?`, 'Delete', true)) {
      try {
        const success = await deleteRole(role.userRoleMaster.id)
        if (success) {
          setSelectedRoleId(roleMasters[0]?.userRoleMaster.id || 1)
          showToast('Role deleted')
        }
      } catch (err) {
        notifyError(err instanceof Error ? err.message : 'Failed to delete role')
      }
    }
  }

  const isProtectedCoreRole = (role: UserRoleModel) =>
    ['ROLE_ADMIN', 'ROLE_EMPLOYEE'].includes(role.userRoleMaster.name) || role.userRoleMaster.id === 1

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
            <ShieldCheck size={14} /> System Administration · Access Control
          </div>
          <h1>Roles &amp; Permissions</h1>
        </div>
        <div className="module-actions">
          {can.insert('/admin/roles') && (
            <button className="btn btn-primary" onClick={openNew}>
              <Plus size={16} /> Create Role
            </button>
          )}
        </div>
      </div>

      <div className="access-layout">
        {/* Left Sidebar: Role Directory */}
        <aside className="role-list-panel">
          <div className="role-list-header">
            <h3>
              Roles <span className="count-pill">{roleMasters.length}</span>
            </h3>
            <ShieldCheck size={17} className="role-head-icon" />
          </div>

          <div className="search-wrap-mini">
            <Search size={14} style={{ color: 'var(--text-muted)' }} />
            <input
              value={roleSearch}
              onChange={e => setRoleSearch(e.target.value)}
              placeholder="Filter roles..."
            />
          </div>

          <div className="role-nav-list">
            {filteredRoles.map(r => {
              const activeCount = r.userRoleDetailsList.filter(d => d.view).length
              const isSelected = r.userRoleMaster.id === currentRoleModel?.userRoleMaster.id
              return (
                <button
                  key={r.userRoleMaster.id}
                  type="button"
                  className={`role-select-card ${isSelected ? 'active' : ''}`}
                  onClick={() => setSelectedRoleId(r.userRoleMaster.id)}
                >
                  <div className="role-card-badge">
                    {r.userRoleMaster.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="role-card-content">
                    <b>{r.userRoleMaster.name}</b>
                    <span className="role-card-meta">{activeCount} modules</span>
                  </div>
                  {isProtectedCoreRole(r) && (
                    <span className="core-role-lock" title="Core System Role">
                      <Lock size={13} />
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </aside>

        {/* Right Panel: Selected Role Permission Matrix */}
        <section className="permission-panel">
          {!currentRoleModel ? (
            <div className="empty-state" style={{ padding: '3rem 1rem', textAlign: 'center' }}>
              <ShieldCheck size={28} />
              <b>No roles configured</b>
            </div>
          ) : (
            <>
              <div className="perm-header">
                <div className="role-hero-title">
                  <h2>{currentRoleModel.userRoleMaster.name}</h2>
                  {currentRoleModel.userRoleMaster.code && (
                    <span className="bn-hero-badge">{currentRoleModel.userRoleMaster.code}</span>
                  )}
                  <span className={`badge ${currentRoleModel.userRoleMaster.active !== false ? 'badge-success' : 'badge-danger'}`}>
                    {currentRoleModel.userRoleMaster.active !== false ? 'Active' : 'Inactive'}
                  </span>
                </div>

                <div className="role-detail-actions">
                  {can.edit('/admin/roles') && (
                    <button className="btn btn-primary" onClick={() => openEdit(currentRoleModel)}>
                      <Pencil size={14} /> Edit Permissions
                    </button>
                  )}
                  {can.delete('/admin/roles') && !isProtectedCoreRole(currentRoleModel) && (
                    <button
                      className="btn btn-secondary"
                      style={{ color: 'var(--danger)' }}
                      onClick={() => handleDelete(currentRoleModel)}
                    >
                      <Trash2 size={14} /> Delete
                    </button>
                  )}
                </div>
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
                          const detail = findDetail(currentRoleModel.userRoleDetailsList, menu.id, menu.menuUrl)
                          return (
                            <tr key={menu.menuUrl}>
                              <td>
                                <div className="menu-cell-info">
                                  <b>{menu.name}</b>
                                  <small>{menu.menuUrl}</small>
                                </div>
                              </td>
                              <td style={{ textAlign: 'center' }}>
                                <span className={`perm-indicator ${detail?.view ? 'on' : 'off'}`}>
                                  {detail?.view ? <Check size={13} /> : '—'}
                                </span>
                              </td>
                              <td style={{ textAlign: 'center' }}>
                                <span className={`perm-indicator ${detail?.insert ? 'on' : 'off'}`}>
                                  {detail?.insert ? <Check size={13} /> : '—'}
                                </span>
                              </td>
                              <td style={{ textAlign: 'center' }}>
                                <span className={`perm-indicator ${detail?.edit ? 'on' : 'off'}`}>
                                  {detail?.edit ? <Check size={13} /> : '—'}
                                </span>
                              </td>
                              <td style={{ textAlign: 'center' }}>
                                <span className={`perm-indicator ${detail?.delete ? 'on' : 'off'}`}>
                                  {detail?.delete ? <Check size={13} /> : '—'}
                                </span>
                              </td>
                              <td style={{ textAlign: 'center' }}>
                                <span className={`perm-indicator ${detail?.approve ? 'on' : 'off'}`}>
                                  {detail?.approve ? <Check size={13} /> : '—'}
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
            </>
          )}
        </section>
      </div>

      {/* Role & Matrix Editor Modal */}
      {modalOpen && (
        <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setModalOpen(false) }}>
          <div className="erp-modal modal-xl">
            <div className="modal-head">
              <div>
                <h2>{editingRole ? 'Edit Role & Permissions' : 'Create Role & Permissions'}</h2>
              </div>
              <button className="modal-close" onClick={() => setModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body" style={{ maxHeight: 'calc(88vh - 140px)', overflowY: 'auto' }}>
              <div className="modal-form-row">
                <label className="form-field">
                  <span>Role Name *</span>
                  <input
                    value={draftMaster.name}
                    onChange={e => setDraftMaster(m => ({ ...m, name: e.target.value }))}
                    placeholder="e.g. Quality Assurance Manager"
                  />
                </label>
                <label className="form-field">
                  <span>Role Code</span>
                  <input
                    value={draftMaster.code || ''}
                    onChange={e => setDraftMaster(m => ({ ...m, code: e.target.value }))}
                    placeholder="e.g. QA_MGR"
                  />
                </label>
                <label className="form-field">
                  <span>Dev Code</span>
                  <input
                    type="number"
                    value={draftMaster.devCode || 0}
                    onChange={e => setDraftMaster(m => ({ ...m, devCode: Number(e.target.value) }))}
                  />
                </label>
              </div>

              <div className="matrix-tools">
                <div className="matrix-tools-title">
                  <Layers size={15} />
                  <span>Permission Matrix</span>
                </div>
                <div className="matrix-bulk-btns">
                  <button type="button" onClick={() => toggleColumnAll('view')}>All View</button>
                  <button type="button" onClick={() => toggleColumnAll('insert')}>All Create</button>
                  <button type="button" onClick={() => toggleColumnAll('edit')}>All Edit</button>
                  <button type="button" onClick={() => toggleColumnAll('delete')}>All Delete</button>
                  <button type="button" onClick={() => toggleColumnAll('approve')}>All Approve</button>
                </div>
              </div>

              <div className="permission-matrix-wrap">
                <table className="perm-edit-table">
                  <thead>
                    <tr>
                      <th style={{ width: '40%' }}>MODULE</th>
                      <th style={{ textAlign: 'center' }}>VIEW</th>
                      <th style={{ textAlign: 'center' }}>CREATE</th>
                      <th style={{ textAlign: 'center' }}>EDIT</th>
                      <th style={{ textAlign: 'center' }}>DELETE</th>
                      <th style={{ textAlign: 'center' }}>APPROVE</th>
                      <th style={{ textAlign: 'center' }}>ALL</th>
                    </tr>
                  </thead>
                  <tbody>
                    {groupedMenus.map(([groupName, menus]) => (
                      <Fragment key={groupName}>
                        <tr className="perm-group-row">
                          <td colSpan={7}>{groupName}</td>
                        </tr>
                        {menus.map(menu => {
                          const d = draftDetails.find(x => x.menuItemUrl === menu.menuUrl) || {
                            menuItemId: menu.id,
                            menuItemName: menu.name,
                            menuItemUrl: menu.menuUrl,
                            view: false, insert: false, edit: false, delete: false, approve: false
                          }
                          return (
                            <tr key={menu.menuUrl}>
                              <td>
                                <b>{menu.name}</b>
                                <small>{menu.menuUrl}</small>
                              </td>
                              <td style={{ textAlign: 'center' }}>
                                <input
                                  type="checkbox"
                                  checked={d.view}
                                  onChange={() => toggleDraftPerm(menu.menuUrl, 'view')}
                                />
                              </td>
                              <td style={{ textAlign: 'center' }}>
                                <input
                                  type="checkbox"
                                  checked={d.insert}
                                  onChange={() => toggleDraftPerm(menu.menuUrl, 'insert')}
                                />
                              </td>
                              <td style={{ textAlign: 'center' }}>
                                <input
                                  type="checkbox"
                                  checked={d.edit}
                                  onChange={() => toggleDraftPerm(menu.menuUrl, 'edit')}
                                />
                              </td>
                              <td style={{ textAlign: 'center' }}>
                                <input
                                  type="checkbox"
                                  checked={d.delete}
                                  onChange={() => toggleDraftPerm(menu.menuUrl, 'delete')}
                                />
                              </td>
                              <td style={{ textAlign: 'center' }}>
                                <input
                                  type="checkbox"
                                  checked={d.approve}
                                  onChange={() => toggleDraftPerm(menu.menuUrl, 'approve')}
                                />
                              </td>
                              <td style={{ textAlign: 'center' }}>
                                <button
                                  type="button"
                                  className="row-toggle-btn"
                                  onClick={() => toggleRowAll(menu.menuUrl)}
                                >
                                  Toggle
                                </button>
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
            <div className="modal-foot">
              <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                Cancel
              </button>
              <button type="button" className="btn btn-primary" onClick={handleSave}>
                <Check size={16} /> Save Role
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
