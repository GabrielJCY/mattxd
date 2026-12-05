# Contexto del Software — Matt Bolivia

> Documento generado a partir de la revisión del código fuente (diciembre 2026).
> Describe el contexto, los alcances, la arquitectura de carpetas y la funcionalidad de cada módulo.

---

## 1. Contexto del software

**Matt Bolivia** (`matt-bolivia`, versión `0.1.0`) es una aplicación web full-stack que combina:

- Una **tienda en línea (e-commerce)** de ropa para hombre y mujer.
- Un **sistema de gestión empresarial (ERP/POS ligero)** para administración, inventario multi-sede y ventas.
- Una **app de punto de venta para vendedoras**, optimizada para móvil, con lector de códigos QR.
- Una **PWA** instalable (manifest + viewport móvil), pensada también para empaquetarse como APK.

El sistema opera con **tres sedes físicas** identificadas por ID:

| ID | Sede | Rol |
|----|------|-----|
| 2 | Tumusla | Tienda / punto de venta |
| 3 | Illampu | Tienda / punto de venta |
| 4 | Almacén Central | Stock maestro, distribución |

La lógica de negocio gira alrededor de: catálogo de productos con variantes (modelos por talla/color), stock por sucursal, traspasos desde el almacén, ventas (QR o directa), pedidos, promociones, reseñas, likes/favoritos y auditoría de acciones administrativas.

---

## 2. Alcances

### 2.1 Alcance funcional (lo que sí hace)

**Cara pública (clientes)**
- Home con hero, bento grid de categorías, anuncios/popup promocional, flash sale y productos destacados.
- Catálogo de productos con búsqueda por texto, filtro por categoría y filtro por género (Hombre/Mujer/Unisex).
- Detalle de producto: galería de imágenes, variantes (talla/color), guía de tallas, botón de WhatsApp, reseñas y "me gusta".
- Registro e inicio de sesión de clientes.
- Perfil de cliente: datos personales, cambio de contraseña, favoritos y cierre de sesión.
- Página de tiendas/sucursales con dirección, teléfono, horario y enlace a Google Maps.
- Registro de "intención de pedido" (pedido pendiente) para que el admin lo gestione.

**Panel administrativo (`/admin`)**
- Dashboard con métricas en vivo: ingresos, pedidos pendientes, alertas de stock, productos, categorías, movimientos, clientes, reseñas, likes, anuncios y administradores.
- CRUD de categorías, productos, modelos/variantes, imágenes, anuncios, clientes, empleados, tiendas/sucursales y administradores.
- Gestión de pedidos: cambio de estado, selección de modelo, registro de pago y entrega.
- Historial de ventas con filtros por fecha, anulación de ventas, reporte PDF y ranking de productos.
- Control de stock por sede y traspasos Almacén → Tienda (con doble registro de movimiento).
- Inventario EOQ: modelo probabilístico de revisión continua `(Q, R)` por variante y sucursal.
- Papelera: archivado lógico y restauración de registros (productos, categorías, modelos, imágenes, sucursales, empleados, clientes, admins, anuncios).
- Auditoría: bitácora de acciones administrativas con filtros y paginación.
- Reportes: top productos, top empleados, top devoluciones/anulaciones.
- Exportación de respaldo: volcado SQL completo y reporte Excel multi-hoja.

**App de vendedora (`/vendedora/[id]`)**
- Dashboard de sede con accesos a stock, escaneo QR e historial.
- Consulta de stock de la sede por género, producto y variante.
- Escaneo de QR con la cámara (`html5-qrcode`) que abre el detalle del producto.
- Selección de variante, cálculo de descuento promocional y registro de venta.
- Registro de venta vía API (`/api/ventas/registrar`) con validación y descuento de stock.

**Operación y seguridad**
- Autenticación dual: Google OAuth (NextAuth) y login manual con correo/contraseña (cookie `matt_session`).
- Roles: `admin`, `vendedor` (empleado), `cliente`, `registro_incompleto`.
- Middleware de protección de rutas y redirección por rol.
- Segunda barrera para el panel admin (`AdminGuard`) con clave adicional.
- Auditoría de operaciones críticas y papelera con expiración de 1 día.
- Respaldos de base de datos y Excel.

### 2.2 Fuera de alcance / limitaciones conocidas

