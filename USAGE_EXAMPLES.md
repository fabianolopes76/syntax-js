# Exemplos de Uso do Sistema ACL

Este documento contém exemplos práticos de como usar o sistema ACL em diferentes cenários.

## 1. Proteger uma Página de Documentação

### Adicionar metadados no documento Markdoc

```markdown
---
title: Documento Confidencial
description: Este documento é restrito a admins e editores
acl_roles: ['admin', 'editor']
public: false
require_auth: true
---

# Documento Confidencial

Este conteúdo só é visível para usuários com permissão.
```

### Criar página Next.js com proteção

```jsx
// src/app/docs/confidencial/page.jsx
'use client'

import { ProtectedRoute } from '@/components/auth'
import { DocumentContent } from '@/components/DocumentContent'

export default function ConfidencialPage() {
  return (
    <ProtectedRoute
      requirePermission={{
        resource: 'docs.confidencial',
        action: 'read'
      }}
      fallback={<div>Carregando...</div>}
    >
      <DocumentContent path="/docs/confidencial" />
    </ProtectedRoute>
  )
}
```

## 2. Dashboard Administrativo

```jsx
// src/app/admin/page.jsx
'use client'

import { withRole } from '@/components/auth'
import { useAuth } from '@/contexts/AuthContext'

function AdminDashboard() {
  const { user } = useAuth()

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold">Dashboard Administrativo</h1>
      <p>Bem-vindo, {user.name}!</p>

      <div className="mt-8 grid grid-cols-3 gap-4">
        <DashboardCard title="Usuários" count={125} />
        <DashboardCard title="Documentos" count={48} />
        <DashboardCard title="Solicitações" count={12} />
      </div>
    </div>
  )
}

// Apenas admins podem acessar
export default withRole(AdminDashboard, 'admin')
```

## 3. Botões Condicionais

```jsx
// src/components/DocumentActions.jsx
'use client'

import { Can } from '@/components/auth'
import { useRouter } from 'next/navigation'

export function DocumentActions({ documentPath }) {
  const router = useRouter()

  return (
    <div className="flex gap-2">
      <Can resource={documentPath} action="read">
        <button
          onClick={() => router.push(documentPath)}
          className="btn btn-primary"
        >
          Ver Documento
        </button>
      </Can>

      <Can resource={documentPath} action="write">
        <button
          onClick={() => router.push(`${documentPath}/edit`)}
          className="btn btn-secondary"
        >
          Editar
        </button>
      </Can>

      <Can role="admin">
        <button
          onClick={() => handleDelete(documentPath)}
          className="btn btn-danger"
        >
          Excluir
        </button>
      </Can>
    </div>
  )
}
```

## 4. Menu de Navegação Dinâmico

```jsx
// src/components/DynamicNavigation.jsx
'use client'

import { useEffect, useState } from 'react'
import { useACL } from '@/contexts/ACLContext'
import { filterNavigationByACL } from '@/lib/acl/documentACL'
import { navigation } from '@/lib/navigation'
import Link from 'next/link'

export function DynamicNavigation() {
  const { accessControl, loading } = useACL()
  const [filteredNav, setFilteredNav] = useState([])

  useEffect(() => {
    async function filter() {
      const filtered = await filterNavigationByACL(navigation, accessControl)
      setFilteredNav(filtered)
    }

    if (!loading) {
      filter()
    }
  }, [accessControl, loading])

  if (loading) {
    return <div>Carregando menu...</div>
  }

  return (
    <nav>
      {filteredNav.map((section) => (
        <div key={section.title} className="mb-6">
          <h3 className="font-semibold">{section.title}</h3>
          <ul className="mt-2 space-y-2">
            {section.links.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="text-gray-700 hover:text-sky-600 dark:text-gray-300"
                >
                  {link.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  )
}
```

## 5. Formulário com Validação de Permissão

```jsx
// src/components/DocumentEditor.jsx
'use client'

import { useState, useEffect } from 'react'
import { useACL } from '@/contexts/ACLContext'
import { useRouter } from 'next/navigation'

export function DocumentEditor({ documentPath, initialContent }) {
  const { can, loading } = useACL()
  const router = useRouter()
  const [content, setContent] = useState(initialContent)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    // Verifica permissão ao montar
    if (!loading && !can(documentPath, 'write')) {
      router.push('/403')
    }
  }, [loading, can, documentPath, router])

  const handleSave = async () => {
    // Verifica permissão novamente antes de salvar
    if (!can(documentPath, 'write')) {
      alert('Você não tem permissão para editar este documento')
      return
    }

    setSaving(true)
    try {
      await fetch(`/api/documents${documentPath}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      })
      alert('Documento salvo com sucesso!')
    } catch (error) {
      alert('Erro ao salvar documento')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div>Carregando editor...</div>
  }

  return (
    <div className="p-4">
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        className="w-full h-96 p-4 border rounded"
      />
      <button
        onClick={handleSave}
        disabled={saving}
        className="mt-4 btn btn-primary"
      >
        {saving ? 'Salvando...' : 'Salvar'}
      </button>
    </div>
  )
}
```

## 6. Seção Restrita em Documento

```jsx
// src/components/RestrictedSection.jsx
'use client'

