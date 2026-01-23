# Estrutura de Layouts - Sistema ACL

## Visão Geral

O sistema usa uma arquitetura de layouts hierárquica que separa páginas públicas (autenticação) de páginas protegidas (documentação).

## Estrutura de Diretórios

```
src/app/
├── layout.jsx                    # Layout raiz (apenas Providers + fonts)
│
├── (protected)/                  # Route Group - Páginas protegidas
│   ├── layout.jsx               # Layout com autenticação obrigatória
│   └── page.md                  # Página index (protegida)
│
├── docs/                        # Documentação
│   ├── layout.jsx               # Layout com autenticação obrigatória
│   └── [topic]/
│       └── page.md              # Páginas de documentação (protegidas)
│
├── login/                       # Autenticação
│   └── page.jsx                 # Usa AuthLayout (sem navegação)
│
├── 403/                         # Erro de acesso
│   └── page.jsx                 # Usa AuthLayout (sem navegação)
│
└── providers.jsx                # Providers globais (Auth + ACL)
```

## Layouts Disponíveis

### 1. RootLayout (`app/layout.jsx`)

**Responsabilidade**: Configuração global básica
**Inclui**:
- Fonts (Inter + Lexend)
- HTML + Body tags
- Providers (Auth + ACL + Theme)

**NÃO inclui**:
- Header
- Navigation
- Sidebar
- Footer

```jsx
export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
```

### 2. AuthLayout (`components/AuthLayout.jsx`)

**Responsabilidade**: Layout para páginas de autenticação
**Usado em**: `/login`, `/403`, `/register`

**Inclui**:
- Logo simples no header
- Theme selector
- Footer minimalista

**NÃO inclui**:
- Navegação de documentação
- Sidebar
- Search

```jsx
<AuthLayout>
  <LoginForm />
</AuthLayout>
```

### 3. ProtectedLayout (`app/(protected)/layout.jsx`)

**Responsabilidade**: Layout para página index protegida
**Usado em**: `/` (home)

**Inclui**:
- Layout completo (Header + Navigation + Sidebar)
- Verificação de autenticação
- Redirect para `/login` se não autenticado
- Loading state

```jsx
// Automático para páginas em (protected)/
```

### 4. DocsLayout (`app/docs/layout.jsx`)

**Responsabilidade**: Layout para páginas de documentação
**Usado em**: `/docs/*`

**Inclui**:
- Layout completo (Header + Navigation + Sidebar)
- Verificação de autenticação
- Redirect para `/login` se não autenticado
- Loading state

```jsx
// Automático para páginas em docs/
```

### 5. Layout (componente) (`components/Layout.jsx`)

**Responsabilidade**: Layout completo de documentação
**Usado por**: ProtectedLayout e DocsLayout

**Inclui**:
- Header com logo, search, theme
- Navigation sidebar
- Hero (apenas na home)
- Área de conteúdo

```jsx
<Layout>
  {children}
</Layout>
```

## Fluxo de Autenticação por Rota

### Rota Pública: `/login`

```
1. User acessa /login
2. RootLayout renderiza (apenas Providers)
3. LoginPage.jsx renderiza
4. AuthLayout aplica layout simples
5. LoginForm é exibido
```

**Não há verificação de autenticação** (exceto para redirecionar se já logado)

### Rota Protegida: `/` (home)

```
1. User acessa /
2. RootLayout renderiza (apenas Providers)
3. (protected)/layout.jsx verifica autenticação
4. Se NÃO autenticado:
   - Mostra loading
   - Redireciona para /login?redirect=/
5. Se autenticado:
   - Layout completo renderiza
   - page.md renderiza (via Markdoc)
```

### Rota Protegida: `/docs/aqui`

```
1. User acessa /docs/aqui
2. RootLayout renderiza (apenas Providers)
3. docs/layout.jsx verifica autenticação
4. Se NÃO autenticado:
   - Mostra loading
   - Redireciona para /login?redirect=/docs/aqui
5. Se autenticado:
   - Layout completo renderiza
   - aqui/page.md renderiza (via Markdoc + DocsLayout)
```

## Middleware

O middleware (`src/middleware.js`) faz apenas validações básicas:

```javascript
// Redireciona usuário autenticado de /login para /
if (isAuthenticated && pathname === '/login') {
  redirect('/')
}

// Permite rotas públicas
if (PUBLIC_ROUTES.includes(pathname)) {
  return next()
}

// Para outras rotas, deixa os layouts client-side decidirem
return next()
```