- No hay pasarela de pago real: los métodos se limitan a `Efectivo` y `QR`, con registro manual.
- No hay carrito de compras completo ni checkout transaccional; el flujo público registra "intención de pedido".
- El esquema SQL no está versionado en el repositorio (no hay migraciones ni archivo `.sql` de creación); se infiere de las consultas.
- La cookie `matt_session` no está firmada ni cifrada (solo `httpOnly`); es adecuada para prototipo, no para producción sin endurecer.
- `AdminGuard` incluye una clave hardcodeada de respaldo (`admin123`) además de la verificación contra la BD.
- Algunos endpoints usan extensión `.tsx` en lugar de `.ts` (`route.tsx`), lo que puede no ser reconocido por el enrutador de Next.js.
- No hay tests automatizados ni pipeline CI/CD en el repositorio.
- El archivo `respaldo-rutas/limpiar-papelera/route.ts` está vacío y fuera de `app/`, por lo que no se ejecuta.

---

## 3. Stack tecnológico

| Área | Tecnología |
|------|------------|
| Framework | **Next.js 16.2.1** (App Router) |
| UI | **React 19.2.4**, Tailwind CSS 4, `tailwindcss-animate`, `tw-animate-css` |
| Componentes | shadcn/radix-ui, lucide-react, framer-motion, sonner (toasts) |
| Estado cliente | Zustand |
| Formularios | React Hook Form |
| Autenticación | NextAuth v4 (Google Provider) + cookie manual |
| Base de datos | **Turso / libSQL** (`@libsql/client`) |
| Imágenes | Cloudinary (`cloudinary`, `next-cloudinary`, `@vercel/blob`) |
| PDF / Excel | jsPDF + jspdf-autotable, xlsx |
| QR | `html5-qrcode` (lectura), `qrcode.react` (generación) |
| 3D / efectos | three, @react-three/fiber, @react-three/drei, @tsparticles |
| Fechas | date-fns + `Intl` con zona `America/La_Paz` |
| Lenguaje | TypeScript 5 (strict) |
| Lint | ESLint 9 + eslint-config-next |

**Alias de importación:** `@/*` → raíz del proyecto (definido en `tsconfig.json`).

---

## 4. Arquitectura general

### 4.1 Capas

```
┌─────────────────────────────────────────────────────────────┐
│  Presentación (App Router)                                  │
│  app/(publico) · app/admin · app/vendedora · app/login ...  │
│  components/ (UI reutilizable, cliente y servidor)          │
└───────────────────────────┬─────────────────────────────────┘
                            │ Server Actions / Route Handlers
┌───────────────────────────▼─────────────────────────────────┐
│  Lógica de negocio                                          │
│  app/**/actions.ts · app/api/** · src/lib/*                 │
└───────────────────────────┬─────────────────────────────────┘
                            │ @libsql/client
┌───────────────────────────▼─────────────────────────────────┐
│  Datos                                                      │
│  Turso (libSQL) — src/lib/db.ts                             │
└─────────────────────────────────────────────────────────────┘
```

- **Server Components** por defecto: las páginas consultan la base de datos directamente en el servidor.
- **Server Actions** (`"use server"`) para mutaciones (CRUD, ventas, stock, autenticación manual).
- **Route Handlers** para APIs externas/internas (NextAuth, ventas, backups, búsqueda).
- **Client Components** (`"use client"`) para interactividad (formularios, escáner QR, dashboard, gráficos).
- **Renderizado dinámico** generalizado: `export const dynamic = 'force-dynamic'` y `revalidate = 0` para datos en vivo.
- **Revalidación** explícita con `revalidatePath` tras cada mutación.

### 4.2 Autenticación y roles

Existen **dos mecanismos conviviendo**:

1. **Google OAuth (NextAuth v4)**
   - Ruta: `app/api/auth/[...nextauth]/route.ts`.
   - En el callback `jwt` se busca el correo en `admin`, `empleado` y `cliente`.
   - Se inyecta `role`, `dbId` y `sucursalId` en el token/sesión.
   - Si el correo no existe en la BD → rol `registro_incompleto` y redirección a `/registro`.

2. **Login manual (credenciales)**
   - Server Action `loginUniversal` en `app/login/actions.ts`.
   - Busca en `admin`, `empleado` y `cliente`, compara con `bcrypt`.
   - Crea cookie `matt_session` con `{ id, role }` (7 días, `httpOnly`).

**Middleware (`middleware.ts`)** unifica ambos mecanismos:
- Sin sesión → redirige a `/login` para rutas privadas.
- `registro_incompleto` → fuerza `/registro`.
- `vendedor` → no puede entrar a `/admin`, `/mi-cuenta`, `/dashboard`; se le redirige a `/vendedora/[sucursalId]`.
- `cliente` → no puede entrar a `/admin` ni `/vendedora`.
- `admin` → acceso total.

**Doble barrera admin:** `app/admin/AdminGuard.tsx` envuelve el dashboard y exige una clave adicional; guarda la verificación en `sessionStorage`.

### 4.3 Flujo de datos típico

```
Página (Server Component)
  → consulta SQL con src/lib/db.ts o src/lib/data.ts
  → renderiza datos
  → formulario/botón (Client Component)
      → Server Action (actions.ts)
          → valida + escribe en Turso
          → revalidatePath(...)
          → redirect / refresco
```

