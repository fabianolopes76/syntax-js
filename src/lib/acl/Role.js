/**
 * Role - Representa uma role (papel) no sistema
 *
 * Responsabilidades:
 * - Encapsular dados de uma role
 * - Gerenciar permissões da role
 */

import { Permission } from './Permission'

class Role {
  constructor(name, permissions = []) {
    this.name = name
    this.permissions = permissions.map(p =>
      p instanceof Permission ? p : Permission.fromString(p)
    )
  }

  /**
   * Verifica se a role tem permissão para um recurso/ação
   */
  can(resource, action = 'read') {
    return this.permissions.some(
      permission => permission.isFor(resource) && permission.allows(action)
    )
  }

  /**
   * Adiciona uma permissão à role
   */
  addPermission(permission) {
    if (!(permission instanceof Permission)) {
      permission = Permission.fromString(permission)
    }

    this.permissions.push(permission)
  }

  /**
   * Remove uma permissão da role
   */
  removePermission(resource) {
    this.permissions = this.permissions.filter(p => !p.isFor(resource))
  }

  /**
   * Verifica se tem uma permissão específica
   */
  hasPermission(resource) {
    return this.permissions.some(p => p.isFor(resource))
  }

  /**
   * Serializa para JSON
   */
  toJSON() {
    return {
      name: this.name,
      permissions: this.permissions.map(p => p.toJSON()),
    }
  }

  /**
   * Cria uma Role a partir de dados da API
   */
  static fromAPI(data) {
    const permissions = data.permissions || []
    return new Role(data.name, permissions)
  }

  /**
   * Roles predefinidas do sistema
   */
  static get ADMIN() {
    return new Role('admin', ['*:*'])
  }

  static get EDITOR() {
    return new Role('editor', ['docs.*:read,write', 'media:read,write'])
  }

  static get VIEWER() {
    return new Role('viewer', ['docs.*:read'])
  }

  static get GUEST() {
    return new Role('guest', [])
  }
}

export { Role }
