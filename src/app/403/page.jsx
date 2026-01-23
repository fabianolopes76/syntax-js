'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AuthLayout } from '@/components/AuthLayout'

export default function ForbiddenPage() {
  const router = useRouter()

  return (
    <AuthLayout>
      <div className="text-center">
        <h1 className="text-9xl font-bold text-sky-600 dark:text-sky-400">
          403
        </h1>
        <h2 className="mt-4 text-3xl font-semibold text-gray-900 dark:text-white">
          Acesso Negado
        </h2>
        <p className="mt-4 text-lg text-gray-600 dark:text-gray-400">
          Você não tem permissão para acessar este recurso.
        </p>
        <div className="mt-8 flex flex-wrap gap-4 justify-center">
          <button
            onClick={() => router.back()}
            className="rounded-md bg-gray-200 px-6 py-3 text-gray-900 hover:bg-gray-300 dark:bg-slate-700 dark:text-white dark:hover:bg-slate-600"
          >
            Voltar
          </button>
          <Link
            href="/"
            className="rounded-md bg-sky-600 px-6 py-3 text-white hover:bg-sky-700"
          >
            Ir para Home
          </Link>
        </div>
      </div>
    </AuthLayout>
  )
}