---

## 5. Estructura de carpetas y ficheros

```
mattxd/
├── app/                         # Rutas, páginas, layouts y APIs (App Router)
│   ├── (publico)/               # Route group de la tienda pública
│   ├── admin/                   # Panel administrativo
│   ├── api/                     # Route handlers (NextAuth, ventas, backups)
│   ├── auth-callback/           # Redirección post-login por rol
│   ├── login/                   # Inicio de sesión
│   ├── registro/                # Registro de clientes
│   ├── vendedora/               # App de punto de venta
│   ├── layout.tsx               # Layout raíz (fuentes, providers, toasts)
│   ├── providers.tsx            # SessionProvider de NextAuth
│   ├── globals.css              # Estilos globales / Tailwind
│   ├── manifest.json            # Manifest PWA
│   └── favicon.ico
├── components/                  # Componentes reutilizables
│   ├── home/                    # Bloques de la home
│   ├── productos/               # Componentes de detalle de producto
│   ├── ventas/                  # Selectores de venta
│   └── ui/                      # Primitivos shadcn (button, card, input, label)
├── lib/
│   └── utils.ts                 # Utilidad `cn` (clsx + tailwind-merge)
├── src/
│   └── lib/                     # Lógica de servidor y acceso a datos
│       ├── db.ts                # Cliente Turso + executeQuery
│       ├── data.ts              # Consultas de catálogo público
│       ├── actions.ts           # Acciones de perfil, likes y contraseña
│       ├── auditoria.ts         # Registro en log_auditoria
│       ├── papelera.ts          # Archivado/restauración lógica
│       └── cloudinary.ts        # Configuración de Cloudinary
├── store/
│   └── useUserStore.ts          # Estado global de usuario (Zustand)
├── public/                      # Assets estáticos (logos, fondos, imágenes)
│   └── assets/                  # Recursos gráficos adicionales
├── respaldo-rutas/              # Copia de respaldo de una ruta (no activa)
│   └── limpiar-papelera/route.ts
├── middleware.ts                # Protección de rutas por sesión/rol
├── next.config.ts               # Imágenes remotas y límite de Server Actions
├── tailwind.config.js           # Configuración de Tailwind
├── postcss.config.mjs           # PostCSS
├── eslint.config.mjs            # ESLint
├── tsconfig.json                # TypeScript + alias @/*
├── components.json              # Configuración de shadcn/ui
├── package.json / lock          # Dependencias y scripts
├── .env.local                   # Variables de entorno (no versionado)
├── AGENTS.md / CLAUDE.md        # Instrucciones para agentes de IA
└── README.md                    # README genérico de create-next-app
```

---

## 6. Descripción de carpetas y ficheros

### 6.1 Raíz del proyecto

| Fichero | Función |
|---------|---------|
| `package.json` | Nombre, scripts (`dev`, `build`, `start`, `lint`) y dependencias. |
| `next.config.ts` | Permite imágenes remotas de Cloudinary y Unsplash; límite de 4 MB para Server Actions. |
| `tsconfig.json` | TypeScript estricto, alias `@/*` → raíz, plugin de Next. |
| `middleware.ts` | Autenticación/autorización por rol y redirecciones. |
| `tailwind.config.js` | Tema, animaciones y extensiones de Tailwind. |
| `postcss.config.mjs` | Plugin `@tailwindcss/postcss`. |
| `eslint.config.mjs` | Reglas de lint de Next. |
| `components.json` | Alias y estilo de shadcn/ui. |
| `.env.local` | Credenciales de Turso, Cloudinary, Google OAuth y NextAuth. |
| `AGENTS.md` / `CLAUDE.md` | Reglas para agentes: leer docs de Next 16 antes de codificar. |
| `README.md` | Guía genérica de Next.js (no documenta el negocio). |

### 6.2 `app/` — rutas y páginas

#### Raíz

| Fichero | Función |
|---------|---------|
| `layout.tsx` | Layout global: fuentes Geist/Inter, `Providers`, `Toaster` (sonner), metadata y viewport móvil. |
| `providers.tsx` | Envuelve la app en `SessionProvider` de NextAuth. |
| `globals.css` | Variables CSS, Tailwind y estilos base. |
| `manifest.json` | PWA: nombre "Matt Bolivia Admin", standalone, icono `/logo1.png`. |
| `favicon.ico` | Icono del sitio. |

#### `app/(publico)/` — tienda pública

Route group (no altera la URL). Layout con `Navbar` y fondo oscuro.

