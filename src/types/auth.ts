// Backend-aligned authentication and authorization types
// Strictly matching Spring Boot: AppUser, UserRoleMaster, UserRoleDetails, UserRoleAssignMaster, UserRoleAssignDetails, MenuItem

export interface MenuItemDto {
  id: number
  name: string
  code: string
  menuUrl: string
  menuIcon: string
  menuType: number
  menuTypeName: string
  serialNo: number
  view: boolean
  insert: boolean
  update: boolean
  delete: boolean
  approve?: boolean
}

export interface AppUserDto {
  id: number
  username: string
  displayName: string
  email: string
  mobile: string
  userTypeId: number // 0: DEV, 1: ADMIN, 2: STAFF, 3: CLIENT
  userTypeName: string
  password?: string
  passwordPolicyId?: number
  passwordPolicyName?: string
  active: boolean
  departmentId?: number
  departmentName?: string
  avatar?: string
}

export interface UserRoleMasterDto {
  id: number
  name: string
  code?: string
  devCode?: number
  active: boolean
}

export interface UserRoleDetailsDto {
  id?: number
  masterId?: number
  menuItemId: number
  menuItemName: string
  menuItemUrl?: string
  view: boolean
  insert: boolean
  edit: boolean
  delete: boolean
  approve: boolean
  active?: boolean
}

export interface UserRoleModel {
  userRoleMaster: UserRoleMasterDto
  userRoleDetailsList: UserRoleDetailsDto[]
}

export interface UserRoleAssignMasterDto {
  id: number
  appUserId: number
  appUserName: string
  active: boolean
}

export interface UserRoleAssignDetailsDto {
  id?: number
  masterId?: number
  userRoleId: number
  userRoleName: string
  active?: boolean
}

export interface UserRoleAssignModel {
  master: UserRoleAssignMasterDto
  detailsList: UserRoleAssignDetailsDto[]
}

export interface AuthResponseModel {
  token?: string
  accessToken?: string
  userId?: number
  username?: string
  userTypeId?: number
  userTypeName?: string
  displayName?: string
  loginTime?: number
  expiration?: number
  menuPermissions?: string[]
}
