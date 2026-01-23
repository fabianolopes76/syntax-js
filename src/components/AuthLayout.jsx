'use client'

/**
 * AuthLayout - Layout para páginas de autenticação (login, 403, etc)
 * Layout simples sem navegação de documentação
 */

import Link from 'next/link'
import { Logo } from '@/components/Logo'
import { ThemeSelector } from '@/components/ThemeSelector'

export function AuthLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col">
      {/* Header simples */}
      <header className="sticky top-0 z-50 flex items-center justify-between border-b border-slate-900/10 bg-white px-4 py-5 dark:border-slate-50/[0.06] dark:bg-slate-900">
        <Link href="/" className="flex items-center gap-2">
          <Logo className="h-9 w-auto fill-slate-700 dark:fill-sky-100" />
        </Link>
        <ThemeSelector />
      </header>

      {/* Conteúdo principal */}
      <main className="flex flex-1 items-center justify-center">
        {children}
      </main>

      {/* Footer opcional */}
      <footer className="border-t border-slate-900/10 py-4 text-center text-sm text-slate-600 dark:border-slate-50/[0.06] dark:text-slate-400">
        <p>© 2026 Sistema de Documentação</p>
      </footer>
    </div>
  )
}
