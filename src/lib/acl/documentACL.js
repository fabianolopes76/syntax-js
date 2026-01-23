/**
 * DocumentACL - Sistema de ACL específico para documentos
 *
 * Responsabilidades:
 * - Mapear caminhos de documentos para recursos
 * - Verificar permissões de documentos
 * - Gerenciar metadados de ACL em documentos
 */

/**
 * Extrai o nome do recurso a partir do path do documento
 * Ex: '/docs/aqui' -> 'docs.aqui'
 */
export function pathToResource(path) {
  // Remove barra inicial
  const cleanPath = path.replace(/^\/+/, '')

  // Substitui barras por pontos
  return cleanPath.replace(/\//g, '.')
}

/**
 * Extrai metadados de ACL do frontmatter do documento
 */
export function extractACLMetadata(frontmatter) {
  if (!frontmatter) return null

  return {
    roles: frontmatter.acl_roles || frontmatter.roles || [],
    permissions: frontmatter.acl_permissions || frontmatter.permissions || [],
    public: frontmatter.public !== undefined ? frontmatter.public : false,
    requireAuth: frontmatter.require_auth !== undefined ? frontmatter.require_auth : true,
  }
}

/**
 * Verifica se um documento é público
 */
export function isPublicDocument(aclMetadata) {
  return aclMetadata?.public === true || aclMetadata?.requireAuth === false
}

/**
 * Filtra links de navegação baseado em permissões
 */
export async function filterNavigationByACL(navigation, accessControl) {
  if (!accessControl || !accessControl.isAuthenticated()) {
    // Se não autenticado, retorna apenas documentos públicos
    return filterPublicNavigation(navigation)
  }

  const filteredNavigation = []

  for (const section of navigation) {
    const filteredLinks = []

    for (const link of section.links) {
      const resource = pathToResource(link.href)

      // Admin vê tudo
      if (accessControl.hasRole('admin')) {
        filteredLinks.push(link)
        continue
      }

      // Verifica se tem permissão de leitura
      if (accessControl.can(resource, 'read')) {
        filteredLinks.push(link)
      }
    }

    // Só inclui a seção se tiver links visíveis
    if (filteredLinks.length > 0) {
      filteredNavigation.push({
        ...section,
        links: filteredLinks,
      })
    }
  }

  return filteredNavigation
}

/**
 * Filtra navegação para mostrar apenas documentos públicos
 * @private
 */
function filterPublicNavigation(navigation) {
  // Por padrão, retorna a home e páginas marcadas como públicas
  // Você pode customizar esta lógica
  return navigation.map(section => ({
    ...section,
    links: section.links.filter(link => {
      // Por padrão, apenas a home é pública
      return link.href === '/'
    }),
  }))
}

/**
 * Classe para gerenciar ACL de documentos
 */
export class DocumentACLManager {
  constructor(accessControl) {
    this.accessControl = accessControl
  }

  /**
   * Verifica se pode acessar um documento
   */
  async canAccessDocument(documentPath, aclMetadata = null) {
    // Se é público, permite acesso
    if (aclMetadata && isPublicDocument(aclMetadata)) {
      return true
    }

    // Se não está autenticado e documento não é público
    if (!this.accessControl.isAuthenticated()) {
      return false
    }

    const resource = pathToResource(documentPath)

    // Verifica permissão de leitura
    return this.accessControl.can(resource, 'read')
  }

  /**
   * Verifica se pode editar um documento
   */
  async canEditDocument(documentPath) {
    if (!this.accessControl.isAuthenticated()) {
      return false
    }

    const resource = pathToResource(documentPath)
    return this.accessControl.can(resource, 'write')
  }

  /**
   * Obtém nível de acesso ao documento
   */
  async getDocumentAccessLevel(documentPath, aclMetadata = null) {
    if (aclMetadata && isPublicDocument(aclMetadata)) {
      return 'public'
    }

    if (!this.accessControl.isAuthenticated()) {
      return 'none'
    }

    const resource = pathToResource(documentPath)

    if (this.accessControl.can(resource, 'write')) {
      return 'write'
    }

    if (this.accessControl.can(resource, 'read')) {
      return 'read'
    }

    return 'none'
  }

  /**
   * Filtra seções de um documento baseado em permissões
   * Útil para documentos com seções que requerem permissões diferentes
   */
  filterDocumentSections(sections, requiredPermissions = {}) {
    return sections.filter(section => {
      const sectionId = section.id
      const required = requiredPermissions[sectionId]

      if (!required) return true // Sem restrição

      if (required.role) {
        return this.accessControl.hasRole(required.role)
      }

      if (required.resource && required.action) {
        return this.accessControl.can(required.resource, required.action)
      }

      return true
    })
  }
}

/**
 * Estrutura recomendada de metadados ACL para documentos Markdoc
 *
 * ---
 * title: Meu Documento
 * acl_roles: ['admin', 'editor']
 * acl_permissions: ['docs.meu-documento:read']
 * public: false
 * require_auth: true
 * ---
 */
