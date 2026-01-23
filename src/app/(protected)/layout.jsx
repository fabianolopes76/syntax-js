'use client'

/**
 * Layout para páginas protegidas (que exigem autenticação)
 * Inclui o Layout completo com navegação
 */

import { useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { Layout } from '@/components/Layout'

export default function ProtectedLayout({ children }) {
  const { isAuthenticated, loading } = useAuth()
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.push('/login?redirect=' + encodeURIComponent(pathname))
    }
  }, [isAuthenticated, loading, router, pathname])

  // Mostra loading enquanto verifica autenticação
  if (loading) {
    return (
      <Layout>
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-center">
            <div className="mb-4 inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-sky-600 border-r-transparent"></div>
            <p className="text-slate-600 dark:text-slate-400">
              Verificando autenticação...
            </p>
          </div>
        </div>
      </Layout>
    )
  }

  // Não mostra nada se não autenticado (vai redirecionar)
  if (!isAuthenticated) {
    return null
  }

  // Renderiza com layout completo
  return <Layout>{children}</Layout>
}