| Ruta / fichero | Función |
|----------------|---------|
| `page.tsx` | Home: hero, marquee, bento de categorías, anuncios, flash sale, productos y tendencias. |
| `layout.tsx` | Layout público con navbar. |
| `productos/page.tsx` | Catálogo con búsqueda, filtro por categoría y género; valida el texto de búsqueda. |
| `productos/[id]/page.tsx` | Detalle de producto: datos, modelos, imágenes, reseñas, like, WhatsApp, guía de tallas. |
| `productos/[id]/InteractiveActions.tsx` | Acciones cliente: like, reseña, pedido, WhatsApp. |
| `tiendas/page.tsx` | Listado de sucursales (excluye el almacén, ID 4) con datos de contacto y mapa. |
| `perfil/page.tsx` | Perfil del cliente autenticado y menú de opciones. |
| `perfil/favoritos/page.tsx` | Productos favoritos (likes) del cliente. |
| `perfil/configuracion/page.tsx` | Edición de datos y cambio de contraseña. |

#### `app/admin/` — panel administrativo

No hay un `layout.tsx` común: cada página incluye su propia navegación. El dashboard (`/admin`) concentra el sidebar con todos los módulos.

| Ruta / fichero | Función |
|----------------|---------|
| `page.tsx` | Dashboard: obtiene métricas y renderiza `DashboardClient` dentro de `AdminGuard`. |
| `AdminGuard.tsx` | Segunda validación por clave antes de mostrar el panel. |
| `DashboardClient.tsx` | Sidebar, tarjetas de métricas, vistas por sede/género, menú de respaldos y logout. |
| `dashboard/actions.ts` | `getDashboardData`: consultas agregadas en paralelo. |
| `categorias/` | CRUD de categorías (`actions.ts`), listado, edición y eliminación. |
| `productos/` | CRUD de productos, búsqueda, filtros, impresión, tabla interactiva y papelera. |
| `productos/nuevo/` | Formulario de alta con subida de imagen a Cloudinary. |
| `productos/editar/[id]/` | Edición de producto y tabla de medidas. |
| `productos/modelos/[id]/` | Gestión de variantes (talla/color/precio), stock y galería de imágenes. |
| `productos/search/route.ts` | API de autocompletado de productos (nombre, precio mínimo/máximo). |
| `anuncios/` | CRUD de anuncios/promociones con imagen y descuento; alta y edición. |
| `clientes/` | CRUD de clientes, alta rápida y eliminación lógica. |
| `empleados/` | CRUD de empleados/vendedores (cliente con fetching a Server Actions). |
| `tiendas/` | CRUD de sucursales con imagen y enlace a Google Maps. |
| `usuarios/` | CRUD de administradores y `verifyAdminKey` para `AdminGuard`. |
| `pedido/` | Gestión de pedidos: estados, pago, entrega y selección de modelo. |
| `ventas/` | Historial de ventas, filtros por fecha, anulación, PDF, top productos y accesos a reportes. |
| `ventas/nueva/` | Formulario de venta directa (cliente, sede, variante, pago). |
| `stock/[sede]/` | Stock por sede (`almacen`, `illampu`, `tumusla`) con filtro por género. |
| `stock/actions.ts` | `asignarStock`: traspaso atómico Almacén → Tienda con doble movimiento. |
| `inventario-eoq/` | Inventario EOQ: cálculo `(Q, R)` probabilístico y guardado de parámetros. |
| `movimientos/` | Kardex: movimientos de inventario filtrados por tipo, sucursal y fecha. |
| `auditoria/` | Bitácora de acciones con búsqueda, filtros y paginación. |
| `papelera/` | Listado y restauración de registros archivados. |
| `resenas/` | Listado de reseñas de clientes. |
| `likes/` | Ranking de productos/modelos por cantidad de likes. |
| `top-productos/` | Ranking de productos vendidos por rango de fechas. |
| `top-empleados/` | Ranking de empleados por ingresos generados. |
| `top-devoluciones/` | Ranking de devoluciones/anulaciones por producto. |
| `setup/` | Creación del primer administrador maestro (bootstrap). |

#### `app/vendedora/` — punto de venta

| Ruta / fichero | Función |
|----------------|---------|
| `[id]/page.tsx` | Dashboard de la sede: datos de sucursal y accesos a stock, escaneo e historial. |
| `[id]/stock/page.tsx` | Stock de la sede: selector de género, galería, búsqueda y detalle por variante. |
| `[id]/stock/actions.ts` | `getStockVendedora`: productos/modelos y stock filtrado por sede y género. |
| `[id]/stock/*` | Componentes de fila, selector de género y lista de stock. |
| `[id]/scan/page.tsx` | Lector QR con cámara (`html5-qrcode`); redirige al detalle escaneado. |
| `[id]/scan/[scanId]/page.tsx` | Detalle de producto escaneado con variantes, stock, descuento y venta. |
| `[id]/scan/[scanId]/SeleccionadorVenta.tsx` | Selección de variante/cantidad y registro de venta. |
| `[id]/scan/[scanId]/BotonVenderModelo.tsx` | Botón/acción de venta por modelo. |

