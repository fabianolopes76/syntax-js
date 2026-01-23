/**
 * Permission - Representa uma permissão no sistema
 *
 * Responsabilidades:
 * - Encapsular dados de uma permissão
 * - Validar formato de permissões
 */

class Permission {
  constructor(resource, actions = []) {
    this.resource = resource
    this.actions = Array.isArray(actions) ? actions : [actions]
  }

  /**
   * Verifica se a permissão permite uma ação específica
   */
  allows(action) {
    return this.actions.includes('*') || this.actions.includes(action)
  }

  /**
   * Verifica se a permissão é para um recurso específico
   */
  isFor(resource) {
    // Suporta wildcard (docs.* permite docs.aqui, docs.outro, etc)
    if (this.resource.endsWith('.*')) {
      const prefix = this.resource.slice(0, -2)
      return resource.startsWith(prefix)
    }

    return this.resource === resource
  }

  /**
   * Cria uma permissão a partir de string
   * Ex: "docs.aqui:read,write" -> Permission { resource: "docs.aqui", actions: ["read", "write"] }
   */
  static fromString(permissionString) {
    const [resource, actionsStr] = permissionString.split(':')
    const actions = actionsStr ? actionsStr.split(',') : ['read']

    return new Permission(resource, actions)
  }

  /**
   * Converte para string
   */
  toString() {
    return `${this.resource}:${this.actions.join(',')}`
  }

  /**
   * Serializa para JSON
   */
  toJSON() {
    return {
      resource: this.resource,
      actions: this.actions,
    }
  }
}

export { Permission }
