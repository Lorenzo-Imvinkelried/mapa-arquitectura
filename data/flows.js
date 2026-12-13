window.MapaArq = window.MapaArq || {};

/**
 * Caminos seleccionables por entrada / método API o proceso Batch.
 * Cada camino ilumina solo sus bloques y flechas, con etiquetas específicas y recorrido paso a paso.
 */
window.MapaArq.FLOWS = [
  {
    id: 'pedidos-crear', group: 'Pedidos (:8082)', method: 'POST', entry: '/api/pedidos',
    title: 'Crear pedido (camino feliz)',
    summary: 'Valida el cliente, guarda el pedido en CREADO y reserva el stock de cada ítem en Inventario.',
    example: { in: '{ clienteId: 1, items: [{ productoId: 1, cantidad: 2, precioUnitario: 1500 }] }', out: '201 · { id: 10, estado: "CREADO", montoTotal: 3000 } (stock 15 → 13)' },
    nodes: ['swagger-api', 'servicio-pedidos', 'servicio-clientes', 'clientes-db', 'statsig', 'pedidos-db', 'servicio-inventario', 'inventario-db'],
    edges: ['e-api-pedidos', 'e-ped-cli', 'e-cli-db', 'e-cli-statsig', 'e-ped-db', 'e-ped-inv', 'e-inv-db'],
    edgeLabels: { 'e-api-pedidos': '1 · POST /api/pedidos', 'e-ped-cli': '2 · valida cliente', 'e-cli-db': '3 · busca cliente', 'e-cli-statsig': '4 · evalúa mask-pii', 'e-ped-db': '5 · guarda CREADO', 'e-ped-inv': '6 · reserva ítems', 'e-inv-db': '7 · descuenta stock' },
    steps: [
      { title: '1. Llega POST /api/pedidos', text: 'PedidoControlador valida CrearPedidoRequestDTO y TraceFilter asigna X-Trace-Id.', nodes: ['swagger-api', 'servicio-pedidos'], edges: ['e-api-pedidos'] },
      { title: '2. Valida existencia del cliente', text: 'ClienteClient consulta GET :8080/api/clientes/{id} propagando X-Trace-Id; Clientes busca en BD y evalúa mask-pii.', nodes: ['servicio-pedidos', 'servicio-clientes', 'clientes-db', 'statsig'], edges: ['e-ped-cli', 'e-cli-db', 'e-cli-statsig'] },
      { title: '3. Registra el pedido en CREADO', text: 'PedidoServicioImpl calcula el monto total y guarda Pedido + ItemPedido en pedidosdb para obtener el ID.', nodes: ['servicio-pedidos', 'pedidos-db'], edges: ['e-ped-db'] },
      { title: '4. Reserva stock de cada ítem', text: 'InventarioClient envía POST /api/inventario/reservas por cada producto y descuenta stock en inventariodb.', nodes: ['servicio-pedidos', 'servicio-inventario', 'inventario-db'], edges: ['e-ped-inv', 'e-inv-db'] }
    ]
  },
  {
    id: 'pedidos-rollback', group: 'Pedidos (:8082)', method: 'POST', entry: '/api/pedidos (error 409/503)',
    title: 'Crear pedido con compensación',
    summary: 'Si falta stock (409) o Inventario falla (502/503), libera reservas previas y borra el pedido.',
    example: { in: '{ clienteId: 1, items: [{ productoId: 6, cantidad: 99 }] } (disp: 10)', out: '409 Conflict · libera reservas previas y elimina pedido de pedidosdb' },
    nodes: ['swagger-api', 'servicio-pedidos', 'servicio-clientes', 'clientes-db', 'pedidos-db', 'servicio-inventario', 'inventario-db'],
    edges: ['e-api-pedidos', 'e-ped-cli', 'e-cli-db', 'e-ped-db', 'e-ped-inv', 'e-inv-db'],
    edgeLabels: { 'e-api-pedidos': '1 · POST /api/pedidos', 'e-ped-cli': '2 · cliente válido', 'e-cli-db': '2b · encontrado', 'e-ped-db': '3 · guarda y borra', 'e-ped-inv': '4 · falla → libera', 'e-inv-db': '5 · revierte stock' },
    steps: [
      { title: '1. Valida cliente y guarda preliminarmente', text: 'El cliente existe y se persiste el pedido en pedidosdb para reservar los ítems con su ID.', nodes: ['swagger-api', 'servicio-pedidos', 'servicio-clientes', 'clientes-db', 'pedidos-db'], edges: ['e-api-pedidos', 'e-ped-cli', 'e-cli-db', 'e-ped-db'] },
      { title: '2. Falla la reserva de un producto', text: 'InventarioClient distingue 409 (StockInsuficiente), 404 (no existe) y 502/503 (ServicioExternoException).', nodes: ['servicio-pedidos', 'servicio-inventario', 'inventario-db'], edges: ['e-ped-inv', 'e-inv-db'] },
      { title: '3. Compensa reservas y elimina el pedido', text: 'Llama a DELETE /pedidos/{id}/reservas para devolver stock ya tomado y elimina el pedido de pedidosdb.', nodes: ['servicio-pedidos', 'pedidos-db', 'servicio-inventario', 'inventario-db'], edges: ['e-ped-db', 'e-ped-inv', 'e-inv-db'] }
    ]
  },
  {
    id: 'pedidos-confirmar', group: 'Pedidos (:8082)', method: 'PATCH', entry: '/api/pedidos/{id}/estado',
    title: 'Confirmar pedido (CONFIRMADO)',
    summary: 'Pasa el pedido de CREADO a CONFIRMADO directo en pedidosdb sin llamar a Clientes ni Inventario.',
    example: { in: 'PATCH /api/pedidos/10/estado { "estado": "CONFIRMADO" }', out: '200 OK · { id: 10, estado: "CONFIRMADO" } (mantiene reserva)' },
    nodes: ['swagger-api', 'servicio-pedidos', 'pedidos-db'],
    edges: ['e-api-pedidos', 'e-ped-db'],
    edgeLabels: { 'e-api-pedidos': '1 · PATCH CONFIRMADO', 'e-ped-db': '2 · guarda CONFIRMADO' },
    steps: [
      { title: '1. Recibe PATCH estado=CONFIRMADO', text: 'PedidoControlador valida el DTO y delega la transición a PedidoServicioImpl.confirmar(id).', nodes: ['swagger-api', 'servicio-pedidos'], edges: ['e-api-pedidos'] },
      { title: '2. Actualiza solo en pedidosdb', text: 'Exige estado actual CREADO (si no responde 400) y guarda CONFIRMADO sin tocar el stock ya reservado.', nodes: ['servicio-pedidos', 'pedidos-db'], edges: ['e-ped-db'] }
    ]
  },
  {
    id: 'pedidos-cancelar', group: 'Pedidos (:8082)', method: 'PATCH', entry: '/api/pedidos/{id}/estado',
    title: 'Cancelar pedido y liberar stock',
    summary: 'Pasa el pedido a CANCELADO y ordena a Inventario liberar reservas y reponer unidades.',
    example: { in: 'PATCH /api/pedidos/10/estado { "estado": "CANCELADO" }', out: '200 OK · estado: CANCELADO + reservas LIBERADA (stock 13 → 15)' },
    nodes: ['swagger-api', 'servicio-pedidos', 'pedidos-db', 'servicio-inventario', 'inventario-db'],
    edges: ['e-api-pedidos', 'e-ped-db', 'e-ped-inv', 'e-inv-db'],
    edgeLabels: { 'e-api-pedidos': '1 · PATCH CANCELADO', 'e-ped-inv': '2 · DELETE reservas', 'e-inv-db': '3 · repone stock', 'e-ped-db': '4 · guarda CANCELADO' },
    steps: [
      { title: '1. Recibe PATCH estado=CANCELADO', text: 'Solo permite cancelar pedidos en estado CREADO o CONFIRMADO.', nodes: ['swagger-api', 'servicio-pedidos'], edges: ['e-api-pedidos'] },
      { title: '2. Libera reservas en Inventario', text: 'InventarioClient llama a DELETE :8081/api/inventario/pedidos/{id}/reservas y repone stock en inventariodb.', nodes: ['servicio-pedidos', 'servicio-inventario', 'inventario-db'], edges: ['e-ped-inv', 'e-inv-db'] },
      { title: '3. Persiste el estado CANCELADO', text: 'Guarda el cambio de estado y fechaActualizacion en pedidosdb.', nodes: ['servicio-pedidos', 'pedidos-db'], edges: ['e-ped-db'] }
    ]
  },
  {
    id: 'pedidos-consultar', group: 'Pedidos (:8082)', method: 'GET', entry: '/api/pedidos',
    title: 'Listar o buscar pedidos',
    summary: 'Consulta pedidos por ID, clienteId o estado directo en pedidosdb sin llamadas externas.',
    example: { in: 'GET /api/pedidos?estado=CREADO', out: '200 OK · [{ id: 10, clienteId: 1, estado: "CREADO", montoTotal: 3000 }]' },
    nodes: ['swagger-api', 'servicio-pedidos', 'pedidos-db'],
    edges: ['e-api-pedidos', 'e-ped-db'],
    edgeLabels: { 'e-api-pedidos': '1 · GET /api/pedidos', 'e-ped-db': '2 · filtra pedidos' },
    steps: [
      { title: '1. Llega GET /api/pedidos (o /{id})', text: 'Admite filtros opcionales ?clienteId=... o ?estado=CREADO|CONFIRMADO|CANCELADO|EXPIRADO.', nodes: ['swagger-api', 'servicio-pedidos'], edges: ['e-api-pedidos'] },
      { title: '2. Lee desde pedidosdb', text: 'PedidoRepositorio consulta tablas pedidos e item_pedidos y mapea a PedidoDTO.', nodes: ['servicio-pedidos', 'pedidos-db'], edges: ['e-ped-db'] }
    ]
  },
  {
    id: 'clientes-por-id', group: 'Clientes (:8080)', method: 'GET', entry: '/api/clientes/{id}',
    title: 'Consultar cliente (máscara PII)',
    summary: 'Busca el cliente en clientesdb y evalúa mask-pii en Statsig para enmascarar nombre y email.',
    example: { in: 'BD: "Juan García" / "juan.garcia1@gmail.com"', out: '200 OK · { nombre: "J***", apellido: "G***", email: "************@*****.com" }' },
    nodes: ['swagger-api', 'servicio-clientes', 'clientes-db', 'statsig'],
    edges: ['e-api-clientes', 'e-cli-db', 'e-cli-statsig'],
    edgeLabels: { 'e-api-clientes': '1 · GET /clientes/{id}', 'e-cli-db': '2 · busca por ID', 'e-cli-statsig': '3 · chequea mask-pii' },
    steps: [
      { title: '1. Llega GET /api/clientes/{id}', text: 'ClienteControlador recibe el ID y TraceFilter asigna X-Trace-Id.', nodes: ['swagger-api', 'servicio-clientes'], edges: ['e-api-clientes'] },
      { title: '2. Recupera el cliente de clientesdb', text: 'ClienteRepositorio busca el registro; si no existe, GlobalExceptionHandler devuelve 404.', nodes: ['servicio-clientes', 'clientes-db'], edges: ['e-cli-db'] },
      { title: '3. Evalúa la bandera mask-pii', text: 'StatsigService consulta Statsig (o fallback local true) y enmascara nombre, apellido y email.', nodes: ['servicio-clientes', 'statsig'], edges: ['e-cli-statsig'] }
    ]
  },
  {
    id: 'clientes-pedidos', group: 'Clientes (:8080)', method: 'GET', entry: '/api/clientes/{id}/pedidos',
    title: 'Pedidos de un cliente (HTTP síncrono)',
    summary: 'Verifica que el cliente exista y consulta de forma síncrona a Pedidos (:8082) con X-Trace-Id.',
    example: { in: 'GET /api/clientes/1/pedidos + X-Trace-Id: a1b2c3d4', out: '200 OK · [{ id: 10, estado: "CONFIRMADO", montoTotal: 3000, items: [...] }]' },
    nodes: ['swagger-api', 'servicio-clientes', 'clientes-db', 'servicio-pedidos', 'pedidos-db'],
    edges: ['e-api-clientes', 'e-cli-db', 'e-ped-db'],
    edgeLabels: { 'e-api-clientes': '1 · GET /{id}/pedidos', 'e-cli-db': '2 · verifica cliente', 'e-ped-db': '4 · lee pedidos' },
    extraEdges: [{ id: 'ef-cli-ped', from: 'servicio-clientes', to: 'servicio-pedidos', label: '3 · pide sus pedidos', route: 'h' }],
    steps: [
      { title: '1. Llega GET /api/clientes/{id}/pedidos', text: 'Entrada en Clientes (:8080) para traer todo el historial de órdenes de una persona.', nodes: ['swagger-api', 'servicio-clientes'], edges: ['e-api-clientes'] },
      { title: '2. Confirma que el cliente exista', text: 'Si el ID no está en clientesdb responde 404 sin molestar a Pedidos.', nodes: ['servicio-clientes', 'clientes-db'], edges: ['e-cli-db'] },
      { title: '3. Llama por HTTP a Pedidos (:8082)', text: 'PedidoClient invoca GET /api/pedidos/cliente/{id} reenviando el header X-Trace-Id.', nodes: ['servicio-clientes', 'servicio-pedidos'], edges: ['ef-cli-ped'] },
      { title: '4. Pedidos responde desde pedidosdb', text: 'Filtra las órdenes del cliente en pedidosdb y devuelve la lista JSON.', nodes: ['servicio-pedidos', 'pedidos-db'], edges: ['e-ped-db'] }
    ]
  },
  {
    id: 'clientes-crud', group: 'Clientes (:8080)', method: 'CRUD', entry: '/api/clientes',
    title: 'Alta, listado, edición o baja',
    summary: 'POST, GET (todos), PUT y DELETE operan directo en clientesdb sin pasar por Statsig ni Pedidos.',
    example: { in: 'POST /api/clientes { nombre: "Ana", apellido: "Paz", email: "ana@mail.com" }', out: '201 Created · { id: 93, nombre: "Ana", apellido: "Paz", email: "ana@mail.com" }' },
    nodes: ['swagger-api', 'servicio-clientes', 'clientes-db'],
    edges: ['e-api-clientes', 'e-cli-db'],
    edgeLabels: { 'e-api-clientes': '1 · CRUD /api/clientes', 'e-cli-db': '2 · lee o guarda' },
    steps: [
      { title: '1. Llega operación CRUD a Clientes', text: 'ClienteControlador valida @Valid ClienteDTO en POST y PUT.', nodes: ['swagger-api', 'servicio-clientes'], edges: ['e-api-clientes'] },
      { title: '2. Persiste en clientesdb', text: 'ClienteRepositorio guarda, lista o borra registros directo en PostgreSQL.', nodes: ['servicio-clientes', 'clientes-db'], edges: ['e-cli-db'] }
    ]
  },
  {
    id: 'inventario-catalogo', group: 'Inventario (:8081)', method: 'GET', entry: '/api/inventario/productos',
    title: 'Consultar catálogo y stock',
    summary: 'Lista los 10 productos o consulta la disponibilidad de un ID directo en inventariodb.',
    example: { in: 'GET /api/inventario/productos/1/disponibilidad', out: '200 OK · { id: 1, nombre: "Notebook Lenovo ThinkPad E14", cantidadDisponible: 15 }' },
    nodes: ['swagger-api', 'servicio-inventario', 'inventario-db'],
    edges: ['e-inv-db'],
    hideEdges: ['e-batch-inv'],
    edgeLabels: { 'e-inv-db': '2 · consulta stock' },
    extraEdges: [{ id: 'ef-api-inv', from: 'swagger-api', to: 'servicio-inventario', label: '1 · GET /productos', route: 'bottom-right-elbow' }],
    steps: [
      { title: '1. Consulta directa a Inventario (:8081)', text: 'GET /productos o GET /productos/{id}/disponibilidad sin pasar por Pedidos.', nodes: ['swagger-api', 'servicio-inventario'], edges: ['ef-api-inv'] },
      { title: '2. Lee cantidad disponible en inventariodb', text: 'ProductoRepositorio devuelve el stock actual (404 si el producto no existe).', nodes: ['servicio-inventario', 'inventario-db'], edges: ['e-inv-db'] }
    ]
  },
  {
    id: 'inventario-reservas', group: 'Inventario (:8081)', method: 'POST', entry: '/api/inventario/reservas',
    title: 'Reservar o liberar stock directo',
    summary: 'POST /reservas descuenta stock (409 si falta); DELETE /reservas/{id} o por pedido lo repone.',
    example: { in: 'POST /api/inventario/reservas { productoId: 1, pedidoId: 10, cantidad: 2 }', out: '201 Created · { id: 5, estado: "ACTIVA" } (stock 15 → 13)' },
    nodes: ['swagger-api', 'servicio-inventario', 'inventario-db'],
    edges: ['e-inv-db'],
    hideEdges: ['e-batch-inv'],
    edgeLabels: { 'e-inv-db': '2 · mueve stock/reserva' },
    extraEdges: [{ id: 'ef-api-inv-res', from: 'swagger-api', to: 'servicio-inventario', label: '1 · POST/DELETE reservas', route: 'bottom-right-elbow' }],
    steps: [
      { title: '1. Solicitud directa de reserva o liberación', text: 'InventarioControlador recibe POST /reservas o DELETE /reservas/{id}.', nodes: ['swagger-api', 'servicio-inventario'], edges: ['ef-api-inv-res'] },
      { title: '2. Transacción atómica en inventariodb', text: 'InventarioServicio descuenta stock (409 si no alcanza) o marca LIBERADA y repone unidades.', nodes: ['servicio-inventario', 'inventario-db'], edges: ['e-inv-db'] }
    ]
  },
  {
    id: 'batch-expiraciones', group: 'Procesos Batch', method: 'BATCH', entry: 'POST /api/pedidos/batch/expiraciones',
    title: 'Expirar pedidos sin confirmar (>24hs)',
    summary: 'Ejecuta expirarPedidosJob: vence órdenes antiguas en pedidosdb y libera reservas en Inventario.',
    example: { in: 'Pedidos en CREADO con fechaCreacion < ahora - 24hs', out: 'estado: CREADO → EXPIRADO + DELETE /pedidos/{id}/reservas (repone stock)' },
    nodes: ['swagger-api', 'batch-pedidos', 'servicio-pedidos', 'pedidos-db', 'servicio-inventario', 'inventario-db'],
    edges: ['e-api-batch', 'e-ped-db', 'e-batch-inv', 'e-inv-db'],
    hideEdges: ['e-api-pedidos'],
    edgeLabels: { 'e-api-batch': '1 · dispara job >24hs', 'e-ped-db': '3 · guarda EXPIRADO', 'e-batch-inv': '4 · libera stock', 'e-inv-db': '5 · repone unidades' },
    extraEdges: [{ id: 'ef-batch-ped', from: 'batch-pedidos', to: 'servicio-pedidos', label: '2 · lee CREADO >24hs', route: 'bottom-left-elbow' }],
    steps: [
      { title: '1. Disparo manual o al arrancar', text: 'Se ejecuta vía POST /api/pedidos/batch/expiraciones o con PedidosJobRunner (job.enabled=true).', nodes: ['swagger-api', 'batch-pedidos'], edges: ['e-api-batch'] },
      { title: '2. Lee y marca EXPIRADO en pedidosdb', text: 'PedidosItemReader lee página 0 en chunks de 10 (>24hs en CREADO) y guarda EXPIRADO en pedidosdb.', nodes: ['batch-pedidos', 'servicio-pedidos', 'pedidos-db'], edges: ['ef-batch-ped', 'e-ped-db'] },
      { title: '3. Libera stock vencido en Inventario', text: 'PedidosItemWriter llama a DELETE /pedidos/{id}/reservas y repone unidades en inventariodb.', nodes: ['batch-pedidos', 'servicio-inventario', 'inventario-db'], edges: ['e-batch-inv', 'e-inv-db'] }
    ]
  },
  {
    id: 'batch-clientes-cli', group: 'Procesos Batch', method: 'CLI', entry: 'spring.batch.job.enabled=true',
    title: 'Normalizar clientes incompletos',
    summary: 'ClienteJobRunner ejecuta fillClientesJob en chunks de 10 y rellena teléfonos y direcciones nulas.',
    example: { in: '{ id: 3, telefono: null, direccion: null }', out: '{ id: 3, telefono: "0000-0000", direccion: "Sin domicilio" }' },
    nodes: ['batch-clientes', 'clientes-db'],
    edges: ['e-bcli-db'],
    edgeLabels: { 'e-bcli-db': '1 · rellena nulos (×10)' },
    steps: [
      { title: '1. Arranque por bandera CLI', text: 'ClienteJobRunner lanza fillClientesJob al iniciar Clientes con spring.batch.job.enabled=true.', nodes: ['batch-clientes'], edges: [] },
      { title: '2. Normaliza nulos en clientesdb', text: 'Reemplaza telefono NULL por "0000-0000" y direccion NULL por "Sin domicilio" en chunks de 10.', nodes: ['batch-clientes', 'clientes-db'], edges: ['e-bcli-db'] }
    ]
  }
];
