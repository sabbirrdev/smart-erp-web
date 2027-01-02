import { useEffect, useMemo, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { authStore, SYSTEM_MENU_ITEMS } from './authStore'
import { jwtAuthStore, JwtSession } from './jwtAuthStore'
import { AppUserDto, UserRoleAssignModel, UserRoleModel, AuthResponseModel } from '../types/auth'

export function useAuth() {
  const [state, setState]       = useState(authStore.getState())
  const [session, setSession]   = useState<JwtSession | null>(jwtAuthStore.getSession())
  const [isAuthenticated, setIsAuthenticated] = useState(jwtAuthStore.isAuthenticated())

  const navigate = useNavigate()

  useEffect(() => {
    const unsub1 = authStore.subscribe(() => setState(authStore.getState()))
    const unsub2 = jwtAuthStore.subscribe(() => {
      setSession(jwtAuthStore.getSession())
      setIsAuthenticated(jwtAuthStore.isAuthenticated())
    })
    return () => { unsub1(); unsub2() }
  }, [])

  // Determine current user strictly from authenticated JWT session
  const currentUser: AppUserDto = useMemo(() => {
    if (session) {
      const found = state.users.find(u =>
        u.username === session.username || u.id === session.userId
      )
      if (found) return found
      return {
        id:           session.userId,
        username:     session.username,
        displayName:  session.displayName,
        email:        '',
        mobile:       '',
        userTypeId:   session.userTypeId ?? 2,
        userTypeName: session.userTypeName ?? 'STAFF',
        active:       true,
        departmentId: 0,
        departmentName: '',
        avatar:       (session.displayName || 'U').slice(0, 2).toUpperCase()
      }
    }
    return state.users.find(u => u.id === state.currentUserId) || state.users[0]
  }, [session, state.users, state.currentUserId])

  const userAssignment: UserRoleAssignModel | undefined = useMemo(() => {
    return state.roleAssignments.find(a => a.master.appUserId === currentUser?.id)
  }, [state.roleAssignments, currentUser?.id])

  const assignedRoles: UserRoleModel[] = useMemo(() => {
    if (!userAssignment) return []
    const roleIds = userAssignment.detailsList.filter(d => d.active !== false).map(d => d.userRoleId)
    return state.roleMasters.filter(r => roleIds.includes(r.userRoleMaster.id))
  }, [userAssignment, state.roleMasters])

  const permissionsMap = useMemo(() => {
    return authStore.getUserPermissions(currentUser?.id)
  }, [currentUser?.id, state.roleAssignments, state.roleMasters])

  // Strict DB RBAC permission check:
  // - Uses live role matrix from PostgreSQL once synced (or session.menuPermissions during initial hydration)
  // - Only bypasses for Super Admin (ROLE_ADMIN / userTypeId=0 / bootstrap admin without restricted roles)
  const can = useMemo(() => {
    const hasSuperAdminRole = assignedRoles.some(
      r => r.userRoleMaster.name === 'ROLE_ADMIN' || r.userRoleMaster.code === 'SUPER_ADMIN'
    )
    const isBootstrapAdmin =
      currentUser?.userTypeId === 0 ||
      hasSuperAdminRole ||
      (currentUser?.username === 'admin' && !userAssignment)

    const liveStoreSynced = state.roleMasters.length > 0 && state.roleAssignments.length > 0

    const checkPerm = (menuUrl: string, action: 'view' | 'insert' | 'edit' | 'delete' | 'approve') => {
      if (isBootstrapAdmin) {
        return true
      }
      if (liveStoreSynced) {
        return authStore.hasPermission(menuUrl, action, currentUser?.id)
      }
      if (action === 'view' && Array.isArray(session?.menuPermissions)) {
        return session.menuPermissions.includes(menuUrl)
      }
      return false
    }
    return {
      view:    (menuUrl: string) => checkPerm(menuUrl, 'view'),
      insert:  (menuUrl: string) => checkPerm(menuUrl, 'insert'),
      edit:    (menuUrl: string) => checkPerm(menuUrl, 'edit'),
      delete:  (menuUrl: string) => checkPerm(menuUrl, 'delete'),
      approve: (menuUrl: string) => checkPerm(menuUrl, 'approve'),
    }
  }, [currentUser?.id, currentUser?.userTypeId, currentUser?.username, assignedRoles, userAssignment, session, state.roleAssignments, state.roleMasters])

  const login = useCallback((res: AuthResponseModel) => {
    jwtAuthStore.login(res)
  }, [])

  const logout = useCallback(() => {
    jwtAuthStore.logout()
    navigate('/login', { replace: true })
  }, [navigate])

  return {
    isAuthenticated,
    session,
    currentUser,
    users:            state.users,
    roleMasters:      state.roleMasters,
    roleAssignments:  state.roleAssignments,
    systemMenuItems:  state.menuItems?.length ? state.menuItems : SYSTEM_MENU_ITEMS,
    syncFromBackend:  authStore.syncFromBackend,
    assignedRoles,
    permissionsMap,
    can,
    login,
    logout,
    switchUser:       authStore.setCurrentUser,
    saveUser:         authStore.saveUser,
    updateUser:       authStore.updateUser,
    deleteUser:       authStore.deleteUser,
    saveRole:         authStore.saveRole,
    updateRole:       authStore.updateRole,
    deleteRole:       authStore.deleteRole,
    saveRoleAssign:   authStore.saveRoleAssign,
    resetDefaults:    authStore.resetDefaults
  }
}
