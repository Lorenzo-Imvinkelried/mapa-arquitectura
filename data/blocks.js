window.MapaArq = window.MapaArq || {};

/**
 * Nivel 1: bloques principales en la grilla fija 4x3 (1 sola pantalla, sin scroll).
 * Coordenadas (col, row) empiezan en 1 y caen dentro de META.gridCols x META.gridRows.
 * kind: 'app' | 'proxy' | 'db' | 'infra'
 */
window.MapaArq.BLOCKS = [
  {
    id: 'swagger-api',
    col: 3,
    row: 1,
    kind: 'proxy',
    color: '#0891b2',
    badge: 'Swagger UI · REST',
    title: 'Puerta de Pruebas API',
    summary: 'Desde Swagger o un cliente HTTP llamás a Clientes, Pedidos, Inventario y al batch de expiración.',
    foot: ':8080, :8081 y :8082 /swagger-ui.html'
  },
  {
    id: 'batch-pedidos',
    col: 4,
    row: 1,
    kind: 'infra',
    color: '#b45309',
    badge: 'Spring Batch · >24hs',
    title: 'Batch de Expiración',
    summary: 'Job de Pedidos: vence órdenes CREADO con más de 24hs en pedidosdb y pide liberar su stock.',
    foot: 'POST /api/pedidos/batch/expiraciones'
  },
  {
    id: 'statsig',
    col: 1,
    row: 2,
    kind: 'infra',
    color: '#7c3aed',
    badge: 'Feature Flag',
    title: 'Control mask-pii',
    summary: 'Evalúa la bandera mask-pii en Statsig (o fallback local true) para ocultar nombre y email.',
    foot: 'Statsig SDK 1.24 · fallback local'
  },
  {
    id: 'servicio-clientes',
    col: 2,
    row: 2,
    kind: 'app',
    color: '#2563eb',
    badge: 'Java 17 · :8080',
    title: 'Clientes',
    summary: 'Gestiona clientes, enmascara datos sensibles al consultar por ID y pide sus pedidos vía HTTP.',
    foot: 'Raíz ./ · X-Trace-Id en cada request'
  },
  {
    id: 'servicio-pedidos',
    col: 3,
    row: 2,
    kind: 'app',
    color: '#ea580c',
    badge: 'Java 17 · :8082',
    title: 'Pedidos',
    summary: 'Orquesta cada orden: valida cliente, reserva stock, confirma o cancela y compensa si algo falla.',
    foot: 'servicio-pedidos/ · RestClient + Trace'
  },
  {
    id: 'servicio-inventario',
    col: 4,
    row: 2,
    kind: 'app',
    color: '#15803d',
    badge: 'Java 17 · :8081',
    title: 'Inventario',
    summary: 'Controla el catálogo, descuenta stock al reservar (409 si falta) y lo repone al liberar.',
    foot: 'servicio-inventario/ · Transaccional'
  },
  {
    id: 'batch-clientes',
    col: 1,
    row: 3,
    kind: 'infra',
    color: '#ca8a04',
    badge: 'Spring Batch · CLI',
    title: 'Batch Normalización',
    summary: 'Job de Clientes: lee registros incompletos de a 10 y rellena teléfono o dirección nulos.',
    foot: 'spring.batch.job.enabled=true'
  },
  {
    id: 'clientes-db',
    col: 2,
    row: 3,
    kind: 'db',
    color: '#1d4ed8',
    badge: 'PostgreSQL · :5432',
    title: 'Base clientesdb',
    summary: 'Guarda la tabla clientes con fecha_alta y una carga inicial automática de 92 clientes.',
    foot: 'Flyway V1–V3 · exclusiva de Clientes'
  },
  {
    id: 'pedidos-db',
    col: 3,
    row: 3,
    kind: 'db',
    color: '#c2410c',
    badge: 'PostgreSQL · :5432',
    title: 'Base pedidosdb',
    summary: 'Guarda pedidos, item_pedidos, estados del ciclo de vida y tablas de control de Spring Batch.',
    foot: 'Flyway V1 · exclusiva de Pedidos'
  },
  {
    id: 'inventario-db',
    col: 4,
    row: 3,
    kind: 'db',
    color: '#166534',
    badge: 'PostgreSQL · :5432',
    title: 'Base inventariodb',
    summary: 'Guarda los 10 productos iniciales y cada reserva de stock (ACTIVA o LIBERADA).',
    foot: 'Flyway V1–V2 · exclusiva de Inventario'
  }
];
