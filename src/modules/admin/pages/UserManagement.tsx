import { useState, useMemo, useEffect } from 'react'
import { Plus, Search, Filter, Pencil, Trash2, ShieldCheck, Check, X, User, Phone, Mail, Building, KeyRound, ArrowUpDown } from 'lucide-react'
import { useAuth } from '../../../platform/useAuth'
import { confirmAction, notifyError, notifyWarning } from '../../../design-system'
import { useRelationalDb } from '../../../platform/useRelationalDb'
import { AppUserDto } from '../../../types/auth'

export default function UserManagement() {
  const { users, roleAssignments, can, saveUser, updateUser, deleteUser, syncFromBackend } = useAuth()
  const { departments, syncFromApi } = useRelationalDb()
  const [search, setSearch] = useState('')
  const [filterType, setFilterType] = useState('ALL')
  const [filterDept, setFilterDept] = useState('ALL')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<AppUserDto | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    syncFromBackend()
    syncFromApi()
  }, [syncFromBackend, syncFromApi])
  const [form, setForm] = useState<Partial<AppUserDto>>({
    username: '',
    displayName: '',
    email: '',
    mobile: '',
    userTypeId: 2,
    departmentId: 0,
    departmentName: '',
    active: true
  })
  const [feedback, setFeedback] = useState<string | null>(null)

  const showToast = (msg: string) => {
    setFeedback(msg)
    setTimeout(() => setFeedback(null), 3000)
  }

  const filteredUsers = useMemo(() => {
    return users.filter(u => {
      const matchType = filterType === 'ALL' || String(u.userTypeId) === filterType
      const matchDept = filterDept === 'ALL' || String(u.departmentId) === filterDept
      const query = search.toLowerCase()
      const matchSearch =
        (u.username || '').toLowerCase().includes(query) ||
        (u.displayName || '').toLowerCase().includes(query) ||
        (u.email || '').toLowerCase().includes(query) ||
        (u.mobile || '').toLowerCase().includes(query)
      return matchType && matchDept && matchSearch
    })
  }, [users, filterType, filterDept, search])

  const openNew = () => {
    setEditingUser(null)
    setForm({
      username: '',
      displayName: '',
      email: '',
      mobile: '',
      userTypeId: 2,
      departmentId: departments[0]?.id || 0,
      departmentName: departments[0]?.name || '',
      active: true
    })
    setModalOpen(true)
  }

  const openEdit = (user: AppUserDto) => {
    setEditingUser(user)
    setForm({ ...user })
    setModalOpen(true)
  }

  const handleDeptSelect = (deptId: number) => {
    const dept = departments.find(d => d.id === deptId)
    setForm(f => ({
      ...f,
      departmentId: deptId,
      departmentName: dept?.name || ''
    }))
  }

  const handleSave = async () => {
    if (!form.username?.trim() || !form.displayName?.trim()) {
      notifyWarning('Please provide username and display name.')
      return
    }
    if (!editingUser && !form.password?.trim()) {
      notifyWarning('Please enter a login password for the new user.')
      return
    }

    setSaving(true)
    try {
      if (editingUser) {
        await updateUser({ ...editingUser, ...form } as AppUserDto)
        showToast('User profile updated successfully')
      } else {
        await saveUser(form)
        showToast('New user account created successfully')
      }
      setModalOpen(false)
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Failed to save user account')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (u: AppUserDto) => {
    if (u.id === 1) {
      notifyWarning('Primary CEO root administrator cannot be deleted.')
      return
    }
    if (await confirmAction('Delete User', `Are you sure you want to delete user ${u.displayName} (${u.username})?`, 'Delete', true)) {
      try {
        const success = await deleteUser(u.id)
        if (success) {
          showToast('User deleted successfully')
        }
      } catch (err) {
        notifyError(err instanceof Error ? err.message : 'Failed to delete user')
      }
    }
  }

  const toggleStatus = async (u: AppUserDto) => {
    if (u.id === 1) return
    try {
      await updateUser({ ...u, active: !u.active })
      showToast(`User status set to ${!u.active ? 'Active' : 'Inactive'}`)
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Failed to update user status')
    }
  }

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
            <ShieldCheck size={14} /> Identity &amp; Access Control · User Management
          </div>
          <h1>User Management</h1>
        </div>
        <div className="module-actions">
          {can.insert('/admin/users') && (
            <button className="btn btn-primary" onClick={openNew}>
              <Plus size={16} /> Create User Account
            </button>
          )}
        </div>
      </div>

      <div className="stat-grid module-stats">
        <div className="stat-card compact">
          <div className="stat-top">
            <span>Total Accounts</span>
            <span className="mini-stat-icon mini-0">
              <User size={16} />
            </span>
          </div>
          <div className="stat-value">{users.length}</div>
        </div>
        <div className="stat-card compact">
          <div className="stat-top">
            <span>Active Sign-ins</span>
            <span className="mini-stat-icon mini-2">
              <Check size={16} />
            </span>
          </div>
          <div className="stat-value">{users.filter(u => u.active).length}</div>
        </div>
        <div className="stat-card compact">
          <div className="stat-top">
            <span>Departments</span>
            <span className="mini-stat-icon mini-1">
              <Building size={16} />
            </span>
          </div>
          <div className="stat-value">{departments.length}</div>
        </div>
      </div>

      <section className="panel data-panel">
        <div className="data-toolbar">
          <div>
            <h3>Enterprise User Registry <span className="count-pill">{filteredUsers.length}</span></h3>
          </div>
          <div className="table-tools">
            <div className="table-search">
              <Search size={15} />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search username, name, email..."
              />
            </div>
            <div className="select-wrap">
              <Filter size={14} />
              <select value={filterType} onChange={e => setFilterType(e.target.value)}>
                <option value="ALL">All Types</option>
                <option value="0">Developer / Root (0)</option>
                <option value="1">System Admin (1)</option>
                <option value="2">Operations Staff (2)</option>
                <option value="3">Client / Receiver (3)</option>
              </select>
            </div>
            <div className="select-wrap">
              <Building size={14} />
              <select value={filterDept} onChange={e => setFilterDept(e.target.value)}>
                <option value="ALL">All Departments</option>
                {departments.map(d => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>USER / ACCOUNT</th>
                <th>CONTACT DETAILS</th>
                <th>USER TYPE</th>
                <th>DEPARTMENT (RELATIONAL)</th>
                <th>ASSIGNED ROLES</th>
                <th>STATUS</th>
                <th style={{ textAlign: 'right' }}>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map(u => {
                const userAssign = roleAssignments.find(a => a.master.appUserId === u.id)
                const roleCount = userAssign?.detailsList.length || 0
                return (
                  <tr key={u.id}>
                    <td>
                      <div className="user-cell">
                        <div className="user-avatar-badge">{u.avatar || u.displayName.slice(0, 2).toUpperCase()}</div>
                        <div>
                          <b>{u.displayName}</b>
                          <small>@{u.username} · ID #{u.id}</small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="contact-cell">
                        <span><Mail size={12} /> {u.email}</span>
                        <span><Phone size={12} /> {u.mobile}</span>
                      </div>
                    </td>
                    <td>
                      <span className={`user-type-tag type-${u.userTypeId}`}>
                        {u.userTypeId === 0 ? 'DEVELOPER' : u.userTypeId === 1 ? 'ADMIN' : u.userTypeId === 3 ? 'CLIENT' : 'STAFF'}
                      </span>
                    </td>
                    <td>
                      <span className="dept-tag">
                        <Building size={12} /> {u.departmentName || 'General'}
                      </span>
                    </td>
                    <td>
                      <div className="role-chip-group">
                        {userAssign && userAssign.detailsList.length > 0 ? (
                          userAssign.detailsList.slice(0, 2).map(r => (
                            <span key={r.userRoleId} className="role-tag-pill" title={r.userRoleName}>
                              {r.userRoleName}
                            </span>
                          ))
                        ) : (
                          <span className="no-role-warning">No role</span>
                        )}
                        {roleCount > 2 && <span className="more-role-pill">+{roleCount - 2}</span>}
                      </div>
                    </td>
                    <td>
                      <button
                        className={`status-toggle-btn ${u.active ? 'active' : 'inactive'}`}
                        onClick={() => toggleStatus(u)}
                        disabled={u.id === 1}
                        title={u.active ? 'Click to deactivate' : 'Click to activate'}
                      >
                        <span className="toggle-indicator" />
                        {u.active ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td>
                      <div className="row-actions">
                        {can.edit('/admin/users') && (
                          <button title="Edit user" onClick={() => openEdit(u)}>
                            <Pencil size={15} />
                          </button>
                        )}
                        {can.delete('/admin/users') && (
                          <button
                            title={u.id === 1 ? 'Protected user' : 'Delete user'}
                            disabled={u.id === 1}
                            onClick={() => handleDelete(u)}
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {filteredUsers.length === 0 && (
            <div className="empty-state">
              <Search size={25} />
              <b>No users found</b>
              <span>Try adjusting your search criteria or filters.</span>
            </div>
          )}
        </div>
      </section>

      {/* User Modal */}
      {modalOpen && (
        <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setModalOpen(false) }}>
          <div className="erp-modal modal-md">
            <div className="modal-head">
              <div>
                <h2>{editingUser ? 'Edit User Account' : 'Create User Account'}</h2>
              </div>
              <button className="modal-close" onClick={() => setModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body form-grid">
              <label className="form-field">
                <span>Username *</span>
                <input
                  value={form.username || ''}
                  onChange={e => setForm(f => ({ ...f, username: e.target.value }))}
                  placeholder="e.g. sabbir.hossain"
                />
              </label>

              <label className="form-field">
                <span>Display Name *</span>
                <input
                  value={form.displayName || ''}
                  onChange={e => setForm(f => ({ ...f, displayName: e.target.value }))}
                  placeholder="e.g. Md. Sabbir Hossain"
                />
              </label>

              <label className="form-field">
                <span>Department (Relational Foreign Key) *</span>
                <select
                  value={form.departmentId || 1}
                  onChange={e => handleDeptSelect(Number(e.target.value))}
                >
                  {departments.map(d => (
                    <option key={d.id} value={d.id}>
                      {d.code} — {d.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="form-field">
                <span>User Type</span>
                <select
                  value={form.userTypeId ?? 2}
                  onChange={e => setForm(f => ({ ...f, userTypeId: Number(e.target.value) }))}
                >
                  <option value={0}>0 - Developer / Super Admin</option>
                  <option value={1}>1 - System Administrator</option>
                  <option value={2}>2 - Operations Staff</option>
                  <option value={3}>3 - Client / External</option>
                </select>
              </label>

              <label className="form-field">
                <span>Official Email *</span>
                <input
                  type="email"
                  value={form.email || ''}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                  placeholder="name@atlasapparel.com"
                />
              </label>

              <label className="form-field">
                <span>Mobile Number</span>
                <input
                  value={form.mobile || ''}
                  onChange={e => setForm(f => ({ ...f, mobile: e.target.value }))}
                  placeholder="+880 1711-000000"
                />
              </label>

              <label className="form-field full-width">
                <span>Password</span>
                <input
                  type="password"
                  value={form.password || ''}
                  onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  placeholder={editingUser ? 'Leave blank to keep current password' : 'Enter login password'}
                />
              </label>

              <div className="form-field full-width">
                <label className="checkbox-field">
                  <input
                    type="checkbox"
                    checked={form.active ?? true}
                    onChange={e => setForm(f => ({ ...f, active: e.target.checked }))}
                  />
                  <span>Account Active (Allowed to sign into the system)</span>
                </label>
              </div>
            </div>
            <div className="modal-foot">
              <button className="btn btn-light" onClick={() => setModalOpen(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" disabled={saving} onClick={handleSave}>
                <Check size={16} /> {saving ? 'Saving...' : editingUser ? 'Update User' : 'Save User'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
