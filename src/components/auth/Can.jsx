'use client'

/**
 * Can - Componente para renderização condicional baseada em permissões
 *
 * Uso:
 * <Can resource="docs.aqui" action="read">
 *   <p>Você pode ver este conteúdo</p>
 * </Can>
 */

import { useACL } from '@/contexts/ACLContext'

export function Can({
  resource,
  action = 'read',
  children,
  fallback = null,
  role = null,
}) {
  const { can, hasRole } = useACL()

  // Verifica role se fornecida
  if (role && !hasRole(role)) {
    return fallback
  }

  // Verifica permissão
  if (!can(resource, action)) {
    return fallback
  }

  return children
}

/**
 * Cannot - Componente inverso (renderiza se NÃO tiver permissão)
 */
export function Cannot({ resource, action = 'read', children }) {
  const { cannot } = useACL()

  if (!cannot(resource, action)) {
    return null
  }

  return children
}
