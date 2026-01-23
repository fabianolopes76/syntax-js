'use client'

/**
 * ProtectedRoute - Componente para proteger rotas
 *
 * Responsabilidades:
 * - Verificar autenticação
 * - Verificar permissões
 * - Redirecionar se necessário
 */

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthACL } from '@/contexts/ACLContext'

export function ProtectedRoute({
  children,
  requireAuth = true,
  requireRoles = [],
  requirePermission = null,
  fallback = null,
  redirectTo = '/login',
}) {
  const router = useRouter()
  const { isAuthenticated, loading, hasAnyRole, can } = useAuthACL()

  useEffect(() => {
    if (loading) return

    // Verifica autenticação
    if (requireAuth && !isAuthenticated) {
      router.push(redirectTo)
      return
    }

    // Verifica roles
    if (requireRoles.length > 0 && !hasAnyRole(requireRoles)) {
      router.push('/403') // Página de acesso negado
      return
    }

    // Verifica permissão específica
    if (requirePermission) {
      const { resource, action = 'read' } = requirePermission
      if (!can(resource, action)) {
        router.push('/403')
        return
      }
    }
  }, [
    loading,
    isAuthenticated,
    requireAuth,
    requireRoles,
    requirePermission,
    router,
    redirectTo,
    hasAnyRole,
    can,
  ])

  // Mostra loading enquanto verifica
  if (loading) {
    return fallback || <div>Carregando...</div>
  }

  // Não mostra nada enquanto redireciona
  if (requireAuth && !isAuthenticated) {
    return null
  }

  // Verifica roles
  if (requireRoles.length > 0 && !hasAnyRole(requireRoles)) {
    return null
  }

  // Verifica permissão
  if (requirePermission) {
    const { resource, action = 'read' } = requirePermission
    if (!can(resource, action)) {
      return null
    }
  }

  return children
}
