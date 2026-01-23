/**
 * ACLService - Serviço de controle de acesso
 *
 * Responsabilidades:
 * - Verificar permissões do usuário
 * - Validar acesso a recursos
 * - Gerenciar roles e permissões
 */

import { HttpClient } from './httpClient'

class ACLService {
  constructor(httpClient) {
    this.httpClient = httpClient
    this.permissionsCache = null
    this.cacheExpiry = null
    this.cacheDuration = 5 * 60 * 1000 // 5 minutos
  }

  /**
   * Busca permissões do usuário autenticado
   * @param {boolean} forceRefresh - Força atualização do cache
   * @returns {Promise<Object>}
   */
  async getUserPermissions(forceRefresh = false) {
    const now = Date.now()

    // Retorna do cache se ainda válido
    if (
      !forceRefresh &&
      this.permissionsCache &&
      this.cacheExpiry &&
      now < this.cacheExpiry
    ) {
      return this.permissionsCache
    }

    try {
      const response = await this.httpClient.get('/acl/permissions')

      this.permissionsCache = response.permissions
      this.cacheExpiry = now + this.cacheDuration

      return this.permissionsCache
    } catch (error) {
      throw error
    }
  }

  /**
   * Verifica se o usuário pode acessar um recurso
   * @param {string} resource - Nome do recurso (ex: 'docs.aqui')
   * @param {string} action - Ação a ser realizada (ex: 'read', 'write')
   * @returns {Promise<boolean>}
   */
  async can(resource, action = 'read') {
    try {
      const permissions = await this.getUserPermissions()
      return this.checkPermission(permissions, resource, action)
    } catch (error) {
      console.error('Erro ao verificar permissão:', error)
      return false
    }
  }

  /**
   * Verifica se o usuário pode acessar múltiplos recursos
   * @param {Array<{resource: string, action: string}>} checks
   * @returns {Promise<Object>}
   */
  async canMultiple(checks) {
    try {
      const permissions = await this.getUserPermissions()
      const results = {}

      for (const check of checks) {
        const key = `${check.resource}.${check.action}`
        results[key] = this.checkPermission(
          permissions,
          check.resource,
          check.action
        )
      }

      return results
    } catch (error) {
      console.error('Erro ao verificar permissões múltiplas:', error)
      return {}
    }
  }

  /**
   * Verifica se o usuário tem uma role específica
   * @param {string} role
   * @returns {Promise<boolean>}
   */
  async hasRole(role) {
    try {
      const permissions = await this.getUserPermissions()
      return permissions.roles?.includes(role) || false
    } catch (error) {
      console.error('Erro ao verificar role:', error)
      return false
    }
  }

  /**
   * Verifica se o usuário tem alguma das roles especificadas
   * @param {string[]} roles
   * @returns {Promise<boolean>}
   */
  async hasAnyRole(roles) {
    try {
      const permissions = await this.getUserPermissions()
      return roles.some(role => permissions.roles?.includes(role)) || false
    } catch (error) {
      console.error('Erro ao verificar roles:', error)
      return false
    }
  }

  /**
   * Verifica permissão no objeto de permissões
   * @private
   */
  checkPermission(permissions, resource, action) {
    if (!permissions) return false

    // Se o usuário é admin, tem acesso total
    if (permissions.roles?.includes('admin')) return true

    // Verifica permissão específica
    const resourcePerms = permissions.resources?.[resource]
    if (!resourcePerms) return false

    // Se tem permissão '*', pode tudo
    if (resourcePerms.includes('*')) return true

    // Verifica se tem a ação específica
    return resourcePerms.includes(action)
  }

  /**
   * Obtém lista de recursos acessíveis pelo usuário
   * @param {string} action - Ação desejada
   * @returns {Promise<string[]>}
   */
  async getAccessibleResources(action = 'read') {
    try {
      const permissions = await this.getUserPermissions()

      if (!permissions.resources) return []

      return Object.keys(permissions.resources).filter(resource =>
        this.checkPermission(permissions, resource, action)
      )
    } catch (error) {
      console.error('Erro ao obter recursos acessíveis:', error)
      return []
    }
  }

  /**
   * Verifica acesso a um documento específico
   * @param {string} documentPath - Caminho do documento (ex: '/docs/aqui')
   * @returns {Promise<boolean>}
   */
  async canAccessDocument(documentPath) {
    // Remove '/docs/' do path para obter o resource name
    const resource = documentPath.replace(/^\/docs\//, 'docs.')
    return await this.can(resource, 'read')
  }

  /**
   * Limpa o cache de permissões
   */
  clearCache() {
    this.permissionsCache = null
    this.cacheExpiry = null
  }

  /**
   * Solicita acesso a um recurso (para workflow de aprovação)
   * @param {string} resource
   * @param {string} reason
   */
  async requestAccess(resource, reason) {
    try {
      return await this.httpClient.post('/acl/access-requests', {
        resource,
        reason,
      })
    } catch (error) {
      throw error
    }
  }
}

export { ACLService }
