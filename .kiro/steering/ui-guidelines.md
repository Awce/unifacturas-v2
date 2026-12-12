# Guía Visual — UniFacturas v2

## Estilo e Identidad
- **Referencia:** Estilo moderno y limpio en tonos morados/índigo (inspirado en EnvíaYa y UniFacturas original).
- **Colores base:**
  - Barra superior / Sidebar oscura: `#0F172A` (Slate 900) o `#111827`.
  - Fondo de trabajo: `#F8FAFC` (Slate 50) con tarjetas blancas (`#FFFFFF`) y bordes suaves (`#E2E8F0`).
  - Primario (botones, acentos, estados activos): `#6D28D9` / `#7C3AED` (Violet 700 / 600).
- **Navegación Lateral (Sidebar):**
  - Dashboard
  - Punto de Venta (POS) → TPV, Caja y Turnos, Cortes/Arqueo
  - Comprobantes (Desplegable) → Ingreso (I), Egreso (E), Traslado (T), Nómina (N), Pagos (P), Retenciones
  - Directorio (Desplegable) → Clientes, Proveedores, Usuarios
  - Catálogo e Inventario → Productos, Movimientos (Kardex), Compras
  - Reportes → Venta diaria, Arqueo de caja, Factura Global
  - Configuración → Datos Fiscales, Certificados CSD, Series/Folios, Plantillas (.ejs), Suscripción
- **Componentes:** Usar `shadcn/ui` (Radix UI) y `lucide-react`. Idioma: **Español (México)**.
