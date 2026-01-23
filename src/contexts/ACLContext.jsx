'use client'

/**
 * ACLContext - Contexto de controle de acesso React
 *
 * Responsabilidades:
 * - Gerenciar permissões do usuário
 * - Fornecer métodos de verificação de acesso
 * - Sincronizar com AuthContext
 */

import { createContext, useContext, useState, useEffect } from 'react'
import { useAuth } from './AuthContext'
import { aclService } from '@/lib/api'
import { AccessControl } from '@/lib/acl'

const ACLContext = createContext(null)

export function ACLProvider({ children }) {
  const { user, isAuthenticated } = useAuth()
  const [accessControl, setAccessControl] = useState(new AccessControl())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Carrega permissões quando o usuário muda
  useEffect(() => {
    if (isAuthenticated && user) {
      loadPermissions()
    } else {
      setAccessControl(new AccessControl())
      setLoading(false)
    }
  }, [user, isAuthenticated])

  /**
   * Carrega permissões do usuário
   */
  const loadPermissions = async () => {
    try {
      setLoading(true)
      setError(null)

      const permissions = await aclService.getUserPermissions()

      const ac = new AccessControl(
        user,
        permissions.roles || [],
        permissions.permissions || []
      )

      setAccessControl(ac)
    } catch (err) {
      console.error('Erro ao carregar permissões:', err)
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  /**
   * Verifica se pode acessar um recurso
   */
  const can = (resource, action = 'read') => {
    return accessControl.can(resource, action)
  }

  /**
   * Verifica se NÃO pode acessar
   */
  const cannot = (resource, action = 'read') => {
    return accessControl.cannot(resource, action)
  }

  /**
   * Verifica se tem uma role
   */
  const hasRole = (role) => {
    return accessControl.hasRole(role)
  }

  /**
   * Verifica se tem alguma das roles
   */
  const hasAnyRole = (roles) => {
    return accessControl.hasAnyRole(roles)
  }

  /**
   * Verifica acesso a documento
   */
  const canAccessDocument = async (documentPath) => {
    return await aclService.canAccessDocument(documentPath)
  }

  /**
   * Atualiza permissões (força refresh)
   */
  const refreshPermissions = async () => {
    if (isAuthenticated) {
      await loadPermissions()
    }
  }

  /**
   * Solicita acesso a um recurso
   */
  const requestAccess = async (resource, reason) => {
    try {
      return await aclService.requestAccess(resource, reason)
    } catch (err) {
      setError(err.message)
      throw err
    }
  }

  const value = {
    accessControl,
    loading,
    error,
    can,
    cannot,
    hasRole,
    hasAnyRole,
    canAccessDocument,
    refreshPermissions,
    requestAccess,
  }

  return <ACLContext.Provider value={value}>{children}</ACLContext.Provider>
}

/**
 * Hook para usar o contexto de ACL
 */
export function useACL() {
  const context = useContext(ACLContext)

  if (!context) {
    throw new Error('useACL deve ser usado dentro de um ACLProvider')
  }

  return context
}

/**
 * Hook combinado de autenticação e ACL
 */
export function useAuthACL() {
  const auth = useAuth()
  const acl = useACL()

  return {
    ...auth,
    ...acl,
  }
}
