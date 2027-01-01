import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
import { useAuth } from '../../platform/useAuth'
import { jwtAuthStore } from '../../platform/jwtAuthStore'

export function DefaultRedirect() {
  const { can } = useAuth()
  if (can.view('/dashboard')) return <Navigate to="/dashboard" replace />
  if (can.view('/admin/users')) return <Navigate to="/admin/dashboard" replace />
  if (can.view('/marketing')) return <Navigate to="/marketing" replace />
  if (can.view('/design')) return <Navigate to="/design" replace />
  if (can.view('/development')) return <Navigate to="/development" replace />
  if (can.view('/production')) return <Navigate to="/production" replace />
  if (can.view('/logistics')) return <Navigate to="/logistics" replace />
  if (can.view('/finance/payments')) return <Navigate to="/finance" replace />
  if (can.view('/hrm/employees')) return <Navigate to="/hrm/employees" replace />
  if (can.view('/hrm/attendance')) return <Navigate to="/hrm/attendance" replace />
  if (can.view('/hrm/leave')) return <Navigate to="/hrm/leave" replace />
  if (can.view('/hrm/payroll')) return <Navigate to="/hrm/payroll" replace />
  if (can.view('/tasks')) return <Navigate to="/tasks" replace />
  return <Navigate to="/hrm/attendance" replace />
}

export function RequireAuth({ children }: { children: ReactNode }) {
  if (!jwtAuthStore.isAuthenticated()) {
    return <Navigate to="/login" replace />
  }
  return <>{children}</>
}

export function RequirePerm({ perm, children }: { perm: string; children: ReactNode }) {
  const { can } = useAuth()
  if (!can.view(perm)) {
    return (
      <div className="panel" style={{ padding: '2.5rem', textAlign: 'center', margin: '2rem auto', maxWidth: '480px' }}>
        <ShieldCheck size={32} style={{ color: 'var(--danger)', marginBottom: '10px' }} />
        <h3 style={{ margin: '0 0 6px', fontSize: '16px' }}>Unauthorized Access</h3>
        <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)' }}>
          You do not have permission to access <code>{perm}</code>. Contact your System Administrator.
        </p>
      </div>
    )
  }
  return <>{children}</>
}
