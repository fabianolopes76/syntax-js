/**
 * HttpClient - Cliente HTTP para comunicação com a API Laravel
 *
 * Responsabilidades:
 * - Gerenciar requisições HTTP
 * - Incluir token de autenticação
 * - Tratar erros de forma consistente
 */

class HttpClient {
  constructor(baseURL, tokenKey = 'auth_token') {
    this.baseURL = baseURL
    this.tokenKey = tokenKey
    this.defaultHeaders = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    }
  }

  /**
   * Obtém o token de autenticação do storage
   * @private
   */
  getToken() {
    if (typeof window === 'undefined') return null
    return localStorage.getItem(this.tokenKey)
  }

  /**
   * Salva o token de autenticação no storage
   * @param {string} token
   */
  setToken(token) {
    if (typeof window === 'undefined') return
    localStorage.setItem(this.tokenKey, token)
  }

  /**
   * Remove o token de autenticação do storage
   */
  removeToken() {
    if (typeof window === 'undefined') return
    localStorage.removeItem(this.tokenKey)
  }

  /**
   * Prepara os headers da requisição
   * @private
   */
  prepareHeaders(customHeaders = {}) {
    const headers = { ...this.defaultHeaders, ...customHeaders }
    const token = this.getToken()

    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    return headers
  }

  /**
   * Trata erros de requisição
   * @private
   */
  async handleResponse(response) {
    if (!response.ok) {
      const error = await response.json().catch(() => ({
        message: 'Erro na comunicação com o servidor'
      }))

      throw new HttpError(
        error.message || 'Erro desconhecido',
        response.status,
        error
      )
    }

    return response.json()
  }

  /**
   * Realiza requisição GET
   */
  async get(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`
    const headers = this.prepareHeaders(options.headers)

    const response = await fetch(url, {
      method: 'GET',
      headers,
      ...options,
    })

    return this.handleResponse(response)
  }

  /**
   * Realiza requisição POST
   */
  async post(endpoint, data = null, options = {}) {
    const url = `${this.baseURL}${endpoint}`
    const headers = this.prepareHeaders(options.headers)

    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: data ? JSON.stringify(data) : null,
      ...options,
    })

    return this.handleResponse(response)
  }

  /**
   * Realiza requisição PUT
   */
  async put(endpoint, data = null, options = {}) {
    const url = `${this.baseURL}${endpoint}`
    const headers = this.prepareHeaders(options.headers)

    const response = await fetch(url, {
      method: 'PUT',
      headers,
      body: data ? JSON.stringify(data) : null,
      ...options,
    })

    return this.handleResponse(response)
  }

  /**
   * Realiza requisição DELETE
   */
  async delete(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`
    const headers = this.prepareHeaders(options.headers)

    const response = await fetch(url, {
      method: 'DELETE',
      headers,
      ...options,
    })

    return this.handleResponse(response)
  }
}

/**
 * Classe de erro HTTP personalizada
 */
class HttpError extends Error {
  constructor(message, statusCode, data = null) {
    super(message)
    this.name = 'HttpError'
    this.statusCode = statusCode
    this.data = data
  }

  isUnauthorized() {
    return this.statusCode === 401
  }

  isForbidden() {
    return this.statusCode === 403
  }

  isNotFound() {
    return this.statusCode === 404
  }

  isServerError() {
    return this.statusCode >= 500
  }
}

export { HttpClient, HttpError }
