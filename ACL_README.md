# Sistema de Controle de Acesso (ACL)

Sistema completo de controle de acesso integrado com Laravel/Sanctum, implementado com princípios de programação orientada a objetos e boas práticas de arquitetura de software.

## 🚀 Quick Start

### 1. Configurar ambiente

```bash
# Copiar arquivo de exemplo
cp .env.local.example .env.local

# Editar variáveis de ambiente
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_API_PREFIX=/api/v1
```

### 2. Instalar dependências (já instaladas)

```bash
npm install
```

### 3. Configurar backend Laravel

Consulte [LARAVEL_INTEGRATION.md](LARAVEL_INTEGRATION.md) para instruções completas.

### 4. Rodar o projeto

```bash
npm run dev
```

## 📚 Documentação

- **[ACL_DOCUMENTATION.md](ACL_DOCUMENTATION.md)** - Documentação completa do sistema
- **[LARAVEL_INTEGRATION.md](LARAVEL_INTEGRATION.md)** - Guia de integração com Laravel
- **[USAGE_EXAMPLES.md](USAGE_EXAMPLES.md)** - Exemplos práticos de uso

## 🏗️ Arquitetura

### Visão Geral

```
┌─────────────────────────────────────────────────────────────┐
│                        Next.js Frontend                      │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │   UI Layer   │  │  Components  │  │    Pages     │     │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘     │
│         │                 │                 │               │
│  ┌──────▼─────────────────▼─────────────────▼────────┐    │
│  │         React Contexts (Auth + ACL)                │    │
│  └──────┬──────────────────────────────────┬─────────┘    │
│         │                                   │               │
│  ┌──────▼────────┐                 ┌───────▼─────────┐    │
│  │  Auth Service │                 │   ACL Service   │    │
│  └──────┬────────┘                 └───────┬─────────┘    │
│         │                                   │               │
│  ┌──────▼───────────────────────────────────▼────────┐    │
│  │              HTTP Client (Fetch)                   │    │
│  └──────┬─────────────────────────────────────────────┘    │
└─────────┼─────────────────────────────────────────────────┘
          │
          │ Bearer Token (Sanctum)
          │
┌─────────▼─────────────────────────────────────────────────┐
│                     Laravel Backend                         │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │ Auth Routes  │  │  ACL Routes  │  │  Middleware  │     │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘     │
│         │                 │                 │               │
│  ┌──────▼─────────────────▼─────────────────▼────────┐    │
│  │         Spatie Laravel Permission                   │    │
│  └──────┬──────────────────────────────────┬─────────┘    │
│         │                                   │               │
│  ┌──────▼────────┐                 ┌───────▼─────────┐    │
│  │  Roles Table  │                 │ Permissions Tbl │    │
│  └───────────────┘                 └─────────────────┘    │
└─────────────────────────────────────────────────────────────┘
```

### Camadas

1. **Camada de Apresentação (UI)**
   - Componentes React
   - Páginas Next.js
   - Formulários e botões condicionais

2. **Camada de Estado (Contexts)**
   - AuthContext: Gerencia autenticação
   - ACLContext: Gerencia permissões

3. **Camada de Serviços**
   - AuthService: Login, logout, validação
   - ACLService: Verificação de permissões
   - HttpClient: Comunicação HTTP

4. **Camada de Domínio (Models)**
   - Permission: Modelo de permissão
   - Role: Modelo de role
   - AccessControl: Lógica de controle de acesso

5. **Camada de Infraestrutura**
   - Middleware Next.js
   - API Laravel
   - Banco de dados

## 🔑 Principais Funcionalidades

### ✅ Autenticação
- Login/Logout
- Registro de usuário
- Validação de token
- Recuperação de senha

### ✅ Autorização
- Verificação por role
- Verificação por permissão específica
- Suporte a wildcards (`docs.*:read`)
- Cache de permissões (5min)

### ✅ Componentes de UI
- `<ProtectedRoute>` - Proteção de rotas
- `<Can>` / `<Cannot>` - Renderização condicional
- `withAuth()` - HOC de proteção
- `LoginForm` - Formulário pronto

### ✅ Hooks
- `useAuth()` - Hook de autenticação
- `useACL()` - Hook de ACL
- `useAuthACL()` - Hook combinado

