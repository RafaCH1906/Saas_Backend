# SaaS POS Backend - Guía Completa

Sistema POS/E-invoicing para tiendas de ropa peruanas construido con **NestJS + TypeScript + PostgreSQL + Prisma**.

---

## 📋 Tabla de Contenidos

1. [Stack Tecnológico](#stack-tecnológico)
2. [Configuración Inicial](#configuración-inicial)
3. [Cómo Funciona](#cómo-funciona)
4. [Estructura del Proyecto](#estructura-del-proyecto)
5. [Endpoints Principales](#endpoints-principales)
6. [Cómo Probar los Endpoints](#cómo-probar-los-endpoints)
7. [Guía de Desarrollo](#guía-de-desarrollo)
8. [Troubleshooting](#troubleshooting)

---

## Stack Tecnológico

```
Backend:        NestJS 10
Language:       TypeScript (strict mode)
Database:       PostgreSQL
ORM:            Prisma
Auth:           JWT + bcrypt
Validation:     class-validator + class-transformer
API Docs:       Swagger/OpenAPI
HTTP:           REST API
```

---

## Configuración Inicial

### 1. Instalación de Dependencias

```bash
npm install
```

### 2. Configurar PostgreSQL

**macOS (Homebrew)**
```bash
brew services start postgresql
```

**Ubuntu/Debian**
```bash
sudo systemctl start postgresql
```

**Windows**
```bash
pg_ctl -D "C:\Program Files\PostgreSQL\15\data" start
```

Crear base de datos:
```bash
createdb saas_pos_db
```

### 3. Variables de Entorno

Copiar y editar `.env`:
```bash
cp .env.example .env
```

Archivo `.env`:
```env
DATABASE_URL="postgresql://user:password@localhost:5432/saas_pos_db"
JWT_SECRET="your-super-secret-jwt-key"
JWT_EXPIRATION=3600
NODE_ENV=development
PORT=3000
```

### 4. Inicializar Base de Datos

```bash
# Generar Prisma Client
npm run prisma:generate

# Ejecutar migraciones
npm run prisma:migrate:dev

# Cargar datos iniciales (admin, colores, tallas, etc)
npm run prisma:seed
```

### 5. Iniciar Servidor

```bash
# Desarrollo (watch mode)
npm run start:dev

# Producción
npm run build
npm run start:prod
```

El servidor estará disponible en:
- API: `http://localhost:3000/api/v1`
- Swagger Docs: `http://localhost:3000/docs`

---

## Cómo Funciona

### Arquitectura General

El sistema sigue una arquitectura **modular en capas**:

```
DTOs → Controllers → Services → Prisma ORM → PostgreSQL
```

Cada módulo es independiente y contiene:
- **DTO** (Data Transfer Objects): Validación de entrada
- **Controller**: Enrutamiento HTTP y decoradores
- **Service**: Lógica de negocio
- **Module**: Configuración e inyección de dependencias

### Flujo de Autenticación

```
1. POST /auth/login
   └─ Usuario envía username + password
   
2. AuthService.login()
   └─ Valida credenciales contra BD
   └─ Hash con bcrypt
   
3. JwtService.sign()
   └─ Genera token JWT
   └─ Payload: { sub, username, role, companyId, storeId }
   └─ Expira en 3600 segundos
   
4. Response: accessToken + expiresIn
   
5. Cliente guarda token en: Authorization: Bearer <token>

6. JwtAuthGuard
   └─ En cada petición protegida, valida token
   └─ Extrae usuario y lo asigna a request.user
```

### Modelo de Datos

El sistema maneja entidades relacionadas:

```
Company (Empresa)
├── Stores (Sucursales)
│   ├── Users (Usuarios por sucursal)
│   └── Inventory (Stock por sucursal)
├── Products (Prendas base)
│   └── ProductVariants (Variantes = Color + Talla + Precio)
│       └── Inventory (Stock de cada variante por sucursal)
└── Atributos
    ├── GarmentType (5: Polo, Polera, Camisa, Pantalón, Shorts)
    ├── FitType (5: Oversize, Boxyfit, Regular, Slim, Comfort)
    ├── Color (10 colores)
    └── Size (7 tallas: XS, S, M, L, XL, XXL, XXXL)
```

### Control de Acceso

El sistema tiene dos roles:

| Role | Permisos |
|------|----------|
| **ADMIN** | Crear/editar/eliminar usuarios, productos, variantes, inventario |
| **VENDEDOR** | Ver productos, actualizar inventario, procesar ventas (Parte 2) |

Se implementa con:
- `@Auth()` - Requiere JWT válido
- `@Roles('ADMIN')` - Requiere rol específico
- `@CurrentUser()` - Inyecta usuario actual en controlador

### Multi-tenancy

Cada empresa tiene sus propios datos:
- Productos y variantes
- Sucursales y usuarios
- Inventario independiente

El aislamiento se garantiza en las queries filtrando por `companyId`.

### Datos Iniciales (Seed)

Automáticamente se crean:

- 1 Empresa: "Tiendas Fashion Perú"
- 1 Sucursal: "Tienda Principal"
- 1 Usuario Admin: username=`admin`, password=`admin123`
- 5 Tipos de Prenda (Polo, Polera, etc)
- 5 Tipos de Ajuste (Oversize, Regular, etc)
- 10 Colores base
- 7 Tallas (XS a XXXL)

---

## Estructura del Proyecto

```
src/
│
├── modules/                    # 7 módulos de negocio
│   ├── auth/                   # Autenticación y JWT
│   │   ├── dtos/auth.dto.ts
│   │   ├── auth.controller.ts
│   │   ├── auth.service.ts
│   │   └── auth.module.ts
│   ├── users/                  # CRUD de Usuarios
│   ├── companies/              # Gestión de Empresas (multi-tenant)
│   ├── stores/                 # Gestión de Sucursales
│   ├── products/               # CRUD de Prendas base
│   ├── product-variants/       # Variantes (Color + Talla + Precio)
│   └── inventory/              # Stock por sucursal
│
├── common/                     # Componentes compartidos
│   ├── guards/
│   │   ├── jwt-auth.guard.ts  # Valida JWT tokens
│   │   └── role.guard.ts      # Valida roles (ADMIN, VENDEDOR)
│   ├── decorators/
│   │   ├── auth.decorator.ts  # @Auth() - JWT + Bearer
│   │   ├── current-user.decorator.ts  # @CurrentUser() - Usuario actual
│   │   └── roles.decorator.ts # @Roles() - Metadata de roles
│   ├── filters/
│   │   └── http-exception.filter.ts  # Manejo global de errores
│   └── exceptions/             # Excepciones personalizadas
│
├── config/                     # Configuración
│   ├── database.config.ts      # PostgreSQL + Prisma
│   ├── jwt.config.ts           # JWT secret y expiración
│   └── swagger.config.ts       # Documentación OpenAPI
│
├── prisma/
│   └── prisma.service.ts       # Servicio Prisma Client
│
├── app.module.ts               # Módulo raíz
└── main.ts                     # Bootstrap de aplicación

prisma/
├── schema.prisma               # Schema de BD (12 entidades)
└── seed.ts                     # Script de datos iniciales
```

---

## Endpoints Principales

### 🔐 Autenticación (Auth)

**Login**
```http
POST /api/v1/auth/login
Content-Type: application/json

{
  "username": "admin",
  "password": "admin123"
}

Response 200:
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "tokenType": "Bearer",
  "expiresIn": 3600
}
```

**Obtener Perfil**
```http
GET /api/v1/auth/profile
Authorization: Bearer <accessToken>

Response 200:
{
  "id": "clhvxyz123",
  "username": "admin",
  "fullName": "Administrador",
  "role": "ADMIN",
  "companyId": "clhvxyz456",
  "active": true
}
```

---

### 👥 Usuarios (Users)

**Crear Usuario** (ADMIN)
```http
POST /api/v1/users
Authorization: Bearer <token>
Content-Type: application/json

{
  "username": "juan.perez",
  "password": "123456",
  "fullName": "Juan Pérez García",
  "role": "VENDEDOR",
  "storeId": "clhvxyz789"
}

Response 201: UserResponseDto
```

**Listar Usuarios**
```http
GET /api/v1/users
Authorization: Bearer <token>

Response 200: UserResponseDto[]
```

**Obtener Usuario por ID**
```http
GET /api/v1/users/:id
Authorization: Bearer <token>

Response 200: UserResponseDto
```

**Actualizar Usuario** (ADMIN)
```http
PATCH /api/v1/users/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "fullName": "Juan Pérez García - Updated",
  "active": true
}

Response 200: UserResponseDto
```

**Eliminar Usuario** (ADMIN)
```http
DELETE /api/v1/users/:id
Authorization: Bearer <token>

Response 204: (No content)
```

---

### 👕 Productos (Products)

**Crear Producto** (ADMIN)
```http
POST /api/v1/products
Authorization: Bearer <token>
Content-Type: application/json

{
  "garmentTypeId": "clhvxyz123",
  "fitTypeId": "clhvxyz124",
  "modelName": "Ángel",
  "description": "Polera premium de algodón 100%"
}

Response 201: ProductResponseDto
```

**Listar Productos**
```http
GET /api/v1/products
Authorization: Bearer <token>

Response 200: ProductResponseDto[]
```

**Obtener Producto por ID**
```http
GET /api/v1/products/:id
Authorization: Bearer <token>

Response 200: ProductResponseDto
```

---

### 🎨 Variantes de Producto (Product Variants)

**Crear Variante** (ADMIN)
```http
POST /api/v1/product-variants
Authorization: Bearer <token>
Content-Type: application/json

{
  "productId": "clhvxyz123",
  "colorId": "clhvxyz124",
  "sizeId": "clhvxyz125",
  "sku": "POL-ANG-OVER-BLK-M",
  "barcode": "7501234567890",
  "retailPrice": "59.99",
  "wholesalePrice": "35.00"
}

Response 201: ProductVariantResponseDto
```

**Listar Variantes**
```http
GET /api/v1/product-variants
Authorization: Bearer <token>

Response 200: ProductVariantResponseDto[]
```

---

### 📦 Inventario (Inventory)

**Crear Inventario** (ADMIN)
```http
POST /api/v1/inventory
Authorization: Bearer <token>
Content-Type: application/json

{
  "variantId": "clhvxyz123",
  "storeId": "clhvxyz124",
  "stock": 50,
  "minimumStock": 10
}

Response 201: InventoryResponseDto
```

**Listar Inventario**
```http
GET /api/v1/inventory
Authorization: Bearer <token>

Response 200: InventoryResponseDto[]
```

**Listar por Sucursal**
```http
GET /api/v1/inventory?storeId=clhvxyz124
Authorization: Bearer <token>

Response 200: InventoryResponseDto[]
```

**Actualizar Stock** (ADMIN, VENDEDOR)
```http
PATCH /api/v1/inventory/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "stock": 35,
  "minimumStock": 5
}

Response 200: InventoryResponseDto
```

---

## Cómo Probar los Endpoints

### Opción 1: Swagger (Recomendado)

1. Iniciar servidor: `npm run start:dev`
2. Abrir `http://localhost:3000/docs`
3. Hacer clic en "Authorize" e ingresar token
4. Probar endpoints directamente desde la interfaz

### Opción 2: Postman

1. Importar colección: `saas-pos-backend-part1.postman_collection.json`
2. Configurar variables de entorno:
   - `baseUrl`: `http://localhost:3000/api/v1`
   - `accessToken`: Se obtiene automáticamente después de login
3. Ejecutar requests por colecciones

### Opción 3: cURL en Terminal

**Login y guardar token:**
```bash
TOKEN=$(curl -s -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}' \
  | jq -r '.accessToken')

echo "Token: $TOKEN"
```

**Usar token en peticiones:**
```bash
curl -X GET http://localhost:3000/api/v1/auth/profile \
  -H "Authorization: Bearer $TOKEN"
```

**Crear usuario:**
```bash
curl -X POST http://localhost:3000/api/v1/users \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "username": "juan.perez",
    "password": "123456",
    "fullName": "Juan Pérez",
    "role": "VENDEDOR",
    "storeId": "clhvxyz789"
  }'
```

### Opción 4: Prisma Studio (Visualizar BD)

```bash
npm run prisma:studio
```

Abre `http://localhost:5555` - interfaz gráfica para explorar y editar la base de datos.

---

## Guía de Desarrollo

### Agregar un Nuevo Endpoint

**Ejemplo: Cambiar contraseña de usuario**

#### 1. Crear DTO

```typescript
// src/modules/users/dtos/user.dto.ts
export class ChangePasswordDto {
  @IsString()
  @MinLength(6)
  newPassword: string;
}
```

#### 2. Agregar Método en Service

```typescript
// src/modules/users/users.service.ts
async changePassword(userId: string, newPassword: string): Promise<void> {
  const passwordHash = await bcrypt.hash(newPassword, 10);
  await this.prisma.user.update({
    where: { id: userId },
    data: { passwordHash },
  });
}
```

#### 3. Agregar Ruta en Controller

```typescript
// src/modules/users/users.controller.ts
@Patch(':id/password')
@Auth()
@Roles('ADMIN')
async changePassword(
  @Param('id') id: string,
  @Body() dto: ChangePasswordDto,
) {
  return this.usersService.changePassword(id, dto.newPassword);
}
```

#### 4. Probar en Swagger

Los cambios se reflejan automáticamente en `http://localhost:3000/docs`

### Patrones Comunes

**Validar que recurso pertenece a la empresa**
```typescript
async findOne(id: string, companyId: string) {
  const resource = await this.prisma.resource.findFirst({
    where: { id, companyId },
  });
  if (!resource) throw new NotFoundException();
  return resource;
}
```

**Usar el usuario actual del JWT**
```typescript
@Get('my-products')
@Auth()
async getMyCompanyProducts(@CurrentUser() user: any) {
  return this.service.findByCompany(user.companyId);
}
```

**Validar dependencias antes de crear**
```typescript
async create(companyId: string, dto: CreateDto) {
  const dependency = await this.prisma.dependency.findUnique({
    where: { id: dto.dependencyId },
  });
  if (!dependency) throw new BadRequestException('Not found');
  
  return this.prisma.resource.create({
    data: { companyId, ...dto },
  });
}
```

### Convenciones de Código

✅ Nombres en camelCase: `findUserById`, `userValidation`
✅ Tipado explícito en servicios: `async findAll(id: string): Promise<UserDto[]>`
✅ Excepciones específicas: `NotFoundException`, `BadRequestException`
✅ DTOs con validadores: `@IsString()`, `@IsEmail()`, `@MinLength(6)`
✅ Async/await para operaciones asincrónicas

### Comandos Útiles

```bash
# Desarrollo
npm run start:dev          # Watch mode con cambios en vivo
npm run start:debug        # Con debugger attachable

# Prisma
npm run prisma:generate   # Regenerar Prisma Client
npm run prisma:migrate:dev # Crear y aplicar migración
npm run prisma:studio     # Abrir GUI de BD
npm run prisma:reset      # Limpiar BD y re-seed (SOLO desarrollo)

# Build
npm run build             # Compilar a dist/
npm run start:prod        # Ejecutar en producción
```

---

## Troubleshooting

### ❌ Puerto 3000 en uso

```bash
# Encontrar proceso
lsof -i :3000  # macOS/Linux

# Cambiar puerto en .env
PORT=3001
```

### ❌ Error de conexión a PostgreSQL

```bash
# Verificar variable de entorno
cat .env | grep DATABASE_URL

# Conectar a BD manualmente
psql -U user -d saas_pos_db -c "SELECT 1"

# Recrear migraciones
npm run prisma:reset
```

### ❌ Cambios en schema.prisma no aplican

```bash
# Regenerar Prisma Client
npm run prisma:generate

# Ejecutar nueva migración
npm run prisma:migrate:dev
```

### ❌ Token inválido o expirado

- Token expira en 3600 segundos (1 hora)
- Hacer login nuevamente: `POST /auth/login`
- Guardar nuevo token y usarlo en `Authorization: Bearer <token>`

### ❌ Error 403 Forbidden

- El endpoint requiere rol ADMIN
- El usuario actual es VENDEDOR
- Cambiar rol en BD o usar usuario admin

---

## Recursos Útiles

- [NestJS Documentación](https://docs.nestjs.com)
- [Prisma Documentación](https://www.prisma.io/docs)
- [TypeScript Handbook](https://www.typescriptlang.org/docs)
- [JWT.io - Verificar tokens](https://jwt.io)
- [REST API Best Practices](https://restfulapi.net)

---

## Notas Importantes

✅ TypeScript `strict: true` habilitado
✅ Arquitectura modular escalable
✅ JWT con expiración configurable
✅ Contraseñas hasheadas con bcrypt (10 rounds)
✅ Prisma ORM con relaciones tipadas
✅ Swagger/OpenAPI documentado automáticamente
✅ Validación global de DTOs
✅ Control de acceso basado en roles (RBAC)
✅ Aislamiento multi-tenant por companyId
✅ Manejo global de errores

---

## Parte 1 - Lo que NO está implementado

❌ SUNAT integration
❌ Generación de PDF/XML
❌ Carrito de compras
❌ Módulo de ventas
❌ Pagos y cobros
❌ Caja registradora
❌ Reportes
❌ Transferencias de stock
❌ Dashboards

Estos se implementarán en Parte 2+.

---

## Licencia

PROPRIETARY - Todos los derechos reservados
