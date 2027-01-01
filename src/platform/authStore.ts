import { AppUserDto, MenuItemDto, UserRoleAssignModel, UserRoleMasterDto, UserRoleModel } from '../types/auth'
import { jwtAuthStore } from './jwtAuthStore'

const SYA_API = 'http://localhost:8080/api/privet/sya'

function syaHeaders(withJson = false): HeadersInit {
  const token = jwtAuthStore.getToken()
  const h: Record<string, string> = {}
  if (withJson) h['Content-Type'] = 'application/json'
  if (token) h['Authorization'] = `Bearer ${token}`
  return h
}

// Master System Menu Items (Matches SYA_MENU_ITEM in Backend)
export const SYSTEM_MENU_ITEMS: MenuItemDto[] = [
  {
    id: 1,
    name: 'CEO Executive Overview',
    code: 'CEO_OVERVIEW',
    menuUrl: '/dashboard',
    menuIcon: 'LayoutDashboard',
    menuType: 1,
    menuTypeName: 'Management',
    serialNo: 1,
    view: true, insert: true, update: true, delete: true, approve: true
  },
  {
    id: 2,
    name: 'Daily Operations (CD)',
    code: 'OPERATIONS',
    menuUrl: '/operations',
    menuIcon: 'Gauge',
    menuType: 1,
    menuTypeName: 'Management',
    serialNo: 2,
    view: true, insert: true, update: true, delete: true, approve: true
  },
  {
    id: 3,
    name: 'Marketing & CRM',
    code: 'MARKETING',
    menuUrl: '/marketing',
    menuIcon: 'Target',
    menuType: 2,
    menuTypeName: 'Commercial',
    serialNo: 3,
    view: true, insert: true, update: true, delete: true, approve: false
  },
  {
    id: 4,
    name: 'Design & Graphics Studio',
    code: 'DESIGN',
    menuUrl: '/design',
    menuIcon: 'Palette',
    menuType: 2,
    menuTypeName: 'Product Development',
    serialNo: 4,
    view: true, insert: true, update: true, delete: true, approve: true
  },
  {
    id: 5,
    name: 'Product & Sample Development',
    code: 'DEVELOPMENT',
    menuUrl: '/development',
    menuIcon: 'BriefcaseBusiness',
    menuType: 2,
    menuTypeName: 'Product Development',
    serialNo: 5,
    view: true, insert: true, update: true, delete: true, approve: true
  },
  {
    id: 6,
    name: 'Production & Manufacturing',
    code: 'PRODUCTION',
    menuUrl: '/production',
    menuIcon: 'Factory',
    menuType: 2,
    menuTypeName: 'Manufacturing',
    serialNo: 6,
    view: true, insert: true, update: true, delete: true, approve: true
  },
  {
    id: 7,
    name: 'Logistics & Export Shipment',
    code: 'LOGISTICS',
    menuUrl: '/logistics',
    menuIcon: 'Ship',
    menuType: 2,
    menuTypeName: 'Supply Chain',
    serialNo: 7,
    view: true, insert: true, update: true, delete: true, approve: true
  },
  {
    id: 8,
    name: 'Finance & Invoicing',
    code: 'FIN_INVOICE',
    menuUrl: '/finance/invoices',
    menuIcon: 'Receipt',
    menuType: 3,
    menuTypeName: 'Finance',
    serialNo: 8,
    view: true, insert: true, update: true, delete: true, approve: true
  },
  {
    id: 9,
    name: 'Finance & Payments',
    code: 'FIN_PAYMENT',
    menuUrl: '/finance/payments',
    menuIcon: 'Wallet',
    menuType: 3,
    menuTypeName: 'Finance',
    serialNo: 9,
    view: true, insert: true, update: true, delete: true, approve: true
  },
  {
    id: 10,
    name: 'User Management',
    code: 'USER_MGT',
    menuUrl: '/admin/users',
    menuIcon: 'Users',
    menuType: 4,
    menuTypeName: 'Administration',
    serialNo: 10,
    view: true, insert: true, update: true, delete: true, approve: false
  },
  {
    id: 11,
    name: 'Role Master & Permissions',
    code: 'ROLE_MASTER',
    menuUrl: '/admin/roles',
    menuIcon: 'ShieldCheck',
    menuType: 4,
    menuTypeName: 'Administration',
    serialNo: 11,
    view: true, insert: true, update: true, delete: true, approve: true
  },
  {
    id: 12,
    name: 'User Role Assignment',
    code: 'ROLE_ASSIGN',
    menuUrl: '/admin/role-assign',
    menuIcon: 'UserCheck',
    menuType: 4,
    menuTypeName: 'Administration',
    serialNo: 12,
    view: true, insert: true, update: true, delete: true, approve: true
  },
  {
    id: 28,
    name: 'System Audit Trail',
    code: 'ADMIN_AUDIT',
    menuUrl: '/admin/audit',
    menuIcon: 'ShieldAlert',
    menuType: 4,
    menuTypeName: 'Administration',
    serialNo: 18,
    view: true, insert: false, update: false, delete: false, approve: false
  },
  {
    id: 13,
    name: 'Employees Directory',
    code: 'HRM_EMPLOYEES',
    menuUrl: '/hrm/employees',
    menuIcon: 'Users',
    menuType: 5,
    menuTypeName: 'Human Resources',
    serialNo: 13,
    view: true, insert: true, update: true, delete: true, approve: true
  },
  {
    id: 14,
    name: 'Attendance & Shifts',
    code: 'HRM_ATTENDANCE',
    menuUrl: '/hrm/attendance',
    menuIcon: 'CalendarCheck',
    menuType: 5,
    menuTypeName: 'Human Resources',
    serialNo: 14,
    view: true, insert: true, update: true, delete: true, approve: true
  },
  {
    id: 15,
    name: 'Leave Application',
    code: 'HRM_LEAVE',
    menuUrl: '/hrm/leave',
    menuIcon: 'CalendarDays',
    menuType: 5,
    menuTypeName: 'Human Resources',
    serialNo: 15,
    view: true, insert: true, update: true, delete: true, approve: true
  },
  {
    id: 16,
    name: 'Payroll Processing',
    code: 'HRM_PAYROLL',
    menuUrl: '/hrm/payroll',
    menuIcon: 'CreditCard',
    menuType: 5,
    menuTypeName: 'Human Resources',
    serialNo: 16,
    view: true, insert: true, update: true, delete: true, approve: true
  },
  {
    id: 17,
    name: 'Leave Policy & Quotas',
    code: 'HRM_LEAVE_SETUP',
    menuUrl: '/hrm/leave-setup',
    menuIcon: 'Award',
    menuType: 5,
    menuTypeName: 'Human Resources',
    serialNo: 17,
    view: true, insert: true, update: true, delete: true, approve: true
  },
  {
    id: 25,
    name: 'Payroll & Salary Setup',
    code: 'HRM_PAYROLL_SETUP',
    menuUrl: '/hrm/payroll-setup',
    menuIcon: 'Settings2',
    menuType: 5,
    menuTypeName: 'Human Resources',
    serialNo: 25,
    view: true, insert: true, update: true, delete: true, approve: true
  },
  {
    id: 18,
    name: 'Master Data Registry',
    code: 'MASTER_DATA',
    menuUrl: '/admin/master-data',
    menuIcon: 'Database',
    menuType: 4,
    menuTypeName: 'Administration',
    serialNo: 18,
    view: true, insert: true, update: true, delete: true, approve: true
  },
  {
    id: 20,
    name: 'Organization Settings',
    code: 'ADMIN_ORG',
    menuUrl: '/admin/setup/organization',
    menuIcon: 'Building2',
    menuType: 4,
    menuTypeName: 'Administration',
    serialNo: 20,
    view: true, insert: true, update: true, delete: true, approve: true
  },
  {
    id: 26,
    name: 'Attendance Policies',
    code: 'ADMIN_ATT_POLICY',
    menuUrl: '/admin/setup/attendance-policies',
    menuIcon: 'Clock',
    menuType: 4,
    menuTypeName: 'Administration',
    serialNo: 26,
    view: true, insert: true, update: true, delete: true, approve: true
  },
  {
    id: 27,
    name: 'Holiday Calendar',
    code: 'ADMIN_HOLIDAYS',
    menuUrl: '/admin/setup/holidays',
    menuIcon: 'Calendar',
    menuType: 4,
    menuTypeName: 'Administration',
    serialNo: 27,
    view: true, insert: true, update: true, delete: true, approve: true
  },
  {
    id: 19,
    name: 'Task Management & KPIs',
    code: 'TASK_MGMT',
    menuUrl: '/tasks',
    menuIcon: 'CheckSquare',
    menuType: 5,
    menuTypeName: 'Human Resources',
    serialNo: 19,
    view: true, insert: true, update: true, delete: true, approve: true
  },
  {
    id: 21,
    name: 'Fixed Asset Registry',
    code: 'FIXED_ASSETS',
    menuUrl: '/assets',
    menuIcon: 'HardDrive',
    menuType: 3,
    menuTypeName: 'Finance & Accounts',
    serialNo: 21,
    view: true, insert: true, update: true, delete: true, approve: true
  },
  {
    id: 22,
    name: 'Inventory & Warehouses',
    code: 'INVENTORY',
    menuUrl: '/inventory',
    menuIcon: 'Package',
    menuType: 2,
    menuTypeName: 'Manufacturing',
    serialNo: 22,
    view: true, insert: true, update: true, delete: true, approve: true
  },
  {
    id: 23,
    name: 'Procurement & Orders',
    code: 'PROCUREMENT',
    menuUrl: '/procurement',
    menuIcon: 'ShoppingCart',
    menuType: 2,
    menuTypeName: 'Manufacturing',
    serialNo: 23,
    view: true, insert: true, update: true, delete: true, approve: true
  },
  {
    id: 24,
    name: 'Workflow Approvals',
    code: 'WORKFLOW',
    menuUrl: '/workflow',
    menuIcon: 'CheckCircle2',
    menuType: 3,
    menuTypeName: 'Finance & Accounts',
    serialNo: 24,
    view: true, insert: true, update: true, delete: true, approve: true
  }
]

