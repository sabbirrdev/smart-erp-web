import { lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { EnterpriseShell } from '../core/layout/EnterpriseShell'
import { DefaultRedirect, RequireAuth, RequirePerm } from '../core/auth/RouteGuards'

// Auth
import LoginPage from '../modules/auth/LoginPage'

// Enterprise Modules
import CeoDashboard from '../modules/ceo/CeoDashboard'
import MarketingModule from '../modules/marketing/MarketingModule'
import DesignModule from '../modules/design/DesignModule'
import DevelopmentModule from '../modules/development/DevelopmentModule'
import ProductionModule from '../modules/production/ProductionModule'
import LogisticsModule from '../modules/logistics/LogisticsModule'
import FinanceModule from '../modules/finance/FinanceModule'
import UserManagement from '../modules/admin/pages/UserManagement'
import RoleMasterManagement from '../modules/admin/pages/RoleMasterManagement'
import RoleAssignManagement from '../modules/admin/pages/RoleAssignManagement'
import MasterDataManagement from '../modules/admin/pages/MasterDataManagement'
import AdminSetup from '../modules/admin/pages/AdminSetup'
import AuditTrail from '../modules/admin/pages/AuditTrail'
import FixedAssetModule from '../modules/assets/FixedAssetModule'
import InventoryModule from '../modules/inventory/InventoryModule'
import ProcurementModule from '../modules/procurement/ProcurementModule'
import WorkflowApprovalInbox from '../modules/workflow/WorkflowApprovalInbox'

// HRM & Task Pages
import EmployeesPage from '../modules/hrm/pages/employees/Employees'
import AttendancePage from '../modules/hrm/pages/attendance/Attendance'
import LeavePage from '../modules/hrm/pages/leave/Leave'
import LeaveSetupPage from '../modules/hrm/pages/leave/LeaveSetup'
import PayrollPage from '../modules/hrm/pages/payroll/Payroll'
import PayrollSetupPage from '../modules/hrm/pages/payroll/PayrollSetup'
import TasksPage from '../modules/task-management/pages/tasks/Tasks'

const DepartmentWorkspace = lazy(() => import('../modules/workspace/DepartmentWorkspace'))
const TaskKanbanBoard = lazy(() => import('../modules/task-management/pages/tasks/TaskKanbanBoard'))
const TaskCalendarView = lazy(() => import('../modules/task-management/pages/tasks/TaskCalendarView'))
const CurrencyManagement = lazy(() => import('../modules/admin/pages/currency'))
const AdminDashboard = lazy(() => import('../modules/admin/pages/AdminDashboard'))

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route
        path="/*"
        element={
          <RequireAuth>
            <EnterpriseShell>
              <Routes>
                <Route path="/" element={<DefaultRedirect />} />

                {/* CEO & Operations */}
                <Route path="/dashboard" element={<RequirePerm perm="/dashboard"><CeoDashboard /></RequirePerm>} />
                <Route path="/operations" element={<Navigate to="/dashboard" replace />} />

                {/* Commercial */}
                <Route path="/marketing" element={<RequirePerm perm="/marketing"><MarketingModule /></RequirePerm>} />

                {/* Design & Development */}
                <Route path="/design" element={<RequirePerm perm="/design"><DesignModule /></RequirePerm>} />
                <Route path="/development" element={<RequirePerm perm="/development"><DevelopmentModule /></RequirePerm>} />

                {/* Manufacturing & Supply Chain */}
                <Route path="/production" element={<RequirePerm perm="/production"><ProductionModule /></RequirePerm>} />
                <Route path="/inventory" element={<RequirePerm perm="/inventory"><InventoryModule /></RequirePerm>} />
                <Route path="/procurement" element={<RequirePerm perm="/procurement"><ProcurementModule /></RequirePerm>} />
                <Route path="/logistics" element={<RequirePerm perm="/logistics"><LogisticsModule /></RequirePerm>} />

                {/* Finance, Fixed Assets & Workflow */}
                <Route path="/finance" element={<RequirePerm perm="/finance/payments"><FinanceModule /></RequirePerm>} />
                <Route path="/finance/invoices" element={<RequirePerm perm="/finance/payments"><FinanceModule /></RequirePerm>} />
                <Route path="/finance/payments" element={<RequirePerm perm="/finance/payments"><FinanceModule /></RequirePerm>} />
                <Route path="/assets" element={<RequirePerm perm="/assets"><FixedAssetModule /></RequirePerm>} />
                <Route path="/workflow" element={<RequirePerm perm="/workflow"><WorkflowApprovalInbox /></RequirePerm>} />

                {/* HRM */}
                <Route path="/hrm" element={<Navigate to="/hrm/employees" replace />} />
                <Route path="/hrm/employees" element={<RequirePerm perm="/hrm/employees"><EmployeesPage /></RequirePerm>} />
                <Route path="/hrm/attendance" element={<RequirePerm perm="/hrm/attendance"><AttendancePage /></RequirePerm>} />
                <Route path="/hrm/leave" element={<RequirePerm perm="/hrm/leave"><LeavePage /></RequirePerm>} />
                <Route path="/hrm/leave-setup" element={<RequirePerm perm="/hrm/leave-setup"><LeaveSetupPage /></RequirePerm>} />
                <Route path="/hrm/payroll" element={<RequirePerm perm="/hrm/payroll"><PayrollPage /></RequirePerm>} />
                <Route path="/hrm/payroll-setup" element={<RequirePerm perm="/hrm/payroll-setup"><PayrollSetupPage /></RequirePerm>} />
                <Route path="/hrm/acknowledgements" element={<Navigate to="/hrm/employees" replace />} />

                {/* Workspace & Tasks */}
                <Route path="/workspace" element={<RequirePerm perm="/tasks"><DepartmentWorkspace /></RequirePerm>} />
                <Route path="/tasks" element={<RequirePerm perm="/tasks"><TasksPage /></RequirePerm>} />
                <Route path="/tasks/kanban" element={<RequirePerm perm="/tasks"><TaskKanbanBoard /></RequirePerm>} />
                <Route path="/tasks/calendar" element={<RequirePerm perm="/tasks"><TaskCalendarView /></RequirePerm>} />

                {/* System Administration */}
                <Route path="/admin/dashboard" element={<RequirePerm perm="/admin/users"><AdminDashboard /></RequirePerm>} />
                <Route path="/admin/setup" element={<Navigate to="/admin/setup/organization" replace />} />
                <Route path="/admin/setup/organization" element={<RequirePerm perm="/admin/setup/organization"><AdminSetup section="organization" /></RequirePerm>} />
                <Route path="/admin/setup/attendance-policies" element={<RequirePerm perm="/admin/setup/attendance-policies"><AdminSetup section="attendance" /></RequirePerm>} />
                <Route path="/admin/setup/holidays" element={<RequirePerm perm="/admin/setup/holidays"><AdminSetup section="holidays" /></RequirePerm>} />
                <Route path="/admin/setup/leave-policies" element={<Navigate to="/hrm/leave-setup" replace />} />
                <Route path="/admin/setup/salary" element={<Navigate to="/hrm/payroll-setup" replace />} />
                <Route path="/admin/master-data" element={<RequirePerm perm="/admin/master-data"><MasterDataManagement /></RequirePerm>} />
                <Route path="/admin/currencies" element={<RequirePerm perm="/admin/currencies"><CurrencyManagement /></RequirePerm>} />
                <Route path="/admin/users" element={<RequirePerm perm="/admin/users"><UserManagement /></RequirePerm>} />
                <Route path="/admin/roles" element={<RequirePerm perm="/admin/roles"><RoleMasterManagement /></RequirePerm>} />
                <Route path="/admin/role-assign" element={<RequirePerm perm="/admin/role-assign"><RoleAssignManagement /></RequirePerm>} />
                <Route path="/admin/audit" element={<RequirePerm perm="/admin/audit"><AuditTrail /></RequirePerm>} />
                <Route path="/settings/roles" element={<Navigate to="/admin/roles" replace />} />

                {/* Fallback */}
                <Route path="*" element={<DefaultRedirect />} />
              </Routes>
            </EnterpriseShell>
          </RequireAuth>
        }
      />
    </Routes>
  )
}
