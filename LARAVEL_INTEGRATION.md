# Integração Laravel - Guia Completo

Este guia mostra como implementar o backend Laravel para suportar o sistema ACL do Next.js.

## Instalação de Dependências

```bash
# Sanctum (já deve estar instalado)
composer require laravel/sanctum

# Spatie Laravel Permission
composer require spatie/laravel-permission

# Publicar configurações
php artisan vendor:publish --provider="Spatie\Permission\PermissionServiceProvider"
php artisan migrate
```

## Configuração do Sanctum

### 1. config/sanctum.php

```php
<?php

return [
    'stateful' => explode(',', env('SANCTUM_STATEFUL_DOMAINS', 'localhost,localhost:3000,127.0.0.1,127.0.0.1:3000,::1')),
    'guard' => ['web'],
    'expiration' => null,
    'middleware' => [
        'verify_csrf_token' => App\Http\Middleware\VerifyCsrfToken::class,
        'encrypt_cookies' => App\Http\Middleware\EncryptCookies::class,
    ],
];
```

### 2. config/cors.php

```php
<?php

return [
    'paths' => ['api/*', 'sanctum/csrf-cookie'],
    'allowed_methods' => ['*'],
    'allowed_origins' => [env('FRONTEND_URL', 'http://localhost:3000')],
    'allowed_origins_patterns' => [],
    'allowed_headers' => ['*'],
    'exposed_headers' => [],
    'max_age' => 0,
    'supports_credentials' => true,
];
```

### 3. .env

```env
FRONTEND_URL=http://localhost:3000
SANCTUM_STATEFUL_DOMAINS=localhost:3000
SESSION_DOMAIN=localhost
```

## Modelo User

### app/Models/User.php

```php
<?php

namespace App\Models;

use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
use Spatie\Permission\Traits\HasRoles;

class User extends Authenticatable
{
    use HasApiTokens, HasRoles, Notifiable;

    protected $fillable = [
        'name',
        'email',
        'password',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected $casts = [
        'email_verified_at' => 'datetime',
        'password' => 'hashed',
    ];

    /**
     * Obtém todas as permissões do usuário (de roles + diretas)
     */
    public function getAllPermissionsFormatted()
    {
        $permissions = $this->getAllPermissions();
        $resources = [];

        foreach ($permissions as $permission) {
            // Formato: "docs.aqui:read"
            if (strpos($permission->name, ':') !== false) {
                [$resource, $actions] = explode(':', $permission->name);
                $actionsList = explode(',', $actions);

                if (!isset($resources[$resource])) {
                    $resources[$resource] = [];
                }

                $resources[$resource] = array_merge(
                    $resources[$resource],
                    $actionsList
                );
            }
        }

        return $resources;
    }
}
```

## Controllers

### app/Http/Controllers/Api/AuthController.php

```php
<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    /**
     * Login
     */
    public function login(Request $request)
    {
        $request->validate([
            'email' => 'required|email',
            'password' => 'required',
        ]);

        $user = User::where('email', $request->email)->first();

        if (!$user || !Hash::check($request->password, $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['As credenciais fornecidas estão incorretas.'],
            ]);
        }

        // Revoga tokens antigos
        $user->tokens()->delete();

        // Cria novo token
        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'user' => $user->load('roles'),
            'token' => $token,
        ]);
    }

    /**
     * Logout
     */
    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'message' => 'Logout realizado com sucesso',
        ]);
    }

    /**
     * Usuário autenticado
     */
    public function me(Request $request)
    {
        return response()->json([
            'user' => $request->user()->load('roles'),
        ]);
    }

    /**
     * Registro
     */
    public function register(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => 'required|string|min:8|confirmed',
        ]);

        $user = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'password' => Hash::make($request->password),
        ]);

        // Atribui role padrão
        $user->assignRole('viewer');

        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'user' => $user->load('roles'),
            'token' => $token,
        ], 201);
    }

    /**
     * Esqueci a senha
     */
    public function forgotPassword(Request $request)
    {
        $request->validate(['email' => 'required|email']);

        // Implementar lógica de reset de senha
        // Password::sendResetLink($request->only('email'));

        return response()->json([
            'message' => 'Link de recuperação enviado para o email',
        ]);
    }
}
```

### app/Http/Controllers/Api/ACLController.php

