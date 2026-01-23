# Diagramas de Arquitetura do Sistema ACL

## 1. Diagrama de Arquitetura Geral

```
┌─────────────────────────────────────────────────────────────────────┐
│                         FRONTEND (Next.js)                           │
│                                                                       │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │                    Presentation Layer                         │   │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐    │   │
│  │  │  Pages   │  │Components│  │  Forms   │  │  Buttons │    │   │
│  │  └──────────┘  └──────────┘  └──────────┘  └──────────┘    │   │
│  └─────────────────────┬─────────────────────────────────────────┘   │
│                        │                                             │
│  ┌─────────────────────▼─────────────────────────────────────────┐   │
│  │                    Context Layer                               │   │
│  │  ┌────────────────────┐      ┌────────────────────┐          │   │
│  │  │   AuthContext      │      │    ACLContext      │          │   │
│  │  │                    │      │                    │          │   │
│  │  │ • user             │      │ • accessControl    │          │   │
│  │  │ • login()          │      │ • can()            │          │   │
│  │  │ • logout()         │      │ • hasRole()        │          │   │
│  │  └─────────┬──────────┘      └─────────┬──────────┘          │   │
│  └────────────┼────────────────────────────┼─────────────────────┘   │
│               │                            │                         │
│  ┌────────────▼────────────────────────────▼─────────────────────┐   │
│  │                    Service Layer                              │   │
│  │  ┌────────────────────┐      ┌────────────────────┐          │   │
│  │  │   AuthService      │      │    ACLService      │          │   │
│  │  │                    │      │                    │          │   │
│  │  │ • login()          │      │ • getUserPerms()   │          │   │
│  │  │ • logout()         │      │ • can()            │          │   │
│  │  │ • validateToken()  │      │ • hasRole()        │          │   │
│  │  │ • register()       │      │ • canAccessDoc()   │          │   │
│  │  └─────────┬──────────┘      └─────────┬──────────┘          │   │
│  └────────────┼────────────────────────────┼─────────────────────┘   │
│               │                            │                         │
│  ┌────────────▼────────────────────────────▼─────────────────────┐   │
│  │                    HTTP Client Layer                          │   │
│  │  ┌──────────────────────────────────────────────────────┐    │   │
│  │  │                  HttpClient                           │    │   │
│  │  │                                                        │    │   │
│  │  │  • get(endpoint)                                     │    │   │
│  │  │  • post(endpoint, data)                              │    │   │
│  │  │  • put(endpoint, data)                               │    │   │
│  │  │  • delete(endpoint)                                  │    │   │
│  │  │  • prepareHeaders() - adiciona Bearer token         │    │   │
│  │  │  • handleResponse() - trata erros                   │    │   │
│  │  └──────────────────────────────────────────────────────┘    │   │
│  └────────────────────────┬─────────────────────────────────────┘   │
│                           │                                         │
│  ┌────────────────────────▼─────────────────────────────────────┐   │
│  │                    Domain Layer (ACL)                         │   │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │   │
│  │  │  Permission  │  │     Role     │  │AccessControl │       │   │
│  │  │              │  │              │  │              │       │   │
│  │  │ • resource   │  │ • name       │  │ • user       │       │   │
│  │  │ • actions[]  │  │ • perms[]    │  │ • roles[]    │       │   │
│  │  │ • allows()   │  │ • can()      │  │ • can()      │       │   │
│  │  │ • isFor()    │  │ • hasPerms() │  │ • hasRole()  │       │   │
│  │  └──────────────┘  └──────────────┘  └──────────────┘       │   │
│  └───────────────────────────────────────────────────────────────┘   │
│                                                                       │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │                  Infrastructure Layer                         │   │
│  │  ┌──────────────────────────────────────────────────────┐    │   │
│  │  │             Next.js Middleware                        │    │   │
│  │  │  • Verifica token em cookies/headers                │    │   │
│  │  │  • Redireciona não autenticados                      │    │   │
│  │  └──────────────────────────────────────────────────────┘    │   │
│  └─────────────────────────────────────────────────────────────┘   │
└───────────────────────────┬───────────────────────────────────────┘
                            │
                            │ HTTPS + Bearer Token
                            │
┌───────────────────────────▼───────────────────────────────────────┐
│                      BACKEND (Laravel)                             │
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────┐  │
│  │                    API Routes                                │  │
│  │  • POST   /api/v1/auth/login                                │  │
│  │  • POST   /api/v1/auth/logout                               │  │
│  │  • GET    /api/v1/auth/me                                   │  │
│  │  • GET    /api/v1/acl/permissions                           │  │
│  │  • POST   /api/v1/acl/access-requests                       │  │
│  └─────────────────────┬───────────────────────────────────────┘  │
│                        │                                           │
│  ┌─────────────────────▼───────────────────────────────────────┐  │
│  │                    Controllers                               │  │
│  │  ┌────────────────┐        ┌────────────────┐              │  │
│  │  │AuthController  │        │  ACLController │              │  │
│  │  └────────────────┘        └────────────────┘              │  │
│  └─────────────────────┬───────────────────────────────────────┘  │
│                        │                                           │
│  ┌─────────────────────▼───────────────────────────────────────┐  │
│  │              Sanctum + Spatie Permission                     │  │
│  │  ┌──────────────────────────────────────────────────────┐   │  │
│  │  │  • Validação de token                                │   │  │
│  │  │  • Gerenciamento de roles                            │   │  │
│  │  │  • Gerenciamento de permissões                       │   │  │
│  │  └──────────────────────────────────────────────────────┘   │  │
│  └─────────────────────┬───────────────────────────────────────┘  │
│                        │                                           │
│  ┌─────────────────────▼───────────────────────────────────────┐  │
│  │                    Database (MySQL)                          │  │
│  │  ┌────────┐  ┌───────────┐  ┌────────────┐  ┌──────────┐  │  │
│  │  │ users  │  │   roles   │  │permissions │  │role_user │  │  │
│  │  └────────┘  └───────────┘  └────────────┘  └──────────┘  │  │
│  └───────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
```