#### `app/api/` — Route Handlers

| Ruta | Función |
|------|---------|
| `auth/[...nextauth]/route.ts` | Configuración de NextAuth, callbacks JWT/session y roles. |
| `ventas/registrar/route.tsx` | Registro de venta desde la app de vendedora: valida sesión, stock y ejecuta transacción. |
| `admin/backup/db/route.ts` | Descarga un volcado `.sql` con `INSERT` de todas las tablas. |
| `admin/backup/excel/route.tsx` | Genera un Excel multi-hoja (ventas, stock, etc.) con `xlsx`. |

#### Otras rutas

| Ruta | Función |
|------|---------|
| `app/login/page.tsx` | Formulario de login manual + botón de Google. |
| `app/login/actions.ts` | `loginUniversal` (admin/empleado/cliente) y `logout`. |
| `app/registro/page.tsx` | Formulario de registro de cliente (también usado tras login Google incompleto). |
| `app/registro/actions.ts` | `registrarNuevoCliente`: inserta cliente y maneja duplicados. |
| `app/auth-callback/page.tsx` | Redirección inteligente post-Google según rol y sucursal. |

### 6.3 `components/` — componentes reutilizables

| Fichero | Función |
|---------|---------|
| `Navbar.tsx` | Navegación pública, búsqueda, menú móvil y acceso a perfil/sesión. |
| `matt-logo.tsx` | Logo de la marca. |
| `product-card.tsx` | Tarjeta de producto para home/catálogo. |
| `perfil-form.tsx` | Formulario de edición de perfil. |
| `logout-button.tsx` | Cierre de sesión. |
| `LoginRequiredModal.tsx` | Modal que invita a iniciar sesión. |
| `BotonCloudinary.tsx` | Widget de subida de imágenes a Cloudinary. |
| `FiltroFecha.tsx` | Filtro de rango de fechas para reportes. |
| `BtnDevoluciones.tsx` | Acceso al reporte de devoluciones. |
| `home/Hero.tsx` | Hero principal de la home. |
| `home/BentoGrid.tsx` | Grilla de categorías. |
| `home/AnunciosSection.tsx` | Sección de anuncios. |
| `home/AnunciosPopup.tsx` | Popup promocional aleatorio. |
| `home/FlashSale.tsx` | Bloque de ofertas. |
| `productos/ProductVisuals.tsx` | Galería/visualización de imágenes. |
| `productos/LikeButtonDetail.tsx` | Botón de like con estado y contador. |
| `productos/ResenaForm.tsx` | Formulario de reseña. |
| `productos/BotonWhatsApp.tsx` | Contacto por WhatsApp. |
| `productos/GuiaTallasModal.tsx` | Modal con guía de tallas. |
| `ventas/SelectorSucursal.tsx` | Selector de sucursal para ventas. |
| `ventas/SelectorVariantes.tsx` | Selector de talla/color con stock opcional. |
| `ui/button.tsx`, `ui/card.tsx`, `ui/input.tsx`, `ui/label.tsx` | Primitivos de UI estilo shadcn. |

### 6.4 `src/lib/` — lógica de servidor

| Fichero | Función |
|---------|---------|
| `db.ts` | Crea el cliente `@libsql/client` con `TURSO_DATABASE_URL`/`TURSO_AUTH_TOKEN`; expone `db` y `executeQuery`. |
| `data.ts` | Consultas del catálogo: productos, modelos, imágenes, reseñas, categorías, anuncios, favoritos, likes. Normaliza `BigInt` y tipos numéricos. |
| `actions.ts` | Server Actions de cliente: actualizar perfil, cambiar contraseña y alternar like. |
| `auditoria.ts` | `registrarAuditoria`: identifica al admin (Google o cookie) e inserta en `log_auditoria`. |
| `papelera.ts` | Archivado lógico con expiración (1 día), restauración, listado, exclusión de IDs y purga de productos sin referencias. |
| `cloudinary.ts` | Configuración del SDK de Cloudinary. |

### 6.5 `lib/` y `store/`

| Fichero | Función |
|---------|---------|
| `lib/utils.ts` | `cn(...)`: combina clases con `clsx` y `tailwind-merge`. |
| `store/useUserStore.ts` | Store Zustand con `nombre`, `role`, `setUserInfo`, `clearUser`. |

### 6.6 `public/` — assets

