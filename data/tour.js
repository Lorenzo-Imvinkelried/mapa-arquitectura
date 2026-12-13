window.MapaArq = window.MapaArq || {};

/**
 * Recorrido guiado del ciclo de vida de un pedido y sus procesos batch (7 pasos).
 */
window.MapaArq.TOUR = [
  {
    step: 1,
    title: '1. Llega una solicitud de pedido',
    text: 'Desde Swagger (:8082) se envía POST /api/pedidos con clienteId e ítems; TraceFilter genera un X-Trace-Id para seguir toda la operación.',
    nodes: ['swagger-api', 'servicio-pedidos'],
    edges: ['e-api-pedidos']
  },
  {
    step: 2,
    title: '2. Pedidos verifica que exista el cliente',
    text: 'ClienteClient consulta GET :8080/api/clientes/{id} propagando el mismo X-Trace-Id; si el cliente no está en clientesdb responde 404.',
    nodes: ['servicio-pedidos', 'servicio-clientes', 'clientes-db'],
    edges: ['e-ped-cli', 'e-cli-db']
  },
  {
    step: 3,
    title: '3. Clientes aplica protección de datos (PII)',
    text: 'Al devolver un cliente por ID, StatsigService evalúa la bandera mask-pii (fallback true en local) y enmascara nombre, apellido y email.',
    nodes: ['servicio-clientes', 'statsig'],
    edges: ['e-cli-statsig']
  },
  {
    step: 4,
    title: '4. Pedidos guarda en CREADO y reserva stock',
    text: 'Registra la orden en pedidosdb y reserva cada ítem en Inventario (:8081); si un producto no tiene stock (409) o falla, compensa liberando lo reservado.',
    nodes: ['servicio-pedidos', 'pedidos-db', 'servicio-inventario', 'inventario-db'],
    edges: ['e-ped-db', 'e-ped-inv', 'e-inv-db']
  },
  {
    step: 5,
    title: '5. Confirmar o cancelar el pedido',
    text: 'PATCH /api/pedidos/{id}/estado permite confirmar o cancelar; al cancelar llama a Inventario para pasar las reservas a LIBERADA y reponer stock.',
    nodes: ['swagger-api', 'servicio-pedidos', 'servicio-inventario', 'inventario-db'],
    edges: ['e-api-pedidos', 'e-ped-inv', 'e-inv-db']
  },
  {
    step: 6,
    title: '6. El Batch vence pedidos sin confirmar (>24hs)',
    text: 'POST /api/pedidos/batch/expiraciones ejecuta expirarPedidosJob: marca órdenes antiguas como EXPIRADO en pedidosdb y libera sus reservas en Inventario.',
    nodes: ['swagger-api', 'batch-pedidos', 'servicio-inventario', 'inventario-db'],
    edges: ['e-api-batch', 'e-batch-inv', 'e-inv-db']
  },
  {
    step: 7,
    title: '7. Consulta de pedidos por cliente y normalización',
    text: 'GET /api/clientes/{id}/pedidos consulta a Pedidos vía PedidoClient; aparte, el batch de Clientes completa teléfonos y direcciones nulas en clientesdb.',
    nodes: ['swagger-api', 'servicio-clientes', 'clientes-db', 'batch-clientes'],
    edges: ['e-api-clientes', 'e-cli-db', 'e-bcli-db']
  }
];
