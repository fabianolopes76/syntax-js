# Sistema de Controle de Acesso (ACL) - Documentação

## Visão Geral

Este projeto implementa um sistema completo de controle de acesso (ACL) integrado com Laravel/Sanctum, seguindo princípios de programação orientada a objetos e boas práticas de arquitetura de software.

## Arquitetura

### Princípios Aplicados

- **SOLID**: Cada classe tem uma responsabilidade única
- **Clean Architecture**: Separação clara entre camadas
- **DRY**: Código reutilizável e sem duplicação
- **Design Patterns**: Singleton, Strategy, Factory

### Estrutura de Diretórios

```
src/
├── lib/
│   ├── api/                    # Camada de comunicação com API
│   │   ├── httpClient.js       # Cliente HTTP com interceptors
│   │   ├── authService.js      # Serviço de autenticação
│   │   ├── aclService.js       # Serviço de ACL
│   │   └── index.js            # Exportações centralizadas
│   │
│   └── acl/                    # Camada de domínio ACL
│       ├── Permission.js       # Modelo de permissão
│       ├── Role.js             # Modelo de role
│       ├── AccessControl.js    # Gerenciador de controle de acesso
│       ├── documentACL.js      # ACL específico para documentos
│       └── index.js
│
├── contexts/                   # Contextos React
│   ├── AuthContext.jsx         # Estado global de autenticação
│   └── ACLContext.jsx          # Estado global de ACL
│
├── components/
│   └── auth/                   # Componentes de autenticação
│       ├── ProtectedRoute.jsx  # HOC para proteção de rotas
│       ├── Can.jsx             # Componente condicional
│       ├── withAuth.jsx        # HOCs de autenticação
│       ├── LoginForm.jsx       # Formulário de login
│       └── index.js
│
├── middleware.js               # Middleware Next.js (Edge Runtime)
│
└── app/
    ├── login/                  # Página de login
    ├── 403/                    # Página de acesso negado
    └── providers.jsx           # Providers globais
```

## Componentes Principais

### 1. HttpClient

**Responsabilidades:**
- Gerenciar requisições HTTP
- Incluir automaticamente token de autenticação
- Tratar erros de forma consistente

**Uso:**
```javascript
import { httpClient } from '@/lib/api'

const data = await httpClient.get('/endpoint')
await httpClient.post('/endpoint', { key: 'value' })
```

### 2. AuthService

**Responsabilidades:**
- Realizar login/logout
- Gerenciar dados do usuário
- Validar token

**Métodos principais:**
- `login(email, password)`
- `logout()`
- `validateToken()`
- `register(userData)`
- `isAuthenticated()`

### 3. ACLService

**Responsabilidades:**
- Verificar permissões do usuário
- Gerenciar cache de permissões
- Validar acesso a recursos

**Métodos principais:**
- `getUserPermissions(forceRefresh)`
- `can(resource, action)`
- `canMultiple(checks)`
- `hasRole(role)`
- `canAccessDocument(documentPath)`

### 4. Permission (Classe de Domínio)

Representa uma permissão no sistema.

**Exemplo:**
```javascript
const permission = new Permission('docs.aqui', ['read', 'write'])
permission.allows('read') // true
permission.isFor('docs.aqui') // true
```

### 5. Role (Classe de Domínio)

Representa uma role com suas permissões.

**Exemplo:**
```javascript
const editor = new Role('editor', [
  'docs.*:read,write',
  'media:read'
])

editor.can('docs.aqui', 'write') // true
```

### 6. AccessControl (Gerenciador Central)

Gerencia todas as verificações de acesso.

**Exemplo:**
```javascript
const ac = new AccessControl(user, roles, permissions)

ac.can('docs.aqui', 'read')
ac.hasRole('admin')
ac.filterAccessible(['docs.aqui', 'docs.outro'], 'read')
```

## Integração com Laravel/Sanctum

### API Endpoints Necessários

Seu backend Laravel deve implementar os seguintes endpoints:

#### 1. Autenticação

```php
// POST /api/v1/auth/login
Route::post('/auth/login', function(Request $request) {
    $credentials = $request->validate([
        'email' => 'required|email',
        'password' => 'required'
    ]);

    if (!Auth::attempt($credentials)) {
        return response()->json(['message' => 'Credenciais inválidas'], 401);
    }

    $user = Auth::user();
    $token = $user->createToken('auth_token')->plainTextToken;

    return response()->json([
        'user' => $user,
        'token' => $token
    ]);
});

// POST /api/v1/auth/logout
Route::middleware('auth:sanctum')->post('/auth/logout', function(Request $request) {
    $request->user()->currentAccessToken()->delete();
    return response()->json(['message' => 'Logout realizado']);
});

// GET /api/v1/auth/me
Route::middleware('auth:sanctum')->get('/auth/me', function(Request $request) {
    return response()->json(['user' => $request->user()]);
});
```

