/**
 * Next.js Middleware - Proteção de rotas no servidor
 *
 * Este middleware executa no Edge Runtime e faz validações básicas.
 * A proteção principal é feita nos layouts client-side para melhor UX.
 */

import { NextResponse } from 'next/server'

// Rotas públicas (não requerem autenticação)
const PUBLIC_ROUTES = ['/login', '/register', '/forgot-password', '/403']

// Rotas de autenticação (redireciona se já autenticado)
const AUTH_ROUTES = ['/login', '/register']

export function middleware(request) {
  const { pathname } = request.nextUrl

  // Obtém o token dos cookies ou headers
  const token = request.cookies.get('auth_token')?.value
  const isAuthenticated = !!token

  // Redireciona usuários autenticados para longe de páginas de auth
  if (isAuthenticated && AUTH_ROUTES.includes(pathname)) {
    return NextResponse.redirect(new URL('/', request.url))
  }

  // Permite rotas públicas
  if (PUBLIC_ROUTES.includes(pathname)) {
    return NextResponse.next()
  }

  // Para outras rotas (/, /docs/*), a proteção é feita nos layouts client-side
  // Isso permite melhor UX com loading states e verificação de permissões
  return NextResponse.next()
}

// Configura em quais rotas o middleware deve executar
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public files (images, etc)
     */
    '/((?!api|_next/static|_next/image|favicon.ico|.*\\..*|videos).*)',
  ],
}
