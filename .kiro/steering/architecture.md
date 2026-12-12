# Arquitectura Oficial — UniFacturas v2

## Stack
- **Monorepo:** pnpm workspaces (`apps/api`, `apps/web`, `packages/*`).
- **Backend (Core):** NestJS + TypeScript + Prisma ORM + PostgreSQL (`apps/api`).
- **Frontend:** Next.js (App Router) + Tailwind CSS + shadcn/ui + Zustand (`apps/web`).
- **Timbrado:** Factura-lo REST API (CFDI 4.0 México).
- **Pagos SaaS:** Stripe (Checkout + Webhooks en NestJS).
- **Reportes / Tickets:** Plantillas `.ejs` en NestJS (Carta para facturas/reportes, 80mm/58mm térmico para POS).

## Reglas de Oro
1. **Cerebro único:** Toda la lógica de negocio, cálculos de impuestos (`Decimal`), inventario, arqueos de caja y timbrado vive en `apps/api` (NestJS). `apps/web` y futuros clientes (FileMaker Web Viewer) solo consumen la API REST.
2. **Multi-tenant estricto:** Todas las tablas operativas llevan `companyId`. El backend SIEMPRE obtiene el `companyId` del JWT del usuario autenticado, nunca del body/query del cliente.
3. **Almacenamiento:** PROHIBIDO guardar imágenes, XMLs o PDFs en Base64 dentro de PostgreSQL. Usar URLs (Cloudflare R2 en producción, `/uploads` local en desarrollo).
4. **CFDI 4.0:** Soportar los 6 tipos en la tabla universal `Invoice` (`I`, `E`, `T`, `N`, `P`, `RETENCIONES`) con `countryCode = 'MX'`.