| Fichero | Función |
|---------|---------|
| `logo.png`, `logo1.png` | Logos de la marca (el segundo se usa como icono PWA). |
| `fondo-matt.jpg`, `fondo-matt1.png` | Fondos de la home. |
| `hombre1.png`, `mujer2.png` | Imágenes de categoría/género. |
| `assets/jacket-map*.png` | Recursos de producto/medidas. |
| `next.svg`, `vercel.svg`, `globe.svg`, `file.svg`, `window.svg` | Assets de ejemplo de Next. |

### 6.7 `respaldo-rutas/`

Copia de respaldo de una ruta de limpieza de papelera (`limpiar-papelera/route.ts`), actualmente **vacía** y fuera de `app/`, por lo que no forma parte del build. La lógica real de limpieza vive en `src/lib/papelera.ts` (`limpiarPapeleraProductosExpirados`).

---

## 7. Rutas y endpoints

### 7.1 Páginas públicas

| Ruta | Descripción |
|------|-------------|
| `/` | Home de la tienda. |
| `/productos` | Catálogo con filtros. |
| `/productos/[id]` | Detalle de producto. |
| `/tiendas` | Sucursales. |
| `/perfil` | Perfil del cliente. |
| `/perfil/favoritos` | Favoritos. |
| `/perfil/configuracion` | Configuración de cuenta. |
| `/login` | Inicio de sesión. |
| `/registro` | Registro de cliente. |
| `/auth-callback` | Redirección post-login. |

### 7.2 Panel admin

`/admin`, `/admin/dashboard` (acción), `/admin/categorias`, `/admin/productos`, `/admin/productos/nuevo`, `/admin/productos/editar/[id]`, `/admin/productos/modelos/[id]`, `/admin/anuncios`, `/admin/clientes`, `/admin/empleados`, `/admin/tiendas`, `/admin/usuarios`, `/admin/pedido`, `/admin/ventas`, `/admin/ventas/nueva`, `/admin/stock/[sede]`, `/admin/inventario-eoq`, `/admin/movimientos`, `/admin/auditoria`, `/admin/papelera`, `/admin/resenas`, `/admin/likes`, `/admin/top-productos`, `/admin/top-empleados`, `/admin/top-devoluciones`, `/admin/setup`.

### 7.3 Vendedora

`/vendedora/[id]`, `/vendedora/[id]/stock`, `/vendedora/[id]/scan`, `/vendedora/[id]/scan/[scanId]`.

### 7.4 API

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET/POST | `/api/auth/[...nextauth]` | NextAuth (Google). |
| POST | `/api/ventas/registrar` | Venta desde vendedora (sesión, stock, transacción). |
| GET | `/api/admin/backup/db` | Descarga volcado SQL. |
| GET | `/api/admin/backup/excel` | Descarga reporte Excel. |
| GET | `/admin/productos/search?q=` | Búsqueda/autocompletado de productos. |

---

## 8. Modelo de datos inferido

No hay migraciones ni script de creación en el repo. Las tablas y columnas usadas por el código son:

| Tabla | Propósito / columnas relevantes |
|-------|--------------------------------|
| `categoria` | `id_categoria`, `nombre`, `genero` (Hombre/Mujer/Unisex). |
| `producto` | `id_producto`, `nombre`, `descripcion`, `id_categoria`, `genero`. |
| `modelo` | Variante: `id_modelo`, `id_producto`, `talla`, `color`, `precio`, `stock_admin`. |
| `imagen_producto` | `id_imagen`, `id_producto`, `url_imagen`. |
| `sucursal` | `id_sucursal`, `nombre_tienda`, `ciudad`, `direccion`, `telefono`, `horario`, `imagen_url`, `google_maps_url`. |
| `stock` | `id_stock`, `id_modelo`, `id_sucursal`, `cantidad` (único por modelo+sucursal). |
| `empleado` | `id_empleado`, `nombre`, `apellido`, `correo`, `password`, `id_sucursal`. |
| `cliente` | `id_cliente`, `nombre`, `apellido`, `correo`, `telefono`, `password`. |
| `admin` | `id_admin`, `nombre`, `apellido`, `correo`, `password`. |
| `pedido` | `id_pedido`, `id_cliente`, `id_producto`, `id_modelo`, `estado`, `fecha`. |
| `detalle_pedido` | `id_pedido`, `id_modelo`, `cantidad`, `precio`. |
| `pago` | `id_pedido`, `monto`, `metodo_pago`, `estado`, `fecha`. |
| `venta` | `id_venta`, `id_pedido`, `id_producto`, `id_cliente`, `id_empleado`, `id_sucursal`, `total`, `metodo_pago`, `fecha`, `cantidad`. |
| `detalle_venta` | `id_venta`, `id_modelo`, `cantidad`, `precio`. |
| `movimiento_inventario` | Kardex: `id_modelo`, `tipo` (ENTRADA/SALIDA), `cantidad`, `motivo`, `id_sucursal_origen`, `id_sucursal_destino`, `fecha`. |
| `anuncio` | `id_anuncio`, `titulo`, `descripcion`, `descuento`, `activo`, `id_producto`, imagen. |
| `resena` | `id_resena`, `id_cliente`, `id_modelo`, `comentario`, `calificacion`, `fecha`. |
| `like_producto` | `id_like`, `id_modelo`, `id_cliente`. |
| `papelera` | `id_papelera`, `tabla_origen`, `id_registro`, `datos_json`, `fecha_eliminacion`, `fecha_expiracion`, `id_admin`. |
| `log_auditoria` | `id_log`, `id_admin`, `accion`, `modulo`, `id_registro`, `descripcion`, `fecha`. |
| `inventario_eoq_parametros` | `id_modelo`, `id_sucursal`, `demanda_diaria`, `desviacion_diaria`, `costo_pedido`, `costo_mantenimiento_anual`, `plazo_entrega_dias`, `nivel_servicio`, `dias_operativos`. |