## 2. Fluxo de Autenticação

```
┌──────────┐                                                    ┌──────────┐
│  User    │                                                    │ Backend  │
└────┬─────┘                                                    └────┬─────┘
     │                                                               │
     │ 1. Acessa /docs/aqui                                         │
     ├──────────────────────────────────────────────────────────────┤
     │                                                               │
     │ 2. Middleware verifica token                                 │
     │    ✗ Não autenticado                                         │
     │                                                               │
     │ 3. Redirect para /login?redirect=/docs/aqui                  │
     │◄──────────────────────────────────────────────────────────────┤
     │                                                               │
     │ 4. Preenche formulário                                       │
     │    email: user@example.com                                   │
     │    password: ********                                        │
     │                                                               │
     │ 5. POST /api/v1/auth/login                                  │
     ├──────────────────────────────────────────────────────────────►
     │                                                               │
     │                            6. Valida credenciais             │
     │                            7. Gera token Sanctum             │
     │                            8. Carrega roles e permissões     │
     │                                                               │
     │ 9. Retorna user + token                                     │
     │◄──────────────────────────────────────────────────────────────┤
     │    { user: {...}, token: "2|abc..." }                        │
     │                                                               │
     │ 10. AuthService salva token no localStorage                 │
     │     AuthContext atualiza estado                              │
     │                                                               │
     │ 11. GET /api/v1/acl/permissions                             │
     ├──────────────────────────────────────────────────────────────►
     │     Headers: Authorization: Bearer 2|abc...                  │
     │                                                               │
     │                            12. Busca permissões do user      │
     │                            13. Formata resposta              │
     │                                                               │
     │ 14. Retorna permissões                                      │
     │◄──────────────────────────────────────────────────────────────┤
     │    {                                                          │
     │      permissions: {                                           │
     │        roles: ['editor'],                                     │
     │        resources: {                                           │
     │          'docs.*': ['read', 'write']                          │
     │        }                                                      │
     │      }                                                        │
     │    }                                                          │
     │                                                               │
     │ 15. ACLContext cria AccessControl                            │
     │     AccessControl.can('docs.aqui', 'read')                   │
     │     ✓ true                                                    │
     │                                                               │
     │ 16. Redirect para /docs/aqui (original)                      │
     │     Página renderizada com sucesso                            │
     │                                                               │
```

## 3. Fluxo de Verificação de Permissão

```
┌──────────────┐          ┌──────────────┐          ┌──────────────┐
│  Component   │          │ ACLContext   │          │AccessControl │
└──────┬───────┘          └──────┬───────┘          └──────┬───────┘
       │                         │                         │
       │ 1. can('docs.aqui',     │                         │
       │        'write')          │                         │
       ├─────────────────────────►                         │
       │                         │                         │
       │                         │ 2. accessControl.can()  │
       │                         ├─────────────────────────►
       │                         │                         │
       │                         │     3. Verifica se é    │
       │                         │        admin            │
       │                         │        ✗ não            │
       │                         │                         │
       │                         │     4. Verifica         │
       │                         │        permissões       │
       │                         │        diretas          │
       │                         │        ✗ não tem        │
       │                         │                         │
       │                         │     5. Itera sobre      │
       │                         │        roles            │
       │                         │                         │
       │                         │     6. Role 'editor'    │
       │                         │        tem permissão    │
       │                         │        'docs.*:write'   │
       │                         │        ✓ match!         │
       │                         │                         │
       │                         │ 7. Retorna true         │
       │                         │◄─────────────────────────┤
       │                         │                         │
       │ 8. Retorna true         │                         │
       │◄─────────────────────────                         │
       │                                                   │
       │ 9. Renderiza botão                               │
       │    "Editar Documento"                            │
       │                                                   │
```

## 4. Diagrama de Classes (Domain Layer)

