'use client'

/**
 * AuthContext - Contexto de autenticação React
 *
 * Responsabilidades:
 * - Gerenciar estado de autenticação global
 * - Fornecer métodos de login/logout
 * - Prover dados do usuário autenticado
 */

import { createContext, useContext, useState, useEffect } from 'react'
import { authService } from '@/lib/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Verifica autenticação ao montar o componente
  useEffect(() => {
    checkAuth()
  }, [])

  /**
   * Verifica se há usuário autenticado
   */
  const checkAuth = async () => {
    try {
      setLoading(true)

      if (authService.isAuthenticated()) {
        const isValid = await authService.validateToken()

        if (isValid) {
          const userData = authService.getUser()
          setUser(userData)
        } else {
          setUser(null)
        }
      }
    } catch (err) {
      console.error('Erro ao verificar autenticação:', err)
      setError(err.message)
      setUser(null)
    } finally {
      setLoading(false)
    }
  }

  /**
   * Realiza login
   */
  const login = async (email, password) => {
    try {
      setLoading(true)
      setError(null)

      const response = await authService.login(email, password)
      setUser(response.user)

      return response
    } catch (err) {
      setError(err.message)
      throw err
    } finally {
      setLoading(false)
    }
  }

  /**
   * Realiza logout
   */
  const logout = async () => {
    try {
      setLoading(true)
      await authService.logout()
      setUser(null)
    } catch (err) {
      console.error('Erro ao fazer logout:', err)
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  /**
   * Registra novo usuário
   */
  const register = async (userData) => {
    try {
      setLoading(true)
      setError(null)

      const response = await authService.register(userData)
      setUser(response.user)

      return response
    } catch (err) {
      setError(err.message)
      throw err
    } finally {
      setLoading(false)
    }
  }

  /**
   * Atualiza dados do usuário
   */
  const updateUser = (userData) => {
    setUser(userData)
    authService.setUser(userData)
  }

  /**
   * Limpa erro
   */
  const clearError = () => {
    setError(null)
  }

  const value = {
    user,
    loading,
    error,
    isAuthenticated: !!user,
    login,
    logout,
    register,
    updateUser,
    clearError,
    checkAuth,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

/**
 * Hook para usar o contexto de autenticação
 */
export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth deve ser usado dentro de um AuthProvider')
  }

  return context
}
