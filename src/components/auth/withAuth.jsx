/**
 * withAuth - HOC para proteger componentes
 *
 * Uso:
 * export default withAuth(MeuComponente, {
 *   requireRoles: ['admin'],
 *   redirectTo: '/login'
 * })
 */

import { ProtectedRoute } from './ProtectedRoute'

export function withAuth(Component, options = {}) {
  const {
    requireAuth = true,
    requireRoles = [],
    requirePermission = null,
    redirectTo = '/login',
  } = options

  return function AuthenticatedComponent(props) {
    return (
      <ProtectedRoute
        requireAuth={requireAuth}
        requireRoles={requireRoles}
        requirePermission={requirePermission}
        redirectTo={redirectTo}
      >
        <Component {...props} />
      </ProtectedRoute>
    )
  }
}

/**
 * withRole - HOC para proteger por role
 */
export function withRole(Component, roles = []) {
  return withAuth(Component, {
    requireRoles: Array.isArray(roles) ? roles : [roles],
  })
}

/**
 * withPermission - HOC para proteger por permissão
 */
export function withPermission(Component, resource, action = 'read') {
  return withAuth(Component, {
    requirePermission: { resource, action },
  })
}