```
┌─────────────────────────────────────────┐
│             Permission                   │
├─────────────────────────────────────────┤
│ - resource: string                      │
│ - actions: string[]                     │
├─────────────────────────────────────────┤
│ + allows(action): boolean               │
│ + isFor(resource): boolean              │
│ + static fromString(str): Permission    │
│ + toString(): string                    │
│ + toJSON(): object                      │
└─────────────────────────────────────────┘
                 △
                 │ contains
                 │
┌─────────────────▼───────────────────────┐
│              Role                        │
├─────────────────────────────────────────┤
│ - name: string                          │
│ - permissions: Permission[]             │
├─────────────────────────────────────────┤
│ + can(resource, action): boolean        │
│ + addPermission(perm): void             │
│ + removePermission(res): void           │
│ + hasPermission(res): boolean           │
│ + static fromAPI(data): Role            │
│ + static ADMIN: Role                    │
│ + static EDITOR: Role                   │
│ + static VIEWER: Role                   │
└─────────────────────────────────────────┘
                 △
                 │ contains
                 │
┌─────────────────▼───────────────────────┐
│          AccessControl                   │
├─────────────────────────────────────────┤
│ - user: User                            │
│ - roles: Role[]                         │
│ - permissions: Permission[]             │
├─────────────────────────────────────────┤
│ + can(resource, action): boolean        │
│ + cannot(resource, action): boolean     │
│ + hasRole(name): boolean                │
│ + hasAnyRole(names): boolean            │
│ + isOwner(resource): boolean            │
│ + canWithOwnership(res, data): boolean  │
│ + filterAccessible(res[]): string[]     │
│ + static fromAPI(data): AccessControl   │
└─────────────────────────────────────────┘
```

## 5. Sequência de Proteção de Rota

```
User                ProtectedRoute      AuthContext      ACLContext      Router
│                         │                  │               │             │
├─ Acessa /admin ─────────►                  │               │             │
│                         │                  │               │             │
│                         ├─ isAuthenticated?─►              │             │
│                         │◄─────────────────┤               │             │
│                         │     true          │               │             │
│                         │                  │               │             │
│                         ├─ hasAnyRole(['admin'])──────────►│             │
│                         │◄──────────────────────────────────┤             │
│                         │              true                │             │
│                         │                  │               │             │
│                         ├─ Renderiza children              │             │
│                         │                  │               │             │
│◄─ Vê página admin ──────┤                  │               │             │
│                         │                  │               │             │
│                         │                  │               │             │
├─ Acessa /editor ────────►                  │               │             │
│                         │                  │               │             │
│                         ├─ hasAnyRole(['admin'])──────────►│             │
│                         │◄──────────────────────────────────┤             │
│                         │              false               │             │
│                         │                  │               │             │
│                         ├──────────────────────────────────────────────►│
│                         │        router.push('/403')                    │
│                         │                  │               │             │
│◄─ Redirect para 403 ────┴──────────────────┴───────────────┴─────────────┤
│                                                                           │
```

## 6. Estrutura de Arquivos

```
src/
├── lib/
│   ├── api/
│   │   ├── httpClient.js        → HttpClient (singleton)
│   │   ├── authService.js       → AuthService
│   │   ├── aclService.js        → ACLService
│   │   └── index.js             → Exportações
│   │
│   └── acl/
│       ├── Permission.js        → Value Object
│       ├── Role.js              → Aggregate
│       ├── AccessControl.js     → Domain Service
│       ├── documentACL.js       → Domain Service
│       └── index.js             → Exportações
│
├── contexts/
│   ├── AuthContext.jsx          → React Context
│   └── ACLContext.jsx           → React Context
│
├── components/
│   └── auth/
│       ├── ProtectedRoute.jsx   → HOC Component
│       ├── Can.jsx               → Conditional Component
│       ├── withAuth.jsx          → HOC Factory
│       ├── LoginForm.jsx         → UI Component
│       └── index.js              → Exportações
│
├── middleware.js                 → Next.js Edge Middleware
│
└── app/
    ├── providers.jsx             → Context Providers
    ├── login/
    │   └── page.jsx              → Login Page
    ├── 403/
    │   └── page.jsx              → Forbidden Page
    └── docs/
        └── [topic]/
            └── page.jsx          → Dynamic Doc Page
```

## 7. Padrões de Design Utilizados

### Singleton
```javascript
// httpClient.js
const httpClient = new HttpClient(API_URL, TOKEN_KEY)
export { httpClient } // Instância única
```

### Factory
```javascript
// Permission.js
static fromString(permissionString) {
  // Cria Permission a partir de string
}
```

### Strategy
```javascript
// AccessControl.js
can(resource, action) {
  // Diferentes estratégias de verificação
  if (isAdmin) return true
  if (hasDirectPermission) return true
  if (hasRolePermission) return true
  return false
}
```

### Observer (via React Context)
```javascript
// ACLContext atualiza quando AuthContext muda
useEffect(() => {
  if (isAuthenticated && user) {
    loadPermissions()
  }
}, [user, isAuthenticated])
```

### Decorator (HOC)
```javascript
export default withAuth(MyComponent, {
  requireRoles: ['admin']
})
```

## Conclusão

Esta arquitetura fornece:
- ✅ Separação clara de responsabilidades
- ✅ Código testável e manutenível
- ✅ Escalabilidade
- ✅ Segurança em múltiplas camadas
- ✅ Experiência de usuário fluida