// Empty initial state — all users, roles, and assignments are loaded from PostgreSQL backend
const initialRoleMasters: UserRoleModel[] = []
const initialUsers: AppUserDto[] = []
const initialRoleAssignments: UserRoleAssignModel[] = []

export interface AuthState {
  users: AppUserDto[]
  roleMasters: UserRoleModel[]
  roleAssignments: UserRoleAssignModel[]
  currentUserId: number
}

function loadInitialState(): AuthState {
  return {
    users: initialUsers,
    roleMasters: initialRoleMasters,
    roleAssignments: initialRoleAssignments,
    currentUserId: 1
  }
}

let authState: AuthState = loadInitialState()
const listeners = new Set<() => void>()

function notify() {
  listeners.forEach(fn => fn())
}

export const authStore = {
  getState: () => authState,
  subscribe: (fn: () => void) => {
    listeners.add(fn)
    return () => {
      listeners.delete(fn)
    }
  },

  setCurrentUser: (userId: number) => {
    authState = { ...authState, currentUserId: userId }
    notify()
  },

  getCurrentUser: (): AppUserDto => {
    return authState.users.find(u => u.id === authState.currentUserId) || authState.users[0]
  },

  getUserPermissions: (userId: number) => {
    const assignment = authState.roleAssignments.find(a => a.master.appUserId === userId)
    if (!assignment || !assignment.detailsList.length) {
      return new Map<string, { view: boolean; insert: boolean; edit: boolean; delete: boolean; approve: boolean }>()
    }

    const assignedRoleIds = assignment.detailsList.filter(d => d.active !== false).map(d => d.userRoleId)
    const assignedRoles = authState.roleMasters.filter(r => assignedRoleIds.includes(r.userRoleMaster.id))

    const permMap = new Map<string, { view: boolean; insert: boolean; edit: boolean; delete: boolean; approve: boolean }>()

    SYSTEM_MENU_ITEMS.forEach(menu => {
      let view = false
      let insert = false
      let edit = false
      let del = false
      let approve = false

      assignedRoles.forEach(r => {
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

      permMap.set(menu.menuUrl, { view, insert, edit, delete: del, approve })
    })

    return permMap
  },

  hasPermission: (menuUrl: string, action: 'view' | 'insert' | 'edit' | 'delete' | 'approve' = 'view', userId?: number): boolean => {
    const uid = userId ?? authState.currentUserId
    const permMap = authStore.getUserPermissions(uid)
    const perm = permMap.get(menuUrl)
    if (!perm) return false
    return perm[action] === true
  },

  saveUser: (user: Partial<AppUserDto>): AppUserDto => {
    const nextId = authState.users.reduce((max, u) => Math.max(max, u.id), 0) + 1
    const newUser: AppUserDto = {
      id: nextId,
      username: user.username || `user${nextId}`,
      displayName: user.displayName || 'New User',
      email: user.email || '',
      mobile: user.mobile || '',
      userTypeId: user.userTypeId ?? 2,
      userTypeName: user.userTypeId === 0 ? 'DEVELOPER' : user.userTypeId === 1 ? 'ADMIN' : user.userTypeId === 3 ? 'CLIENT' : 'STAFF',
      active: user.active ?? true,
      departmentId: user.departmentId || 0,
      departmentName: user.departmentName || '',
      avatar: (user.displayName || 'NU').split(' ').map(s => s[0]).join('').slice(0, 2).toUpperCase()
    }
    authState = { ...authState, users: [...authState.users, newUser] }
    notify()

    fetch(`${SYA_API}/app-user`, {
      method: 'POST',
      headers: syaHeaders(true),
      body: JSON.stringify({ ...user, passwordPolicyId: user.passwordPolicyId || 1 })
    }).then(() => authStore.syncFromBackend()).catch(() => {})

    return newUser
  },

  updateUser: (user: AppUserDto): AppUserDto => {
    authState = {
      ...authState,
      users: authState.users.map(u => u.id === user.id ? { ...u, ...user } : u)
    }
    notify()

    fetch(`${SYA_API}/app-user`, {
      method: 'PUT',
      headers: syaHeaders(true),
      body: JSON.stringify(user)
    }).then(() => authStore.syncFromBackend()).catch(() => {})

    return user
  },

  deleteUser: (userId: number): boolean => {
    if (userId === 1) return false
    const target = authState.users.find(u => u.id === userId)
    authState = {
      ...authState,
      users: authState.users.filter(u => u.id !== userId),
      roleAssignments: authState.roleAssignments.filter(a => a.master.appUserId !== userId)
    }
    if (authState.currentUserId === userId) {
      authState.currentUserId = 1
    }
    notify()

    if (target) {
      fetch(`${SYA_API}/app-user`, {
        method: 'DELETE',
        headers: syaHeaders(true),
        body: JSON.stringify(target)
      }).then(() => authStore.syncFromBackend()).catch(() => {})
    }
    return true
  },

  saveRole: (model: UserRoleModel): UserRoleModel => {
    const nextId = authState.roleMasters.reduce((max, r) => Math.max(max, r.userRoleMaster.id), 0) + 1
    const newMaster: UserRoleMasterDto = {
      id: nextId,
      name: model.userRoleMaster.name,
      code: model.userRoleMaster.code || `ROLE_${nextId}`,
      devCode: model.userRoleMaster.devCode || nextId,
      active: model.userRoleMaster.active ?? true
    }
    const newRole: UserRoleModel = {
      userRoleMaster: newMaster,
      userRoleDetailsList: model.userRoleDetailsList.map((d, idx) => ({
        ...d,
        id: idx + 1,
        masterId: nextId
      }))
    }
    authState = { ...authState, roleMasters: [...authState.roleMasters, newRole] }
    notify()

    fetch(`${SYA_API}/user-role`, {
      method: 'POST',
      headers: syaHeaders(true),
      body: JSON.stringify(model)
    })
      .then(async res => {
        const json = await res.json().catch(() => null)
        if (!res.ok || (json && json.status === false)) {
          alert(json?.message || 'Failed to create role in database.')
        }
        return authStore.syncFromBackend()
      })
      .catch(() => authStore.syncFromBackend())

    return newRole
  },

  updateRole: (model: UserRoleModel): UserRoleModel => {
    authState = {
      ...authState,
      roleMasters: authState.roleMasters.map(r =>
        r.userRoleMaster.id === model.userRoleMaster.id ? model : r
      )
    }
    notify()

    fetch(`${SYA_API}/user-role`, {
      method: 'PUT',
      headers: syaHeaders(true),
      body: JSON.stringify(model)
    })
      .then(async res => {
        const json = await res.json().catch(() => null)
        if (!res.ok || (json && json.status === false)) {
          alert(json?.message || 'Failed to update role in database.')
        }
        return authStore.syncFromBackend()
      })
      .catch(() => authStore.syncFromBackend())

    return model
  },

  deleteRole: (roleId: number): boolean => {
    if ([1].includes(roleId)) return false
    const target = authState.roleMasters.find(r => r.userRoleMaster.id === roleId)
    authState = {
      ...authState,
      roleMasters: authState.roleMasters.filter(r => r.userRoleMaster.id !== roleId),
      roleAssignments: authState.roleAssignments.map(a => ({
        ...a,
        detailsList: a.detailsList.filter(d => d.userRoleId !== roleId)
      }))
    }
    notify()

    if (target) {
      fetch(`${SYA_API}/user-role`, {
        method: 'DELETE',
        headers: syaHeaders(true),
        body: JSON.stringify(target)
      })
        .then(async res => {
          const json = await res.json().catch(() => null)
          if (!res.ok || (json && json.status === false)) {
            alert(json?.message || 'Failed to delete role.')
          }
          return authStore.syncFromBackend()
        })
        .catch(() => authStore.syncFromBackend())
    }
    return true
  },

  saveRoleAssign: (model: UserRoleAssignModel): UserRoleAssignModel => {
    const existingIndex = authState.roleAssignments.findIndex(a => a.master.appUserId === model.master.appUserId)
    if (existingIndex >= 0) {
      const updated = [...authState.roleAssignments]
      updated[existingIndex] = model
      authState = { ...authState, roleAssignments: updated }
    } else {
      const nextId = authState.roleAssignments.reduce((max, a) => Math.max(max, a.master.id), 0) + 1
      const newModel: UserRoleAssignModel = {
        ...model,
        master: { ...model.master, id: nextId }
      }
      authState = { ...authState, roleAssignments: [...authState.roleAssignments, newModel] }
    }
    notify()

    const method = model.master.id && model.master.id > 0 ? 'PUT' : 'POST'
    fetch(`${SYA_API}/user-role-assign`, {
      method,
      headers: syaHeaders(true),
      body: JSON.stringify(model)
    })
      .then(async res => {
        const json = await res.json().catch(() => null)
        if (!res.ok || (json && json.status === false)) {
          alert(json?.message || 'Failed to save role assignment.')
        }
        return authStore.syncFromBackend()
      })
      .catch(() => authStore.syncFromBackend())

    return model
  },

  resetDefaults: () => {
    authStore.syncFromBackend()
  },

  syncFromBackend: async () => {
    if (!jwtAuthStore.getToken()) return
    try {
      const headers = syaHeaders()
      const [usersRes, rolesRes, assignRes] = await Promise.all([
        fetch(`${SYA_API}/app-user`, { headers }),
        fetch(`${SYA_API}/user-role`, { headers }),
        fetch(`${SYA_API}/user-role-assign`, { headers })
      ])
      if (usersRes.ok) {
        const json = await usersRes.json()
        if (Array.isArray(json.data)) {
          authState = { ...authState, users: json.data }
        }
      }
      if (rolesRes.ok) {
        const json = await rolesRes.json()
        if (Array.isArray(json.data)) {
          authState = { ...authState, roleMasters: json.data }
        }
      }
      if (assignRes.ok) {
        const json = await assignRes.json()
        if (Array.isArray(json.data)) {
          authState = { ...authState, roleAssignments: json.data }
        }
      }
      notify()
    } catch {
      // ignore network errors
    }
  }
}

// Auto-sync users and permissions from PostgreSQL backend on load and login
authStore.syncFromBackend()
jwtAuthStore.subscribe(() => {
  if (jwtAuthStore.getToken()) authStore.syncFromBackend()
})