#### 2. ACL/Permissões

```php
// GET /api/v1/acl/permissions
Route::middleware('auth:sanctum')->get('/acl/permissions', function(Request $request) {
    $user = $request->user();

    // Carrega roles e permissões do usuário
    $roles = $user->roles->pluck('name');

    // Monta estrutura de permissões por recurso
    $resources = [];
    foreach ($user->getAllPermissions() as $permission) {
        [$resource, $action] = explode(':', $permission->name);
        if (!isset($resources[$resource])) {
            $resources[$resource] = [];
        }
        $resources[$resource][] = $action;
    }

    return response()->json([
        'permissions' => [
            'roles' => $roles,
            'resources' => $resources
        ]
    ]);
});
```

### Modelo de Permissões Laravel

Use um pacote como `spatie/laravel-permission` e estruture assim:

```php
// Criar permissões
Permission::create(['name' => 'docs.aqui:read']);
Permission::create(['name' => 'docs.aqui:write']);
Permission::create(['name' => 'docs.*:read']); // Wildcard

// Criar roles
$admin = Role::create(['name' => 'admin']);
$editor = Role::create(['name' => 'editor']);
$viewer = Role::create(['name' => 'viewer']);

// Atribuir permissões
$admin->givePermissionTo('*:*'); // Admin tem tudo
$editor->givePermissionTo(['docs.*:read', 'docs.*:write']);
$viewer->givePermissionTo('docs.*:read');

// Atribuir role ao usuário
$user->assignRole('editor');
```

## Uso no Frontend (Next.js)

### 1. Configuração Inicial

Crie o arquivo `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_API_PREFIX=/api/v1
NEXT_PUBLIC_TOKEN_KEY=auth_token
NEXT_PUBLIC_ACL_ENABLED=true
```

### 2. Proteger uma Rota Completa

```jsx
// src/app/admin/page.jsx
'use client'

import { ProtectedRoute } from '@/components/auth'

export default function AdminPage() {
  return (
    <ProtectedRoute requireRoles={['admin']}>
      <div>Conteúdo apenas para admins</div>
    </ProtectedRoute>
  )
}
```

### 3. Renderização Condicional

```jsx
import { Can } from '@/components/auth'

function DocumentActions() {
  return (
    <div>
      <Can resource="docs.aqui" action="read">
        <button>Ver Documento</button>
      </Can>

      <Can resource="docs.aqui" action="write">
        <button>Editar Documento</button>
      </Can>

      <Can role="admin">
        <button>Excluir Documento</button>
      </Can>
    </div>
  )
}
```

### 4. Usar Hook de ACL

```jsx
import { useACL } from '@/contexts/ACLContext'

function MyComponent() {
  const { can, hasRole, loading } = useACL()

  if (loading) return <div>Carregando...</div>

  return (
    <div>
      {can('docs.aqui', 'read') && <p>Você pode ler este documento</p>}
      {hasRole('admin') && <button>Admin Action</button>}
    </div>
  )
}
```

### 5. HOC para Componentes

```jsx
import { withAuth, withRole } from '@/components/auth'

function AdminPanel() {
  return <div>Painel Admin</div>
}

// Apenas admins podem ver
export default withRole(AdminPanel, 'admin')

// Ou com permissão específica
export default withAuth(AdminPanel, {
  requirePermission: { resource: 'admin.panel', action: 'read' }
})
```

### 6. ACL em Documentos Markdoc

Adicione metadados no frontmatter:

```markdown
---
title: Documento Restrito
acl_roles: ['admin', 'editor']
acl_permissions: ['docs.restrito:read']
public: false
require_auth: true
---

# Conteúdo do documento...
```

### 7. Filtrar Navegação

```jsx
// src/lib/navigation.js
import { filterNavigationByACL } from '@/lib/acl/documentACL'

// No componente
function Navigation() {
  const { accessControl } = useACL()
  const [filteredNav, setFilteredNav] = useState([])

  useEffect(() => {
    const filtered = await filterNavigationByACL(navigation, accessControl)
    setFilteredNav(filtered)
  }, [accessControl])

  return <nav>...</nav>
}
```

## Exemplos de Permissões

### Estrutura de Recursos

```
docs.aqui              -> Documento específico
docs.*                 -> Todos os documentos
admin.panel            -> Painel administrativo
media                  -> Arquivos de mídia
users                  -> Gerenciamento de usuários
*                      -> Tudo (admin)
```