```php
<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AccessRequest;
use Illuminate\Http\Request;

class ACLController extends Controller
{
    /**
     * Retorna permissões do usuário autenticado
     */
    public function permissions(Request $request)
    {
        $user = $request->user();

        $roles = $user->roles->pluck('name')->toArray();
        $resources = $user->getAllPermissionsFormatted();

        return response()->json([
            'permissions' => [
                'roles' => $roles,
                'resources' => $resources,
            ],
        ]);
    }

    /**
     * Verifica se o usuário pode acessar um recurso
     */
    public function can(Request $request)
    {
        $request->validate([
            'resource' => 'required|string',
            'action' => 'required|string',
        ]);

        $user = $request->user();
        $resource = $request->resource;
        $action = $request->action;

        // Admin tem acesso total
        if ($user->hasRole('admin')) {
            return response()->json(['can' => true]);
        }

        // Verifica permissão específica
        $permission = "{$resource}:{$action}";
        $can = $user->hasPermissionTo($permission);

        // Se não tem permissão direta, verifica wildcard
        if (!$can) {
            $wildcardResource = preg_replace('/\.[^.]*$/', '.*', $resource);
            $wildcardPermission = "{$wildcardResource}:{$action}";
            $can = $user->hasPermissionTo($wildcardPermission);
        }

        return response()->json(['can' => $can]);
    }

    /**
     * Solicita acesso a um recurso
     */
    public function requestAccess(Request $request)
    {
        $request->validate([
            'resource' => 'required|string',
            'reason' => 'required|string|max:500',
        ]);

        $accessRequest = AccessRequest::create([
            'user_id' => $request->user()->id,
            'resource' => $request->resource,
            'reason' => $request->reason,
            'status' => 'pending',
        ]);

        // Notificar admins
        // Notification::send(User::role('admin')->get(), new AccessRequestNotification($accessRequest));

        return response()->json([
            'message' => 'Solicitação de acesso enviada',
            'request' => $accessRequest,
        ], 201);
    }

    /**
     * Lista solicitações de acesso pendentes (apenas admins)
     */
    public function listAccessRequests(Request $request)
    {
        $this->authorize('viewAny', AccessRequest::class);

        $requests = AccessRequest::with('user')
            ->where('status', 'pending')
            ->latest()
            ->paginate(20);

        return response()->json($requests);
    }

    /**
     * Aprova/Rejeita solicitação de acesso (apenas admins)
     */
    public function resolveAccessRequest(Request $request, AccessRequest $accessRequest)
    {
        $this->authorize('update', $accessRequest);

        $request->validate([
            'status' => 'required|in:approved,rejected',
        ]);

        $accessRequest->update([
            'status' => $request->status,
            'resolved_by' => $request->user()->id,
            'resolved_at' => now(),
        ]);

        // Se aprovado, concede a permissão
        if ($request->status === 'approved') {
            $user = $accessRequest->user;
            $permission = "{$accessRequest->resource}:read";

            if (!$user->hasPermissionTo($permission)) {
                $user->givePermissionTo($permission);
            }
        }

        return response()->json([
            'message' => 'Solicitação processada',
            'request' => $accessRequest,
        ]);
    }
}
```

## Models Adicionais

### app/Models/AccessRequest.php

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AccessRequest extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'resource',
        'reason',
        'status',
        'resolved_by',
        'resolved_at',
    ];

    protected $casts = [
        'resolved_at' => 'datetime',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function resolver()
    {
        return $this->belongsTo(User::class, 'resolved_by');
    }
}
```

### Migration

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::create('access_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->string('resource');
            $table->text('reason');
            $table->enum('status', ['pending', 'approved', 'rejected'])->default('pending');
            $table->foreignId('resolved_by')->nullable()->constrained('users');
            $table->timestamp('resolved_at')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'status']);
        });
    }

    public function down()
    {
        Schema::dropIfExists('access_requests');
    }
};
```

## Rotas

### routes/api.php

```php
<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ACLController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    // Autenticação
    Route::prefix('auth')->group(function () {
        Route::post('/login', [AuthController::class, 'login']);
        Route::post('/register', [AuthController::class, 'register']);
        Route::post('/forgot-password', [AuthController::class, 'forgotPassword']);

        Route::middleware('auth:sanctum')->group(function () {
            Route::post('/logout', [AuthController::class, 'logout']);
            Route::get('/me', [AuthController::class, 'me']);
        });
    });

    // ACL
    Route::middleware('auth:sanctum')->prefix('acl')->group(function () {
        Route::get('/permissions', [ACLController::class, 'permissions']);
        Route::post('/can', [ACLController::class, 'can']);
        Route::post('/access-requests', [ACLController::class, 'requestAccess']);

        // Apenas admins
        Route::middleware('role:admin')->group(function () {
            Route::get('/access-requests', [ACLController::class, 'listAccessRequests']);
            Route::patch('/access-requests/{accessRequest}', [ACLController::class, 'resolveAccessRequest']);
        });
    });
});
```

## Seeders

### database/seeders/RolesAndPermissionsSeeder.php

```php
<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Role;
use Spatie\Permission\Models\Permission;

class RolesAndPermissionsSeeder extends Seeder
{
    public function run()
    {
        // Reset cached roles and permissions
        app()[\Spatie\Permission\PermissionRegistrar::class]->forgetCachedPermissions();

        // Criar permissões
        $permissions = [
            // Docs
            'docs.*:read',
            'docs.*:write',
            'docs.*:delete',
            'docs.aqui:read',
            'docs.aqui:write',

            // Admin
            'admin.panel:read',
            'admin.users:read',
            'admin.users:write',

            // Media
            'media:read',
            'media:write',
            'media:delete',

            // Wildcard (admin)
            '*:*',
        ];

        foreach ($permissions as $permission) {
            Permission::create(['name' => $permission, 'guard_name' => 'web']);
        }

        // Criar roles
        $admin = Role::create(['name' => 'admin']);
        $admin->givePermissionTo('*:*');

        $editor = Role::create(['name' => 'editor']);
        $editor->givePermissionTo([
            'docs.*:read',
            'docs.*:write',
            'media:read',
            'media:write',
        ]);

        $viewer = Role::create(['name' => 'viewer']);
        $viewer->givePermissionTo(['docs.*:read']);

        $guest = Role::create(['name' => 'guest']);
        // Guest não tem permissões
    }
}
```

