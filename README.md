# SaaS POS Backend — Parte 1

Backend modular para un **SaaS POS de facturación electrónica peruana**, orientado a tiendas de ropa con múltiples locales. Stack: **NestJS + TypeScript + PostgreSQL + Prisma + JWT**.

---

## Tabla de contenidos

1. [Stack](#stack)
2. [Configuración inicial](#configuración-inicial)
3. [Arquitectura y dominio](#arquitectura-y-dominio)
4. [Estructura del proyecto](#estructura-del-proyecto)
5. [API — Endpoints](#api--endpoints)
6. [Cómo probar](#cómo-probar)
7. [Desarrollo](#desarrollo)
8. [Troubleshooting](#troubleshooting)
9. [Parte 2 (pendiente)](#parte-2-pendiente)

---

## Stack

| Capa | Tecnología |
|------|------------|
| Framework | NestJS 10 |
| Lenguaje | TypeScript (strict) |
| Base de datos | PostgreSQL |
| ORM | Prisma 5 |
| Auth | JWT + bcrypt |
| Validación | class-validator |
| Documentación | Swagger (`/docs`) |

---

## Configuración inicial

### 1. Dependencias

```bash
npm install
```

### 2. PostgreSQL

Crear la base de datos:

```bash
createdb saas_pos_db
```

En Windows, usa pgAdmin o `psql` según tu instalación.

### 3. Variables de entorno

```bash
cp .env.example .env
```

Ejemplo `.env`:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/saas_pos_db"
JWT_SECRET="your-super-secret-jwt-key"
JWT_EXPIRATION=3600
NODE_ENV=development
PORT=3000
API_PREFIX=api/v1
ONBOARDING_API_KEY="change-me-onboarding-key"
```

| Variable | Descripción |
|----------|-------------|
| `DATABASE_URL` | Conexión PostgreSQL |
| `JWT_SECRET` | Obligatorio en producción |
| `JWT_EXPIRATION` | Segundos (default 3600) |
| `ONBOARDING_API_KEY` | Header `x-onboarding-key` para registrar empresas |
| `SEED_COMPANY_RUC` | RUC de la empresa demo que crea el seed |
| `ADMIN_USERNAME` | Usuario administrador inicial (solo seed, en `.env`) |
| `ADMIN_PASSWORD` | Contraseña del admin (mín. 8 caracteres, **nunca en git**) |
| `ADMIN_FULL_NAME` | Nombre visible del admin (opcional) |

### 4. Base de datos

```bash
npm run prisma:generate
npm run prisma:migrate:dev
npm run prisma:seed
```

### 5. Servidor

```bash
npm run start:dev
```

| Recurso | URL |
|---------|-----|
| API | http://localhost:3000/api/v1 |
| Swagger | http://localhost:3000/docs |

### Administrador inicial (solo `.env`)

El seed **no** incluye usuario ni contraseña en el código. Configura en tu `.env` (copia desde `.env.example`):

```env
SEED_COMPANY_RUC=20123456789
ADMIN_USERNAME=admin
ADMIN_PASSWORD=tu-password-seguro-min-8
ADMIN_FULL_NAME=Administrador del Sistema
```

Luego `npm run prisma:seed`. Login:

| Campo | Origen |
|-------|--------|
| RUC | `SEED_COMPANY_RUC` |
| Usuario | `ADMIN_USERNAME` |
| Contraseña | `ADMIN_PASSWORD` |

Si cambias `ADMIN_USERNAME` respecto al demo antiguo (`admin`), el seed elimina el usuario legado al re-ejecutarse.

---

## Arquitectura y dominio

### Capas

```
HTTP → DTOs (validación) → Controllers → Services → Prisma → PostgreSQL
```

`AuthModule` es **global** y exporta `JwtModule` + `JwtAuthGuard` para todos los módulos protegidos.

### Multi-tenancy

- Cada **empresa** (`Company`) es el tenant.
- Datos aislados por `companyId` en queries y validaciones en servicios.
- Login: **RUC + username + password** (username único por empresa, no global).
- Catálogos (`GarmentType`, `FitType`, `Color`, `Size`) son **por empresa**.
- SKU y barcode únicos **por empresa**.

### Modelo de datos (resumen)

```
Company
├── Store (code, ubigeo, active)
│   ├── User (ADMIN sin storeId | VENDEDOR con storeId)
│   └── Inventory (stock por variant + store)
│       └── InventoryMovement (ledger: IN, OUT, ADJUST, SALE, TRANSFER*)
├── GarmentType, FitType, Color, Size  (por companyId)
├── Product (modelName + tipo + fit + campos SUNAT preparatorios)
│   └── ProductVariant (color + talla + precios + SKU)
└── Inventory (variantId + storeId único)

* TRANSFER reservado para Parte 2
```

### Roles

| Rol | Alcance |
|-----|---------|
| **ADMIN** | Empresa completa: usuarios, locales, productos, variantes, inventario, ajustes ADJUST |
| **VENDEDOR** | Solo su `storeId`: consultar inventario y movimientos IN/OUT/SALE en su local |

Decoradores: `@Auth()`, `@Roles('ADMIN')`, `@CurrentUser()`.

### Autenticación

```http
POST /api/v1/auth/login
{ "ruc": "20123456789", "username": "<ADMIN_USERNAME>", "password": "<ADMIN_PASSWORD>" }
```

Respuesta: `accessToken`, `tokenType`, `expiresIn`.

JWT payload: `sub`, `username`, `role`, `companyId`, `storeId`.

### Inventario y stock

- El **stock no se edita** con `PATCH` directo.
- Cambios de stock vía `POST /inventory/:id/stock-adjustments` → crea `InventoryMovement` y actualiza `stock` en transacción.
- `PATCH /inventory/:id` solo actualiza `minimumStock`.
- `ADJUST`: `quantity` = **stock final deseado** (solo ADMIN).

### Seed

Crea por empresa demo:

- Empresa con datos fiscales básicos
- Local `LOC-01` — Tienda Principal
- Usuario ADMIN desde variables `ADMIN_*` en `.env`
- Catálogos: 5 tipos prenda, 5 fits, 6 colores, 6 tallas

Para crear productos en API necesitas copiar IDs de catálogo desde **Prisma Studio** (aún no hay endpoints de listado de catálogos).

---

## Estructura del proyecto

```
src/
├── modules/
│   ├── auth/              # Login, profile, JwtModule global
│   ├── companies/         # Onboarding + empresa del tenant
│   ├── stores/            # Locales
│   ├── users/             # Usuarios por empresa
│   ├── products/          # Prenda base
│   ├── product-variants/  # Color + talla + precio
│   └── inventory/         # Stock + movimientos
├── common/
│   ├── guards/            # jwt-auth, onboarding, role
│   ├── decorators/        # @Auth, @Roles, @CurrentUser
│   ├── utils/             # ruc.validator, tenancy
│   └── filters/
├── config/
├── prisma/prisma.service.ts
├── app.module.ts
└── main.ts

prisma/
├── schema.prisma
├── migrations/
└── seed.ts

saas-pos-backend-part1.postman_collection.json
```

---

## API — Endpoints

Prefijo: `/api/v1`

### Auth

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| POST | `/auth/login` | No | Login RUC + usuario |
| GET | `/auth/profile` | JWT | Perfil del usuario actual |

### Companies

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| POST | `/companies` | `x-onboarding-key` | Registrar empresa |
| GET | `/companies/me` | JWT | Empresa del token |
| PATCH | `/companies/:id` | JWT ADMIN | Actualizar **solo** empresa propia |

### Stores

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| POST | `/stores` | ADMIN | Crear local |
| GET | `/stores` | JWT | Listar locales de la empresa |
| GET | `/stores/:id` | JWT | Detalle |
| PATCH | `/stores/:id` | ADMIN | Actualizar |
| PATCH | `/stores/:id/deactivate` | ADMIN | Desactivar (soft) |

### Users

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| POST | `/users` | ADMIN | Crear (VENDEDOR requiere `storeId`) |
| GET | `/users` | ADMIN | Listar |
| GET | `/users/:id` | ADMIN | Detalle |
| PATCH | `/users/:id` | ADMIN | Actualizar |
| PATCH | `/users/:id/deactivate` | ADMIN | Desactivar |

### Products

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| POST | `/products` | ADMIN | Crear |
| GET | `/products` | JWT | Listar por empresa |
| GET | `/products/:id` | JWT | Detalle |
| PATCH | `/products/:id` | ADMIN | Actualizar |
| PATCH | `/products/:id/deactivate` | ADMIN | Desactivar |

Body crear (ejemplo):

```json
{
  "garmentTypeId": "...",
  "fitTypeId": "...",
  "modelName": "Polo Oversize Ángel",
  "description": "Polera premium",
  "unitCode": "NIU",
  "sunatProductCode": null
}
```

### Product variants

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| POST | `/product-variants` | ADMIN | Crear variante |
| GET | `/product-variants` | JWT | Listar por empresa |
| GET | `/product-variants/:id` | JWT | Detalle |
| PATCH | `/product-variants/:id` | ADMIN | Actualizar |
| PATCH | `/product-variants/:id/deactivate` | ADMIN | Desactivar |

```json
{
  "productId": "...",
  "colorId": "...",
  "sizeId": "...",
  "sku": "POLO-NEG-M",
  "barcode": "7501234567890",
  "retailPrice": 59.9,
  "wholesalePrice": 45,
  "costPrice": 30,
  "priceIncludesIgv": true
}
```

### Inventory

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| POST | `/inventory` | ADMIN | Crear fila stock (suele iniciar en 0) |
| GET | `/inventory` | JWT | Listar (VENDEDOR: solo su local) |
| GET | `/inventory?storeId=` | JWT | Filtrar por local |
| GET | `/inventory/:id` | JWT | Detalle |
| PATCH | `/inventory/:id` | ADMIN | Solo `minimumStock` |
| POST | `/inventory/:id/stock-adjustments` | ADMIN / VENDEDOR* | Movimiento de stock |
| GET | `/inventory/:id/movements` | JWT | Historial |

\* VENDEDOR solo en su `storeId`; `ADJUST` solo ADMIN.

**Stock adjustment:**

```json
{
  "type": "IN",
  "quantity": 50,
  "notes": "Ingreso inicial"
}
```

Tipos: `IN`, `OUT`, `SALE`, `ADJUST`, `TRANSFER` (este último devuelve error hasta Parte 2).

---

## Cómo probar

### Swagger

1. `npm run start:dev`
2. Abrir http://localhost:3000/docs
3. `POST /auth/login` con RUC + credenciales
4. **Authorize** → `Bearer <token>`
5. Probar endpoints

### Postman (recomendado para Parte 1)

1. Importar `saas-pos-backend-part1.postman_collection.json`
2. Variables de colección:
   - `baseUrl` = `http://localhost:3000/api/v1`
   - `onboardingApiKey` = valor de `.env`
   - `ruc` = `20123456789`
   - Tras seed: `garmentTypeId`, `fitTypeId`, `colorId`, `sizeId` desde Prisma Studio
3. Ejecutar **Auth → Login** (guarda token)
4. **Auth → Get Profile** (guarda `companyId`, `storeId`)
5. Carpeta **Flujo E2E Part 1** con Collection Runner (con IDs de catálogo configurados)

### cURL

```bash
# Login
curl -s -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"ruc":"20123456789","username":"TU_ADMIN","password":"TU_PASSWORD"}'

# Perfil (reemplaza TOKEN)
curl -s http://localhost:3000/api/v1/auth/profile \
  -H "Authorization: Bearer TOKEN"
```

### Prisma Studio

```bash
npm run prisma:studio
```

http://localhost:5555 — útil para ver IDs de catálogos y datos por tenant.

---

## Desarrollo

### Comandos

```bash
npm run start:dev          # Desarrollo con watch
npm run build              # Compilar
npm run start:prod         # Producción

npm run prisma:generate
npm run prisma:migrate:dev
npm run prisma:migrate:prod
npm run prisma:seed
npm run prisma:studio
npm run prisma:reset       # Solo desarrollo: borra y re-seed
```

### Patrón tenancy en servicios

```typescript
const resource = await this.prisma.product.findFirst({
  where: { id, companyId },
});
if (!resource) throw new NotFoundException('Product not found');
```

### Validar RUC al registrar empresa

`CompaniesService` usa `isValidPeruvianRuc()` (módulo 11, prefijos 10/20).

### Agregar un endpoint

1. DTO en `modules/<modulo>/dtos/`
2. Método en `*.service.ts` con filtro `companyId`
3. Ruta en `*.controller.ts` con `@Auth()` / `@Roles()`
4. Verificar en Swagger

---

## Troubleshooting

### Puerto en uso

Cambiar `PORT` en `.env` (ej. `3001`).

### No conecta a PostgreSQL

- Verificar `DATABASE_URL`
- Servicio PostgreSQL activo
- `npm run prisma:migrate:dev`

### `Nest can't resolve dependencies of JwtAuthGuard`

`AuthModule` debe ser `@Global()` y exportar `JwtAuthGuard` (ya configurado en este repo).

### Token inválido

- Expira según `JWT_EXPIRATION`
- Volver a hacer login
- Header: `Authorization: Bearer <token>`

### 403 Forbidden

- Endpoint requiere `ADMIN`
- O `ADJUST` de inventario con usuario `VENDEDOR`

### 400 al crear producto / variante

- IDs de `garmentTypeId`, `colorId`, etc. deben pertenecer a **tu** `companyId` (copiar desde Prisma Studio post-seed)

### Prisma CLI versión incorrecta

Usar scripts del proyecto (`npm run prisma:*`), no `npx prisma` global (puede ser v7 incompatible con este schema).

### Migración desde schema antiguo

Si tenías BD previa a la refactorización Parte 1:

```bash
npm run prisma:reset   # solo desarrollo
npm run prisma:seed
```

---

## Parte 2 (pendiente)

- Integración SUNAT / UBL
- Ventas, carrito, pagos, caja
- Series y correlativos por local
- Transferencias entre locales (`TRANSFER`)
- Reportes y dashboards
- API de catálogos (colores, tallas, etc.)
- Rol operador de plataforma (`SUPER_ADMIN`)

---

## Licencia

PROPRIETARY — Todos los derechos reservados.