### ✅ Sistema de Solicitação
- Usuários podem solicitar acesso
- Admins podem aprovar/rejeitar
- Histórico de solicitações

## 🎯 Exemplos Rápidos

### Proteger uma rota

```jsx
import { ProtectedRoute } from '@/components/auth'

export default function AdminPage() {
  return (
    <ProtectedRoute requireRoles={['admin']}>
      <div>Conteúdo apenas para admins</div>
    </ProtectedRoute>
  )
}
```

### Renderização condicional

```jsx
import { Can } from '@/components/auth'

<Can resource="docs.aqui" action="write">
  <button>Editar Documento</button>
</Can>
```

### Usar hook

```jsx
import { useACL } from '@/contexts/ACLContext'

function MyComponent() {
  const { can, hasRole } = useACL()

  return (
    <div>
      {can('docs.aqui', 'read') && <ViewButton />}
      {hasRole('admin') && <AdminPanel />}
    </div>
  )
}
```

## 🔒 Segurança

### Implementado
- ✅ Token Bearer via Sanctum
- ✅ Validação server-side (middleware)
- ✅ Validação client-side (componentes)
- ✅ Tratamento de erros HTTP
- ✅ Cache com expiração

### Recomendado para Produção
- [ ] HTTP-only cookies em vez de localStorage
- [ ] Refresh tokens
- [ ] Rate limiting
- [ ] HTTPS obrigatório
- [ ] CSRF protection

## 📊 Modelo de Dados

### Roles Predefinidas

| Role   | Permissões                              |
|--------|-----------------------------------------|
| admin  | `*:*` (acesso total)                    |
| editor | `docs.*:read,write`, `media:read,write` |
| viewer | `docs.*:read`                           |
| guest  | nenhuma                                 |

### Formato de Permissões

```
resource:action1,action2

Exemplos:
- docs.aqui:read
- docs.aqui:read,write
- docs.*:read (wildcard)
- *:* (admin)
```

## 🧪 Testes

### Frontend (próxima etapa)

```bash
npm test
```

### Backend

```bash
cd ../laravel-backend
php artisan test
```

## 🛠️ Manutenção

### Limpar cache de permissões

```javascript
import { aclService } from '@/lib/api'

aclService.clearCache()
```

### Atualizar permissões

```javascript
import { useACL } from '@/contexts/ACLContext'

const { refreshPermissions } = useACL()
await refreshPermissions()
```

## 📈 Performance

- **Cache de permissões**: 5 minutos
- **Validação assíncrona**: Não bloqueia UI
- **Lazy loading**: Componentes carregados sob demanda
- **Middleware**: Validação no Edge Runtime

## 🤝 Contribuindo

1. Leia a documentação completa
2. Siga os padrões de código
3. Escreva testes
4. Documente mudanças
5. Submeta PR

## 📝 Notas de Implementação

### Princípios Aplicados

- **SOLID**: Cada classe tem responsabilidade única
- **DRY**: Código reutilizável
- **Clean Architecture**: Separação clara de camadas
- **Design Patterns**: Singleton, Strategy, Factory

### Estrutura de Classes

```
HttpClient
  └─ AuthService
  └─ ACLService

Permission (Value Object)
Role (Aggregate)
AccessControl (Domain Service)
DocumentACLManager (Domain Service)
```

## 🔧 Troubleshooting

### Problema: Token não persiste
**Solução**: Verifique localStorage no navegador

### Problema: Redirect loop
**Solução**: Adicione rota pública no middleware

### Problema: Permissões não atualizam
**Solução**: Limpe cache ou force refresh

## 📞 Suporte

- **Documentação completa**: [ACL_DOCUMENTATION.md](ACL_DOCUMENTATION.md)
- **Exemplos**: [USAGE_EXAMPLES.md](USAGE_EXAMPLES.md)
- **Laravel**: [LARAVEL_INTEGRATION.md](LARAVEL_INTEGRATION.md)

## 📄 Licença

Este projeto está sob licença MIT.

## ✨ Autor

Desenvolvido seguindo as melhores práticas de programação orientada a objetos e arquitetura de software.

---

**Versão**: 1.0.0
**Última atualização**: Janeiro 2026