### Estrutura de Ações

```
read                   -> Visualizar
write                  -> Criar/Editar
delete                 -> Excluir
*                      -> Todas as ações
```

### Exemplos de Roles

```javascript
// Admin - acesso total
{
  name: 'admin',
  permissions: ['*:*']
}

// Editor - pode ler e escrever docs
{
  name: 'editor',
  permissions: [
    'docs.*:read',
    'docs.*:write',
    'media:read',
    'media:write'
  ]
}

// Viewer - apenas visualização
{
  name: 'viewer',
  permissions: ['docs.*:read']
}

// Author - pode editar apenas seus docs
{
  name: 'author',
  permissions: [
    'docs.*:read',
    'docs.own:write'  // Requer verificação de ownership
  ]
}
```

## Fluxo de Autenticação

```
1. Usuário acessa /docs/aqui
2. Middleware verifica token
3. Se não autenticado → redireciona para /login
4. Usuário faz login
5. AuthService salva token e user no localStorage
6. AuthContext atualiza estado
7. ACLContext carrega permissões
8. AccessControl valida acesso ao recurso
9. Se autorizado → renderiza página
10. Se negado → redireciona para /403
```

## Segurança

### Boas Práticas Implementadas

1. **Token em HTTP-only Cookie**: Recomendado para produção
2. **Validação no servidor**: Middleware Next.js valida antes de renderizar
3. **Validação no cliente**: Componentes verificam antes de mostrar
4. **Cache de permissões**: 5 minutos para reduzir chamadas à API
5. **Tratamento de erros**: Fallback para acesso negado
6. **Limpeza de dados**: Logout remove token e dados do usuário

### Melhorias para Produção

```javascript
// 1. Usar cookies HTTP-only em vez de localStorage
// No seu backend Laravel:
return response()->json(['user' => $user])
    ->cookie('auth_token', $token, 60 * 24 * 7, null, null, true, true);

// 2. Implementar refresh token
// 3. Adicionar rate limiting
// 4. Usar HTTPS apenas
// 5. Implementar CSRF protection
```

## Testes

### Testar Serviços

```javascript
import { AuthService } from '@/lib/api/authService'
import { HttpClient } from '@/lib/api/httpClient'

describe('AuthService', () => {
  it('deve fazer login com sucesso', async () => {
    const httpClient = new HttpClient('http://api.test')
    const authService = new AuthService(httpClient)

    const result = await authService.login('test@test.com', 'password')
    expect(result.token).toBeDefined()
    expect(result.user).toBeDefined()
  })
})
```

### Testar ACL

```javascript
import { AccessControl, Role, Permission } from '@/lib/acl'

describe('AccessControl', () => {
  it('admin deve ter acesso total', () => {
    const ac = new AccessControl(user, [Role.ADMIN], [])
    expect(ac.can('any.resource', 'any.action')).toBe(true)
  })

  it('deve verificar permissões corretamente', () => {
    const permission = new Permission('docs.aqui', ['read'])
    const ac = new AccessControl(user, [], [permission])

    expect(ac.can('docs.aqui', 'read')).toBe(true)
    expect(ac.can('docs.aqui', 'write')).toBe(false)
  })
})
```

## Troubleshooting

### Problema: Usuário logado mas sem permissões

**Solução:** Verifique se o endpoint `/acl/permissions` está retornando os dados corretos.

```bash
# Testar endpoint
curl -H "Authorization: Bearer TOKEN" http://localhost:8000/api/v1/acl/permissions
```

### Problema: Redirect loop

**Solução:** Certifique-se de que a página de login está na lista de rotas públicas do middleware.

### Problema: Token não persiste

**Solução:** Verifique se o localStorage está acessível e não está sendo bloqueado.

## Extensões Futuras

1. **Permissões temporárias**: Acesso por tempo limitado
2. **Workflow de aprovação**: Solicitar acesso e aguardar aprovação
3. **Audit log**: Registrar todas as ações
4. **Permissões em nível de campo**: Controlar campos específicos
5. **Integração com grupos**: Herança de permissões por grupos

## Conclusão

Esta implementação fornece:
- ✅ Controle de acesso robusto e escalável
- ✅ Integração perfeita com Laravel/Sanctum
- ✅ Código orientado a objetos e testável
- ✅ Fácil manutenção e extensão
- ✅ Performance otimizada com cache
- ✅ Experiência de usuário fluida

## Suporte

Para dúvidas ou problemas, consulte:
- Documentação do Next.js: https://nextjs.org/docs
- Documentação do Laravel Sanctum: https://laravel.com/docs/sanctum
- Documentação do Spatie Permissions: https://spatie.be/docs/laravel-permission
