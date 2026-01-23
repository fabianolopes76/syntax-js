/**
 * API Services - Ponto de entrada único para todos os serviços
 */

import { HttpClient } from './httpClient'
import { AuthService } from './authService'
import { ACLService } from './aclService'

// Configuração
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'
const API_PREFIX = process.env.NEXT_PUBLIC_API_PREFIX || '/api/v1'
const TOKEN_KEY = process.env.NEXT_PUBLIC_TOKEN_KEY || 'auth_token'

// Instância única do HttpClient
const httpClient = new HttpClient(`${API_URL}${API_PREFIX}`, TOKEN_KEY)

// Instâncias dos serviços
const authService = new AuthService(httpClient)
const aclService = new ACLService(httpClient)

export { httpClient, authService, aclService, HttpClient, AuthService, ACLService }