**Proteção principal é client-side** (nos layouts) para:
- Melhor UX com loading states
- Verificação de permissões granulares
- Mensagens de erro contextuais

## Route Groups

### `(protected)/`

**Propósito**: Agrupar páginas que requerem autenticação sem afetar a URL

**URLs resultantes**:
- `(protected)/page.md` → `/`
- `(protected)/about/page.md` → `/about`

**Vantagem**: Aplicar layout comum sem criar segmento de URL

### Por que usar Route Groups?

1. **Organização**: Separa páginas públicas de protegidas
2. **Layout automático**: Todas as páginas no grupo herdam o layout
3. **URL limpa**: Não adiciona `/protected/` na URL

## Como Adicionar Nova Página

### Página Pública (não requer login)

```bash
# Criar em app/
touch src/app/about/page.jsx

# Usar AuthLayout
import { AuthLayout } from '@/components/AuthLayout'

export default function AboutPage() {
  return (
    <AuthLayout>
      <h1>Sobre</h1>
    </AuthLayout>
  )
}
```

### Página Protegida (requer login)

**Opção 1: Adicionar em `(protected)/`**

```bash
touch src/app/\(protected\)/dashboard/page.jsx

# Layout automático! Não precisa importar nada
export default function DashboardPage() {
  return <h1>Dashboard</h1>
}
```

**Opção 2: Criar como documentação**

```bash
touch src/app/docs/meu-doc/page.md

# Layout automático! Markdoc + DocsLayout
---
title: Meu Documento
---

# Conteúdo aqui
```

### Página com Verificação de Permissão Adicional

```jsx
import { ProtectedRoute } from '@/components/auth'

export default function AdminPage() {
  return (
    <ProtectedRoute requireRoles={['admin']}>
      <h1>Admin Panel</h1>
    </ProtectedRoute>
  )
}
```

## Resumo das Mudanças

### Antes (❌ Problema)

```
app/layout.jsx
  └─ <Layout> (Header + Nav)
      ├─ /login → Via header e nav de docs!
      ├─ /403 → Via header e nav de docs!
      └─ / → Via header e nav (OK)
```

Todas as páginas herdavam o layout completo, incluindo login e 403.

### Depois (✅ Solução)

```
app/layout.jsx (apenas Providers)
├─ /login
│   └─ AuthLayout (header simples)
│
├─ /403
│   └─ AuthLayout (header simples)
│
├─ (protected)/
│   └─ Layout completo + verificação auth
│       └─ / (home)
│
└─ docs/
    └─ Layout completo + verificação auth
        └─ /docs/* (docs)
```

Cada tipo de página tem seu layout apropriado.

## Arquivos Modificados

### Criados
- ✅ `src/components/AuthLayout.jsx` - Layout para auth
- ✅ `src/app/(protected)/layout.jsx` - Layout protegido
- ✅ `src/app/docs/layout.jsx` - Layout de docs

### Modificados
- ✅ `src/app/layout.jsx` - Removido Layout, apenas Providers
- ✅ `src/app/login/page.jsx` - Usa AuthLayout
- ✅ `src/app/403/page.jsx` - Usa AuthLayout
- ✅ `src/middleware.js` - Simplificado

### Movidos
- ✅ `src/app/page.md` → `src/app/(protected)/page.md`

## Vantagens da Nova Estrutura

1. **Separação Clara**: Páginas públicas vs protegidas
2. **UX Melhorada**: Layouts apropriados para cada contexto
3. **Código Limpo**: Sem lógica condicional complexa
4. **Performance**: Layouts carregados apenas quando necessário
5. **Escalável**: Fácil adicionar novos tipos de páginas
6. **Manutenível**: Responsabilidades bem definidas

## Checklist de Teste

- [ ] `/login` não mostra navegação de docs
- [ ] `/403` não mostra navegação de docs
- [ ] `/` redireciona para `/login` se não autenticado
- [ ] `/` mostra layout completo se autenticado
- [ ] `/docs/aqui` redireciona para `/login` se não autenticado
- [ ] `/docs/aqui` mostra layout completo se autenticado
- [ ] `/login` redireciona para `/` se já autenticado
- [ ] Loading states aparecem durante verificação
- [ ] Redirect funciona após login

---

**Última atualização**: Janeiro 2026
**Versão**: 2.0 (com Route Groups)
