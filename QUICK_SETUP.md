# Guia de Configuração Rápida - Sistema ACL

## ⚡ Setup em 5 Minutos

### Passo 1: Configurar Variáveis de Ambiente

```bash
# Frontend (Next.js)
cp .env.local.example .env.local

# Editar .env.local
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_API_PREFIX=/api/v1
NEXT_PUBLIC_TOKEN_KEY=auth_token
NEXT_PUBLIC_ACL_ENABLED=true
```

### Passo 2: Backend Laravel - Instalação

```bash
# No diretório do Laravel
composer require laravel/sanctum
composer require spatie/laravel-permission

php artisan vendor:publish --provider="Spatie\Permission\PermissionServiceProvider"
php artisan migrate
```

### Passo 3: Backend Laravel - Seeders

Crie e rode os seeders:

```bash
php artisan make:seeder RolesAndPermissionsSeeder
php artisan make:seeder UserSeeder

# Adicione o código dos seeders (veja LARAVEL_INTEGRATION.md)

php artisan db:seed --class=RolesAndPermissionsSeeder
php artisan db:seed --class=UserSeeder
```

### Passo 4: Backend Laravel - Rotas

Adicione em `routes/api.php`:

```php
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ACLController;

Route::prefix('v1')->group(function () {
    Route::prefix('auth')->group(function () {
        Route::post('/login', [AuthController::class, 'login']);
        Route::post('/register', [AuthController::class, 'register']);

        Route::middleware('auth:sanctum')->group(function () {
            Route::post('/logout', [AuthController::class, 'logout']);
            Route::get('/me', [AuthController::class, 'me']);
        });
    });

    Route::middleware('auth:sanctum')->prefix('acl')->group(function () {
        Route::get('/permissions', [ACLController::class, 'permissions']);
    });
});
```

### Passo 5: Testar Sistema

```bash
# Iniciar Laravel
cd laravel-backend
php artisan serve

# Iniciar Next.js
cd ../syntax-js
npm run dev
```

Acesse:
- Frontend: http://localhost:3000
- Login: http://localhost:3000/login

Credenciais de teste:
```
Admin:
- email: admin@example.com
- senha: password

Editor:
- email: editor@example.com
- senha: password

Viewer:
- email: viewer@example.com
- senha: password
```

## 🎯 Teste Rápido

### 1. Testar Login

```bash
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "password": "password"
  }'
```

Deve retornar:
```json
{
  "user": { ... },
  "token": "1|abc123..."
}
```

### 2. Testar Permissões

```bash
curl -X GET http://localhost:8000/api/v1/acl/permissions \
  -H "Authorization: Bearer 1|abc123..."
```

Deve retornar:
```json
{
  "permissions": {
    "roles": ["admin"],
    "resources": {
      "*": ["*"]
    }
  }
}
```

## 📋 Checklist de Implementação

### Backend Laravel
- [ ] Sanctum instalado e configurado
- [ ] Spatie Permission instalado
- [ ] Migrations rodadas
- [ ] AuthController criado
- [ ] ACLController criado
- [ ] Rotas configuradas
- [ ] CORS configurado
- [ ] Seeders executados

### Frontend Next.js
- [ ] Variáveis de ambiente configuradas
- [ ] Contexts (Auth + ACL) funcionando
- [ ] Página de login criada
- [ ] Página 403 criada
- [ ] Middleware configurado
- [ ] Componentes de proteção testados

## 🔧 Troubleshooting Rápido

### Erro: CORS
**Problema**: Requisições bloqueadas por CORS
**Solução**:
```php
// config/cors.php
'allowed_origins' => [env('FRONTEND_URL', 'http://localhost:3000')],
'supports_credentials' => true,
```

### Erro: 401 Unauthorized
**Problema**: Token não está sendo enviado
**Solução**: Verifique se o token está no localStorage
```javascript
localStorage.getItem('auth_token')
```

### Erro: Permissões vazias
**Problema**: Usuário sem roles/permissões
**Solução**:
```bash
php artisan db:seed --class=RolesAndPermissionsSeeder
# Reatribua roles aos usuários
```

### Erro: Redirect loop
**Problema**: Middleware redirecionando infinitamente
**Solução**: Adicione `/login` nas rotas públicas
```javascript
// middleware.js
const PUBLIC_ROUTES = ['/', '/login', '/register']
```

## 📝 Exemplo de Uso Imediato

### Proteger uma página

```jsx
// src/app/admin/page.jsx
'use client'

import { ProtectedRoute } from '@/components/auth'

export default function AdminPage() {
  return (
    <ProtectedRoute requireRoles={['admin']}>
      <h1>Admin Dashboard</h1>
    </ProtectedRoute>
  )
}
```

### Botão condicional

```jsx
import { Can } from '@/components/auth'

function MyComponent() {
  return (
    <Can resource="docs.aqui" action="write">
      <button>Editar</button>
    </Can>
  )
}
```

### Hook de permissão

```jsx
import { useACL } from '@/contexts/ACLContext'

function MyComponent() {
  const { can, hasRole } = useACL()

  return (
    <div>
      {can('docs.aqui', 'read') && <ViewContent />}
      {hasRole('admin') && <AdminPanel />}
    </div>
  )
}
```

## 🎓 Próximos Passos

1. **Ler documentação completa**: [ACL_DOCUMENTATION.md](ACL_DOCUMENTATION.md)
2. **Ver exemplos práticos**: [USAGE_EXAMPLES.md](USAGE_EXAMPLES.md)
3. **Entender arquitetura**: [ARCHITECTURE_DIAGRAM.md](ARCHITECTURE_DIAGRAM.md)
4. **Implementar testes**: Criar testes unitários e E2E
5. **Personalizar**: Adaptar às necessidades do seu projeto

## 🚀 Dicas de Performance

### 1. Cache de Permissões
Já implementado! Cache de 5 minutos.

### 2. Lazy Loading
```jsx
import dynamic from 'next/dynamic'

const AdminPanel = dynamic(() => import('@/components/AdminPanel'), {
  loading: () => <div>Carregando...</div>
})
```

### 3. Memoização
```jsx
import { useMemo } from 'react'
import { useACL } from '@/contexts/ACLContext'

function MyComponent() {
  const { accessControl } = useACL()

  const permissions = useMemo(() => {
    return {
      canRead: accessControl.can('docs.aqui', 'read'),
      canWrite: accessControl.can('docs.aqui', 'write'),
    }
  }, [accessControl])

  return <div>...</div>
}
```

## 📞 Recursos

- **Documentação Completa**: [ACL_DOCUMENTATION.md](ACL_DOCUMENTATION.md)
- **Integração Laravel**: [LARAVEL_INTEGRATION.md](LARAVEL_INTEGRATION.md)
- **Exemplos de Uso**: [USAGE_EXAMPLES.md](USAGE_EXAMPLES.md)
- **Arquitetura**: [ARCHITECTURE_DIAGRAM.md](ARCHITECTURE_DIAGRAM.md)
- **README Geral**: [ACL_README.md](ACL_README.md)

## ✅ Status

- [x] Sistema completo implementado
- [x] Documentação detalhada
- [x] Exemplos práticos
- [x] Integração Laravel/Sanctum
- [x] Testes de integração prontos
- [ ] Testes E2E (próximo passo)
- [ ] Deploy em produção (próximo passo)

---

**Tempo estimado de setup**: 15-30 minutos
**Nível de complexidade**: Intermediário
**Pré-requisitos**: Node.js, Laravel, conhecimento básico de React e PHP
