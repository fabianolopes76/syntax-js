/**
 * AuthService - Serviço de autenticação
 *
 * Responsabilidades:
 * - Realizar login/logout
 * - Gerenciar dados do usuário autenticado
 * - Validar token
 */

import { HttpClient } from './httpClient'

class AuthService {
  constructor(httpClient) {
    this.httpClient = httpClient
    this.userKey = 'auth_user'
  }

  /**
   * Realiza login do usuário
   * @param {string} email
   * @param {string} password
   * @returns {Promise<{user: Object, token: string}>}
   */
  async login(email, password) {
    try {
      const response = await this.httpClient.post('/auth/login', {
        email,
        password,
      })

      // Salva token e dados do usuário
      this.httpClient.setToken(response.token)
      this.setUser(response.user)

      return response
    } catch (error) {
      throw error
    }
  }

  /**
   * Realiza logout do usuário
   */
  async logout() {
    try {
      await this.httpClient.post('/auth/logout')
    } catch (error) {
      // Mesmo com erro, limpa os dados locais
      console.error('Erro ao fazer logout:', error)
    } finally {
      this.httpClient.removeToken()
      this.removeUser()
    }
  }

  /**
   * Verifica se o token ainda é válido
   */
  async validateToken() {
    try {
      const response = await this.httpClient.get('/auth/me')
      this.setUser(response.user)
      return true
    } catch (error) {
      if (error.isUnauthorized()) {
        this.httpClient.removeToken()
        this.removeUser()
        return false
      }
      throw error
    }
  }

  /**
   * Registra novo usuário
   */
  async register(userData) {
    try {
      const response = await this.httpClient.post('/auth/register', userData)

      this.httpClient.setToken(response.token)
      this.setUser(response.user)

      return response
    } catch (error) {
      throw error
    }
  }

  /**
   * Recupera senha
   */
  async forgotPassword(email) {
    return await this.httpClient.post('/auth/forgot-password', { email })
  }

  /**
   * Reseta senha
   */
  async resetPassword(token, password, passwordConfirmation) {
    return await this.httpClient.post('/auth/reset-password', {
      token,
      password,
      password_confirmation: passwordConfirmation,
    })
  }

  /**
   * Salva dados do usuário no storage
   * @private
   */
  setUser(user) {
    if (typeof window === 'undefined') return
    localStorage.setItem(this.userKey, JSON.stringify(user))
  }

  /**
   * Obtém dados do usuário do storage
   */
  getUser() {
    if (typeof window === 'undefined') return null

    const user = localStorage.getItem(this.userKey)
    return user ? JSON.parse(user) : null
  }

  /**
   * Remove dados do usuário do storage
   * @private
   */
  removeUser() {
    if (typeof window === 'undefined') return
    localStorage.removeItem(this.userKey)
  }

  /**
   * Verifica se há um usuário autenticado
   */
  isAuthenticated() {
    return !!this.httpClient.getToken()
  }
}

export { AuthService }