---

## 9. Flujos clave

### 9.1 Inicio de sesión y enrutamiento

1. El usuario entra por `/login` (manual) o por Google.
2. **Manual:** `loginUniversal` busca en `admin` → `empleado` → `cliente`, verifica `bcrypt` y crea `matt_session`.
3. **Google:** NextAuth consulta las mismas tablas en el callback `jwt` y asigna rol.
4. `/auth-callback` redirige según rol:
   - `admin` → `/admin`
   - `vendedor` → `/vendedora/[sucursalId]`
   - `cliente` → `/perfil` (o home)
   - `registro_incompleto` → `/registro`
5. El middleware refuerza las restricciones en cada navegación.

### 9.2 Venta por QR (vendedora)

1. La vendedora abre `/vendedora/[id]/scan`.
2. `html5-qrcode` lee el QR y extrae el ID del producto.
3. Se abre `/vendedora/[id]/scan/[scanId]` con variantes y stock de la sede.
4. `SeleccionadorVenta` elige modelo/cantidad, aplica descuento y llama a `POST /api/ventas/registrar`.
5. La API valida sesión y stock, y en una transacción:
   - inserta `venta`,
   - inserta `detalle_venta`,
   - descuenta `stock`,
   - registra `movimiento_inventario` (SALIDA).
6. Se revalidan las rutas afectadas.

### 9.3 Venta directa (admin)

`registrarVentaFisica` valida datos y método de pago (`QR`/`Efectivo`), descuenta stock (sede 2/3 en `stock`, sede 4 en `modelo.stock_admin`), inserta kardex, venta y detalle, y marca el pedido como `entregado` si corresponde. Usa `db.batch(..., "write")` para atomicidad.

### 9.4 Traspaso de stock (Almacén → Tienda)

`asignarStock` en `app/admin/stock/actions.ts`:
1. Verifica que el destino no sea el almacén (ID 4).
2. Comprueba stock disponible en almacén (`stock` y `modelo.stock_admin`).
3. Descuenta del almacén y suma a la sede destino (`ON CONFLICT ... DO UPDATE`).
4. Registra **dos movimientos**: `SALIDA` para almacén y `ENTRADA` para la tienda.
5. Revalida las vistas de stock, movimientos y productos.

### 9.5 Papelera y auditoría

- Las eliminaciones usan `enviarAPapelera(tabla, id, idAdmin)`: guarda una instantánea JSON y una fecha de expiración de 1 día, **sin borrar el registro original**.
- Las consultas excluyen los IDs archivados con `NOT EXISTS (... papelera ...)`.
- `restaurarDesdePapelera` elimina la marca si no expiró.
- `limpiarPapeleraProductosExpirados` purga productos sin referencias (modelos, pedidos, ventas, anuncios); si hay referencias, los conserva.
- Cada operación crítica llama a `registrarAuditoria`, que inserta en `log_auditoria` identificando al admin por sesión Google o cookie manual.

### 9.6 Inventario EOQ

`EoqClient` implementa un modelo probabilístico de revisión continua `(Q, R)`:
- `Q = sqrt(2 · D_anual · K / h)` (cantidad económica de pedido).
- `SS = z · σ · sqrt(L)` (stock de seguridad).
- `R = d · L + SS` (punto de reorden).
- `z` según nivel de servicio (0.90, 0.95, 0.975, 0.99).
- Guarda parámetros por `modelo + sucursal` en `inventario_eoq_parametros`.

### 9.7 Respaldos

- **SQL:** `GET /api/admin/backup/db` recorre las tablas y genera un `.sql` con `INSERT` y `PRAGMA foreign_keys = OFF/ON`.
- **Excel:** `GET /api/admin/backup/excel` genera hojas de ventas, stock y demás datos con `xlsx`.

