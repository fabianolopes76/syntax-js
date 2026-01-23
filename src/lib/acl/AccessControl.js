/**
 * AccessControl - Gerenciador central de controle de acesso
 *
 * Responsabilidades:
 * - Centralizar lógica de verificação de permissões
 * - Gerenciar roles do usuário
 * - Fornecer interface fluente para verificações
 */

import { Role } from './Role'
import { Permission } from './Permission'

class AccessControl {
  constructor(user = null, roles = [], permissions = []) {
    this.user = user
    this.roles = roles.map(r => (r instanceof Role ? r : Role.fromAPI(r)))
    this.permissions = permissions.map(p =>
      p instanceof Permission ? p : Permission.fromString(p)
    )
  }

  /**
   * Define o usuário atual
   */
  setUser(user) {
    this.user = user
    return this
  }

  /**
   * Define as roles do usuário
   */
  setRoles(roles) {
    this.roles = roles.map(r => (r instanceof Role ? r : Role.fromAPI(r)))
    return this
  }

  /**
   * Define as permissões diretas do usuário
   */
  setPermissions(permissions) {
    this.permissions = permissions.map(p =>
      p instanceof Permission ? p : Permission.fromString(p)
    )
    return this
  }

  /**
   * Verifica se o usuário está autenticado
   */
  isAuthenticated() {
    return !!this.user
  }

  /**
   * Verifica se o usuário tem uma role específica
   */
  hasRole(roleName) {
    return this.roles.some(role => role.name === roleName)
  }

  /**
   * Verifica se o usuário tem alguma das roles especificadas
   */
  hasAnyRole(roleNames) {
    return roleNames.some(roleName => this.hasRole(roleName))
  }

  /**
   * Verifica se o usuário tem todas as roles especificadas
   */
  hasAllRoles(roleNames) {
    return roleNames.every(roleName => this.hasRole(roleName))
  }

  /**
   * Verifica se o usuário pode acessar um recurso com uma ação
   */
  can(resource, action = 'read') {
    if (!this.isAuthenticated()) return false

    // Admin tem acesso total
    if (this.hasRole('admin')) return true

    // Verifica permissões diretas
    const hasDirectPermission = this.permissions.some(
      permission => permission.isFor(resource) && permission.allows(action)
    )

    if (hasDirectPermission) return true

    // Verifica permissões das roles
    return this.roles.some(role => role.can(resource, action))
  }

  /**
   * Verifica se NÃO pode acessar
   */
  cannot(resource, action = 'read') {
    return !this.can(resource, action)
  }

  /**
   * Verifica múltiplas permissões de uma vez
   */
  canMultiple(checks) {
    const results = {}

    for (const check of checks) {
      const key = `${check.resource}.${check.action || 'read'}`
      results[key] = this.can(check.resource, check.action)
    }

    return results
  }

  /**
   * Filtra uma lista de recursos pelos quais o usuário tem permissão
   */
  filterAccessible(resources, action = 'read') {
    return resources.filter(resource => this.can(resource, action))
  }

  /**
   * Obtém todas as permissões do usuário (de roles + diretas)
   */
  getAllPermissions() {
    const allPermissions = [...this.permissions]

    this.roles.forEach(role => {
      allPermissions.push(...role.permissions)
    })

    return allPermissions
  }

  /**
   * Verifica se o usuário é proprietário de um recurso
   */
  isOwner(resource) {
    if (!this.user || !resource) return false
    return resource.userId === this.user.id || resource.ownerId === this.user.id
  }

  /**
   * Verifica permissão com regra de propriedade
   * Útil para recursos que só o dono pode editar
   */
  canWithOwnership(resource, resourceData, action = 'read') {
    // Admin sempre pode
    if (this.hasRole('admin')) return true

    // Se for ação de leitura, verifica permissão normal
    if (action === 'read') return this.can(resource, action)

    // Para ações de escrita, verifica se é dono ou tem permissão
    return this.isOwner(resourceData) || this.can(resource, action)
  }

  /**
   * Cria um AccessControl a partir de dados da API
   */
  static fromAPI(apiData) {
    return new AccessControl(
      apiData.user || null,
      apiData.roles || [],
      apiData.permissions || []
    )
  }

  /**
   * Serializa para JSON
   */
  toJSON() {
    return {
      user: this.user,
      roles: this.roles.map(r => r.toJSON()),
      permissions: this.permissions.map(p => p.toJSON()),
    }
  }
}

export { AccessControl }