import { Can, Cannot } from '@/components/auth'

export function RestrictedSection({ children, resource, action = 'read' }) {
  return (
    <>
      <Can resource={resource} action={action}>
        <div className="restricted-content">
          {children}
        </div>
      </Can>

      <Cannot resource={resource} action={action}>
        <div className="p-4 bg-yellow-50 border border-yellow-200 rounded">
          <p className="text-yellow-800">
            ⚠️ Este conteúdo está restrito. Você precisa de permissão para visualizá-lo.
          </p>
          <button
            onClick={() => requestAccess(resource)}
            className="mt-2 btn btn-sm btn-primary"
          >
            Solicitar Acesso
          </button>
        </div>
      </Cannot>
    </>
  )
}

// Uso no documento
function DocumentPage() {
  return (
    <div>
      <h1>Documento Público</h1>
      <p>Este conteúdo é visível para todos.</p>

      <RestrictedSection resource="docs.secreto" action="read">
        <h2>Seção Restrita</h2>
        <p>Este conteúdo só é visível para quem tem permissão.</p>
      </RestrictedSection>
    </div>
  )
}
```

## 7. Sistema de Solicitação de Acesso

```jsx
// src/components/AccessRequestForm.jsx
'use client'

import { useState } from 'react'
import { useACL } from '@/contexts/ACLContext'

export function AccessRequestForm({ resource }) {
  const { requestAccess } = useACL()
  const [reason, setReason] = useState('')
  const [status, setStatus] = useState('idle') // idle, loading, success, error

  const handleSubmit = async (e) => {
    e.preventDefault()
    setStatus('loading')

    try {
      await requestAccess(resource, reason)
      setStatus('success')
      setReason('')
    } catch (error) {
      setStatus('error')
    }
  }

  if (status === 'success') {
    return (
      <div className="p-4 bg-green-50 border border-green-200 rounded">
        <p className="text-green-800">
          ✅ Solicitação enviada! Aguarde aprovação do administrador.
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium mb-2">
          Recurso: <strong>{resource}</strong>
        </label>
      </div>

      <div>
        <label htmlFor="reason" className="block text-sm font-medium mb-2">
          Por que você precisa deste acesso?
        </label>
        <textarea
          id="reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          required
          maxLength={500}
          className="w-full p-2 border rounded"
          rows={4}
        />
        <p className="text-sm text-gray-500 mt-1">
          {reason.length}/500 caracteres
        </p>
      </div>

      <button
        type="submit"
        disabled={status === 'loading'}
        className="btn btn-primary"
      >
        {status === 'loading' ? 'Enviando...' : 'Solicitar Acesso'}
      </button>

      {status === 'error' && (
        <p className="text-red-600">
          Erro ao enviar solicitação. Tente novamente.
        </p>
      )}
    </form>
  )
}
```

## 8. Painel de Aprovação (Admin)

```jsx
// src/app/admin/access-requests/page.jsx
'use client'

import { useState, useEffect } from 'react'
import { withRole } from '@/components/auth'
import { httpClient } from '@/lib/api'

function AccessRequestsPanel() {
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadRequests()
  }, [])

  const loadRequests = async () => {
    try {
      const data = await httpClient.get('/acl/access-requests')
      setRequests(data.data)
    } catch (error) {
      console.error('Erro ao carregar solicitações:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleResolve = async (requestId, status) => {
    try {
      await httpClient.patch(`/acl/access-requests/${requestId}`, { status })
      loadRequests() // Recarrega a lista
    } catch (error) {
      alert('Erro ao processar solicitação')
    }
  }

  if (loading) return <div>Carregando...</div>

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold mb-6">Solicitações de Acesso</h1>

      <div className="space-y-4">
        {requests.map((request) => (
          <div
            key={request.id}
            className="p-4 border rounded-lg bg-white shadow"
          >
            <div className="flex justify-between items-start">
              <div>
                <p className="font-semibold">{request.user.name}</p>
                <p className="text-sm text-gray-600">{request.user.email}</p>
                <p className="mt-2">
                  <strong>Recurso:</strong> {request.resource}
                </p>
                <p className="mt-1 text-gray-700">{request.reason}</p>
                <p className="text-xs text-gray-500 mt-2">
                  Solicitado em: {new Date(request.created_at).toLocaleString()}
                </p>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => handleResolve(request.id, 'approved')}
                  className="btn btn-sm btn-success"
                >
                  Aprovar
                </button>
                <button
                  onClick={() => handleResolve(request.id, 'rejected')}
                  className="btn btn-sm btn-danger"
                >
                  Rejeitar
                </button>
              </div>
            </div>
          </div>
        ))}

        {requests.length === 0 && (
          <p className="text-center text-gray-500">
            Nenhuma solicitação pendente
          </p>
        )}
      </div>
    </div>
  )
}