### 9.8 PWA

`app/manifest.json` + `metadata`/`viewport` en `app/layout.tsx` permiten instalar la app en móvil (`display: standalone`). El comentario del layout menciona el empaquetado como APK.

---

## 10. Variables de entorno

Definidas en `.env.local` (no versionado):

| Variable | Uso |
|----------|-----|
| `TURSO_DATABASE_URL` | URL de la base libSQL/Turso. |
| `TURSO_AUTH_TOKEN` | Token de autenticación de Turso. |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | Cloud name de Cloudinary (público). |
| `CLOUDINARY_API_KEY` | API key de Cloudinary. |
| `CLOUDINARY_API_SECRET` | API secret de Cloudinary. |
| `GOOGLE_CLIENT_ID` | Cliente OAuth de Google. |
| `GOOGLE_CLIENT_SECRET` | Secreto OAuth de Google. |
| `NEXTAUTH_SECRET` | Firma de sesión/JWT de NextAuth. |
| `NEXTAUTH_URL` | URL base para NextAuth. |

---

## 11. Convenciones y decisiones técnicas

- **Server Actions** para mutaciones; **Route Handlers** solo para APIs y descargas.
- **Consultas SQL directas** con parámetros (`?`) en lugar de ORM.
- **Normalización de datos**: `Number(...)` para evitar `BigInt` no serializable; `JSON.parse(JSON.stringify(...))` antes de pasar filas a componentes cliente.
- **Fechas**: se calculan en `America/La_Paz` con `Intl`; algunas tablas usan `CURRENT_TIMESTAMP` (UTC).
- **Revalidación explícita** con `revalidatePath` tras cada escritura.
- **Diseño**: estética industrial (negro/blanco/amarillo), tipografía negra itálica, bordes marcados, animaciones con framer-motion.
- **Idioma**: interfaz y comentarios en español; nombres de tablas/columnas en español.
- **Seguridad de acceso**: middleware + verificaciones server-side en acciones críticas (`obtenerIdAdministrador`, `administradorAutorizado`, `esAdministrador`).

---

## 12. Observaciones y deuda técnica

1. **Esquema no versionado:** conviene añadir migraciones o un `schema.sql` para reproducir la BD.
2. **Cookie `matt_session` sin firmar:** puede manipularse; usar JWT firmado o sesión server-side en producción.
3. **Clave hardcodeada `admin123`** en `AdminGuard`: eliminarla antes de producción.
4. **`route.tsx`**: revisar si Next.js reconoce handlers con extensión `.tsx`; lo estándar es `route.ts`.
5. **`/admin/stock` sin `page.tsx`:** solo existe `[sede]`; la ruta raíz puede devolver 404.
6. **`respaldo-rutas/limpiar-papelera/route.ts` vacío:** no se ejecuta; la limpieza real está en `src/lib/papelera.ts` y debe invocarse desde una tarea programada.
7. **Duplicación de configuración de NextAuth** en páginas públicas (`productos`, `productos/[id]`) que crean su propio `authOptions` parcial; conviene reutilizar el oficial.
8. **Consultas N+1 / subconsultas** en catálogo: puede optimizarse con joins o vistas.
9. **Sin tests**: se recomienda añadir pruebas de flujos críticos (venta, stock, auth).
10. **Manejo de errores**: varias acciones devuelven `{ success, error }`; unificar el contrato y el logging.
11. **Accesibilidad y SEO**: la home es dinámica y visual; revisar metadatos por página y contraste.
12. **Consistencia de stock**: conviven `stock.cantidad` y `modelo.stock_admin`; documentar la fuente de verdad y sincronización.

---

## 13. Cómo ejecutar

```bash
# Instalar dependencias
npm install

# Desarrollo
npm run dev

# Build de producción
npm run build

# Servidor de producción
npm run start

# Lint
npm run lint
```

Abrir `http://localhost:3000`.

Requisitos: Node.js compatible con Next 16, una base Turso configurada y credenciales de Google/Cloudinary en `.env.local`.

---

## 14. Resumen ejecutivo

Matt Bolivia es un **sistema integral de comercio y gestión** para una marca de ropa con tres sedes. Combina una vitrina pública atractiva con un back-office completo (catálogo, stock multi-sede, ventas, pedidos, promociones, auditoría y papelera) y una app móvil de vendedora con escaneo QR. Su arquitectura es **Next.js App Router + Server Actions + Turso/libSQL**, con autenticación dual (Google y credenciales) y un modelo de datos relacional centrado en producto → modelo → stock por sucursal. Es un proyecto funcional y rico en features, con oportunidades claras de endurecimiento de seguridad, versionado de esquema y pruebas automatizadas.
