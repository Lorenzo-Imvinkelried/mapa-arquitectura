window.MapaArq = window.MapaArq || {};

/**
 * Flechas entre bloques de Nivel 1 en lenguaje natural (sin cruces ni superposiciones).
 * route: 'auto' | 'h' | 'h-left' | 'v' | 'v-up' | 'right-then-down' | 'left-then-down' | 'bottom-left-elbow' | 'bottom-right-elbow'
 */
window.MapaArq.CONNECTIONS = [
  { id: 'e-api-pedidos',  from: 'swagger-api',         to: 'servicio-pedidos',    label: 'crea o gestiona pedido',  route: 'v' },
  { id: 'e-api-clientes', from: 'swagger-api',         to: 'servicio-clientes',   label: 'consulta o crea cliente', route: 'left-then-down' },
  { id: 'e-api-batch',    from: 'swagger-api',         to: 'batch-pedidos',       label: 'dispara batch >24hs',     route: 'h' },
  { id: 'e-batch-inv',    from: 'batch-pedidos',       to: 'servicio-inventario', label: 'libera stock vencido',    route: 'v' },
  { id: 'e-ped-cli',      from: 'servicio-pedidos',    to: 'servicio-clientes',   label: 'valida al cliente',       route: 'h-left' },
  { id: 'e-ped-inv',      from: 'servicio-pedidos',    to: 'servicio-inventario', label: 'reserva o libera stock',  route: 'h' },
  { id: 'e-cli-statsig',  from: 'servicio-clientes',   to: 'statsig',             label: 'chequea mask-pii',        route: 'h-left' },
  { id: 'e-cli-db',       from: 'servicio-clientes',   to: 'clientes-db',         label: 'lee y guarda clientes',   route: 'v' },
  { id: 'e-ped-db',       from: 'servicio-pedidos',    to: 'pedidos-db',          label: 'guarda pedidos e ítems',  route: 'v' },
  { id: 'e-inv-db',       from: 'servicio-inventario', to: 'inventario-db',       label: 'actualiza stock',         route: 'v' },
  { id: 'e-bcli-db',      from: 'batch-clientes',      to: 'clientes-db',         label: 'completa datos nulos',    route: 'h' }
];