export default withRole(AccessRequestsPanel, 'admin')
```

## 9. Badge de Permissão

```jsx
// src/components/PermissionBadge.jsx
'use client'

import { useACL } from '@/contexts/ACLContext'

export function PermissionBadge({ resource, action = 'read' }) {
  const { can, loading } = useACL()

  if (loading) return null

  const hasPermission = can(resource, action)

  return (
    <span
      className={`
        inline-flex items-center px-2 py-1 rounded text-xs font-medium
        ${hasPermission ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}
      `}
    >
      {hasPermission ? '✓ Acesso' : '✗ Sem acesso'}
    </span>
  )
}

// Uso
<PermissionBadge resource="docs.aqui" action="write" />
```

## 10. Hook Personalizado para Verificar Múltiplas Permissões

```jsx
// src/hooks/usePermissions.js
import { useEffect, useState } from 'react'
import { useACL } from '@/contexts/ACLContext'

export function usePermissions(checks) {
  const { accessControl, loading } = useACL()
  const [permissions, setPermissions] = useState({})

  useEffect(() => {
    if (!loading) {
      const results = accessControl.canMultiple(checks)
      setPermissions(results)
    }
  }, [accessControl, loading, checks])

  return { permissions, loading }
}

// Uso
function MyComponent() {
  const { permissions, loading } = usePermissions([
    { resource: 'docs.aqui', action: 'read' },
    { resource: 'docs.aqui', action: 'write' },
    { resource: 'admin.panel', action: 'read' },
  ])

  if (loading) return <div>Carregando...</div>

  return (
    <div>
      {permissions['docs.aqui.read'] && <ViewButton />}
      {permissions['docs.aqui.write'] && <EditButton />}
      {permissions['admin.panel.read'] && <AdminLink />}
    </div>
  )
}
```

## 11. Verificação de Permissão com Loading State

```jsx
// src/components/SecureContent.jsx
'use client'

import { useEffect, useState } from 'react'
import { useACL } from '@/contexts/ACLContext'
import { useRouter } from 'next/navigation'

export function SecureContent({ resource, action = 'read', children }) {
  const { can, loading } = useACL()
  const router = useRouter()
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    if (!loading) {
      if (!can(resource, action)) {
        router.push('/403')
      } else {
        setChecking(false)
      }
    }
  }, [loading, can, resource, action, router])

  if (loading || checking) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="spinner mb-4"></div>
          <p>Verificando permissões...</p>
        </div>
      </div>
    )
  }

  return children
}
```

## 12. Integração com React Query

```jsx
// src/hooks/useSecureQuery.js
import { useQuery } from '@tanstack/react-query'
import { useACL } from '@/contexts/ACLContext'
import { httpClient } from '@/lib/api'

export function useSecureQuery(resource, action, queryKey, queryFn) {
  const { can, loading: aclLoading } = useACL()

  return useQuery({
    queryKey,
    queryFn,
    enabled: !aclLoading && can(resource, action),
  })
}

// Uso
function DocumentViewer({ documentId }) {
  const { data, isLoading, error } = useSecureQuery(
    'docs.aqui',
    'read',
    ['document', documentId],
    () => httpClient.get(`/documents/${documentId}`)
  )

  if (isLoading) return <div>Carregando...</div>
  if (error) return <div>Erro: {error.message}</div>

  return <div>{data.content}</div>
}
```

## Conclusão

Estes exemplos demonstram a flexibilidade e poder do sistema ACL implementado. Você pode combiná-los e adaptá-los conforme suas necessidades específicas.

Para mais informações, consulte [ACL_DOCUMENTATION.md](ACL_DOCUMENTATION.md).