### database/seeders/UserSeeder.php

```php
<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    public function run()
    {
        // Admin
        $admin = User::create([
            'name' => 'Administrador',
            'email' => 'admin@example.com',
            'password' => Hash::make('password'),
        ]);
        $admin->assignRole('admin');

        // Editor
        $editor = User::create([
            'name' => 'Editor',
            'email' => 'editor@example.com',
            'password' => Hash::make('password'),
        ]);
        $editor->assignRole('editor');

        // Viewer
        $viewer = User::create([
            'name' => 'Visualizador',
            'email' => 'viewer@example.com',
            'password' => Hash::make('password'),
        ]);
        $viewer->assignRole('viewer');
    }
}
```

## Middleware Personalizado

### app/Http/Middleware/CheckPermission.php

```php
<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class CheckPermission
{
    public function handle(Request $request, Closure $next, string $permission)
    {
        $user = $request->user();

        if (!$user) {
            return response()->json(['message' => 'Não autenticado'], 401);
        }

        if ($user->hasRole('admin')) {
            return $next($request);
        }

        if (!$user->hasPermissionTo($permission)) {
            return response()->json([
                'message' => 'Você não tem permissão para acessar este recurso'
            ], 403);
        }

        return $next($request);
    }
}
```

Registre no `app/Http/Kernel.php`:

```php
protected $middlewareAliases = [
    // ...
    'permission' => \App\Http\Middleware\CheckPermission::class,
];
```

Uso:

```php
Route::middleware(['auth:sanctum', 'permission:docs.aqui:write'])
    ->post('/docs/aqui', [DocController::class, 'update']);
```

## Testes

### tests/Feature/AuthTest.php

```php
<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_login()
    {
        $user = User::factory()->create([
            'email' => 'test@example.com',
            'password' => bcrypt('password'),
        ]);

        $response = $this->postJson('/api/v1/auth/login', [
            'email' => 'test@example.com',
            'password' => 'password',
        ]);

        $response->assertOk()
            ->assertJsonStructure([
                'user' => ['id', 'name', 'email'],
                'token',
            ]);
    }

    public function test_user_cannot_login_with_wrong_credentials()
    {
        $response = $this->postJson('/api/v1/auth/login', [
            'email' => 'wrong@example.com',
            'password' => 'wrongpassword',
        ]);

        $response->assertStatus(422);
    }
}
```

### tests/Feature/ACLTest.php

```php
<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;
use Spatie\Permission\Models\Permission;
use Tests\TestCase;

class ACLTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        // Criar roles e permissões
        $this->artisan('db:seed', ['--class' => 'RolesAndPermissionsSeeder']);
    }

    public function test_admin_can_access_everything()
    {
        $admin = User::factory()->create();
        $admin->assignRole('admin');

        $response = $this->actingAs($admin, 'sanctum')
            ->postJson('/api/v1/acl/can', [
                'resource' => 'any.resource',
                'action' => 'any.action',
            ]);

        $response->assertOk()
            ->assertJson(['can' => true]);
    }

    public function test_viewer_can_only_read()
    {
        $viewer = User::factory()->create();
        $viewer->assignRole('viewer');

        $responseRead = $this->actingAs($viewer, 'sanctum')
            ->postJson('/api/v1/acl/can', [
                'resource' => 'docs.aqui',
                'action' => 'read',
            ]);

        $responseWrite = $this->actingAs($viewer, 'sanctum')
            ->postJson('/api/v1/acl/can', [
                'resource' => 'docs.aqui',
                'action' => 'write',
            ]);

        $responseRead->assertOk()->assertJson(['can' => true]);
        $responseWrite->assertOk()->assertJson(['can' => false]);
    }
}
```

## Comandos Úteis

```bash
# Rodar seeders
php artisan db:seed --class=RolesAndPermissionsSeeder
php artisan db:seed --class=UserSeeder

# Limpar cache de permissões
php artisan permission:cache-reset

# Criar migration
php artisan make:migration create_access_requests_table

# Rodar testes
php artisan test --filter AuthTest
php artisan test --filter ACLTest
```

## Conclusão

Esta integração completa fornece um backend robusto para o sistema ACL do Next.js, com:
- ✅ Autenticação via Sanctum
- ✅ Sistema completo de roles e permissões
- ✅ Workflow de solicitação de acesso
- ✅ Testes automatizados
- ✅ API RESTful bem estruturada
