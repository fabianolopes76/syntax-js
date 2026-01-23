'use client'

import { useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { LoginForm } from '@/components/auth'
import { AuthLayout } from '@/components/AuthLayout'

export default function LoginPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { isAuthenticated } = useAuth()

  const redirectTo = searchParams.get('redirect') || '/'

  useEffect(() => {
    if (isAuthenticated) {
      router.push(redirectTo)
    }
  }, [isAuthenticated, router, redirectTo])

  if (isAuthenticated) {
    return null
  }

  return (
    <AuthLayout>
      <div className="w-full max-w-md space-y-8 px-4">
        <div>
          <h2 className="mt-6 text-center text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
            Acesse sua conta
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600 dark:text-gray-400">
            Entre para acessar a documentação
          </p>
        </div>

        <div className="mt-8 rounded-lg bg-white p-8 shadow dark:bg-slate-800">
          <LoginForm redirectTo={redirectTo} />
        </div>

        <div className="text-center">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Não tem uma conta?{' '}
            <a
              href="/register"
              className="font-medium text-sky-600 hover:text-sky-500 dark:text-sky-400"
            >
              Registre-se
            </a>
          </p>
        </div>
      </div>
    </AuthLayout>
  )
}
