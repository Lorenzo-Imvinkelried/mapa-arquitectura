window.MapaArq = window.MapaArq || {};

/**
 * Trazas concretas "Entra → Qué hace en línea exacta → Sale" para aprender viendo
 * cómo viaja y se transforma cada dato paso a paso dentro de cada bloque y flujo.
 */
window.MapaArq.BLOCK_TRACES = {
  'swagger-api': {
    app: [
      { in: 'GET /swagger-ui.html', op: 'arma metadata OAS 3.0', at: 'servicio-inventario/src/main/java/com/fube/inventario/config/OpenApiConfig.java', line: 13, out: 'UI interactiva de endpoints' },
      { in: 'JSON desde Swagger', op: 'enruta a /api/pedidos, /clientes o /inventario', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/controladores/PedidoControlador.java', line: 43, out: 'DTO validado hacia servicio' },
      { in: 'HTTP request sin traza', op: 'crea X-Trace-Id y lo carga en MDC', at: 'src/main/java/com/fube/clientes/config/TraceFilter.java', line: 35, out: 'request + X-Trace-Id: a1b2c3d4' }
    ]
  },
  'servicio-clientes': {
    app: [
      { in: 'GET /api/clientes/1', op: 'asigna traceId en MDC y response header', at: 'src/main/java/com/fube/clientes/config/TraceFilter.java', line: 35, out: 'request + [traceId=a1b2c3d4]' },
      { in: 'id = 1 (o JSON ClienteDTO)', op: 'valida @Valid y delega al servicio', at: 'src/main/java/com/fube/clientes/controladores/ClienteControlador.java', line: 35, out: 'llamada servicio.buscarPorId(1)' },
      { in: 'Cliente { nombre: "Juan", email: "juan@gmail.com" }', op: 'chequea mask-pii y tapa nombre/email', at: 'src/main/java/com/fube/clientes/servicios/ClienteServicioImpl.java', line: 38, out: '{ nombre: "J***", email: "*****@*****.com" }' },
      { in: 'clienteId = 1 + MDC traceId', op: 'inyecta X-Trace-Id y llama GET :8082', at: 'src/main/java/com/fube/clientes/servicios/PedidoClient.java', line: 40, out: 'List<PedidoDTO> del cliente 1' },
      { in: 'ClienteNoEncontradoException(99)', op: 'arma ErrorRespuesta con status y hora', at: 'src/main/java/com/fube/clientes/excepciones/GlobalExceptionHandler.java', line: 17, out: '404 { status: 404, mensaje: "..." }' }
    ]
  },
  'servicio-pedidos': {
    app: [
      { in: 'POST /api/pedidos (sin header)', op: 'genera X-Trace-Id (8 chars) en MDC', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/config/TraceFilter.java', line: 35, out: 'request + X-Trace-Id: a1b2c3d4' },
      { in: '{ clienteId: 1, items: [{ prod: 1, cant: 2, $1500 }] }', op: 'valida @Valid JSON y PedidoMapper.toEntity() lo convierte en entidad Pedido', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/controladores/PedidoControlador.java', line: 43, out: 'Entidad Pedido { clienteId: 1, total: 3000 }' },
      { in: 'Entidad Pedido sin ID', op: 'valida cliente por HTTP → estado=CREADO → save() en pedidosdb → reserva stock', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/servicios/PedidoServicioImpl.java', line: 63, out: 'PedidoDTO { id: 10, estado: CREADO } (201)' },
      { in: 'clienteId = 1 + X-Trace-Id', op: 'NO toca BD: hace GET HTTP a servicio-clientes (:8080/api/clientes/1)', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/clientes/ClienteClient.java', line: 41, out: 'boolean true (200 OK) o false si 404' },
      { in: '{ pedidoId: 10, productoId: 1, cant: 2 }', op: 'NO toca BD: hace POST HTTP a servicio-inventario (:8081/api/inventario/reservas)', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/clientes/InventarioClient.java', line: 51, out: '201 ACTIVA (si 409/503 lanza y compensa)' },
      { in: 'StockInsuficiente / ServicioExterno', op: 'traduce excepción a status HTTP real', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/excepciones/GlobalExceptionHandler.java', line: 32, out: '409 Conflict o 502/503 ErrorDetalleDTO' }
    ]
  },
  'servicio-inventario': {
    app: [
      { in: 'POST /api/inventario/reservas + X-Trace-Id', op: 'copia X-Trace-Id entrante al MDC', at: 'servicio-inventario/src/main/java/com/fube/inventario/config/TraceFilter.java', line: 35, out: 'mismo traceId correlacionado en logs' },
      { in: '{ productoId: 1, pedidoId: 10, cant: 2 }', op: 'enruta a InventarioServicio.crearReserva()', at: 'servicio-inventario/src/main/java/com/fube/inventario/controladores/InventarioControlador.java', line: 46, out: '201 Created → ReservaResponseDTO' },
      { in: 'Producto(stock: 15) + cant: 2', op: 'valida >= 2, resta 15-2=13 y crea Reserva', at: 'servicio-inventario/src/main/java/com/fube/inventario/servicios/InventarioServicio.java', line: 55, out: 'stock = 13 + Reserva(estado: ACTIVA)' },
      { in: 'StockInsuficiente (disp: 10 < 99)', op: 'atrapa y construye ErrorDetalleDTO', at: 'servicio-inventario/src/main/java/com/fube/inventario/excepciones/GlobalExceptionHandler.java', line: 14, out: '409 Conflict { mensaje: "Stock insuficiente..." }' }
    ]
  },
  statsig: {
    app: [
      { in: 'userId = "1", gate = "mask-pii"', op: 'consulta Statsig SDK (o fallback local)', at: 'src/main/java/com/fube/clientes/servicios/StatsigService.java', line: 49, out: 'true → Clientes enmascara PII' }
    ]
  },
  'batch-pedidos': {
    app: [
      { in: 'flag spring.batch.job.enabled=true', op: 'crea JobParameters(timestamp) y dispara', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/batch/PedidosJobRunner.java', line: 31, out: 'ejecución única de expirarPedidosJob' },
      { in: 'expirarPedidosJob', op: 'arma chunks transaccionales de a 10', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/batch/PedidosBatchConfig.java', line: 48, out: 'pipeline Reader → Processor → Writer' },
      { in: 'ahora - 24hs (:fechaLimite)', op: 'lee página 0 fija de CREADO vencidos', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/batch/PedidosItemReader.java', line: 31, out: 'Pedido { id: 4, estado: CREADO, >24hs }' },
      { in: 'Pedido { id: 4, estado: CREADO }', op: 'setEstado(EXPIRADO) + fechaActualizacion', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/batch/PedidosItemProcessor.java', line: 19, out: 'Pedido { id: 4, estado: EXPIRADO }' },
      { in: 'chunk de pedidos EXPIRADO', op: 'saveAll() en BD + DELETE reservas :8081', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/batch/PedidosItemWriter.java', line: 38, out: 'BD EXPIRADO + stock repuesto' }
    ]
  },
  'batch-clientes': {
    app: [
      { in: 'flag spring.batch.job.enabled=true', op: 'lanza fillClientesJob con timestamp', at: 'src/main/java/com/fube/clientes/batch/ClienteJobRunner.java', line: 31, out: 'corrida del batch en clientesdb' },
      { in: 'fillClientesJob', op: 'configura chunks de 10 clientes', at: 'src/main/java/com/fube/clientes/batch/ClienteBatchConfig.java', line: 28, out: 'pipeline Reader → Processor → Writer' },
      { in: 'tabla clientes (92 filas)', op: 'WHERE telefono IS NULL OR direccion IS NULL', at: 'src/main/java/com/fube/clientes/batch/ClienteItemReader.java', line: 16, out: 'Cliente { id: 3, tel: null, dir: null }' },
      { in: '{ tel: null, dir: null }', op: 'completa defaults faltantes', at: 'src/main/java/com/fube/clientes/batch/ClienteItemProcessor.java', line: 20, out: '{ tel: "0000-0000", dir: "Sin domicilio" }' },
      { in: 'chunk de 10 clientes normalizados', op: 'repositorio.saveAll(chunk)', at: 'src/main/java/com/fube/clientes/batch/ClienteItemWriter.java', line: 26, out: 'UPDATE masivo en clientesdb' }
    ]
  },
  'clientes-db': {
    app: [
      { in: 'Cliente { nombre: "Ana", email: "ana@mail.com" }', op: 'save() / findById() / existsById()', at: 'src/main/java/com/fube/clientes/repositorio/ClienteRepositorio.java', line: 11, out: 'fila en tabla clientes (id: 93)' },
      { in: 'entidad Cliente sin fechaAlta', op: '@PrePersist completa fechaAlta = now()', at: 'src/main/java/com/fube/clientes/modelos/Cliente.java', line: 38, out: 'fila { id: 93, ..., fecha_alta: 2026-... }' }
    ]
  },
  'pedidos-db': {
    app: [
      { in: 'Pedido { clienteId: 1, items: [1×2] }', op: 'save() dispara INSERT y genera BIGSERIAL', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/repositorio/PedidoRepositorio.java', line: 12, out: 'Pedido con id = 10 asignado por BD' },
      { in: 'Pedido { id: 10, items: [2 × $1500] }', op: '@PrePersist setea fechas + calcularMontoTotal()', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/modelos/Pedido.java', line: 47, out: 'fila pedidos { id: 10, CREADO, $3000 }' },
      { in: 'ItemPedido { prod: 1, cant: 2, $1500 }', op: 'CascadeType.ALL pega pedido_id = 10 + subtotal', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/modelos/ItemPedido.java', line: 24, out: 'fila item_pedidos { pedido_id: 10, $3000 }' },
      { in: 'pedidos.estado = "CREADO"', op: 'transición por PATCH /estado o Batch >24hs', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/modelos/EstadoPedido.java', line: 3, out: 'CONFIRMADO | CANCELADO | EXPIRADO' }
    ]
  },
  'inventario-db': {
    app: [
      { in: 'productoId = 1', op: 'findById(1) y save() con nuevo stock', at: 'servicio-inventario/src/main/java/com/fube/inventario/repositorio/ProductoRepositorio.java', line: 8, out: 'productos.cantidad_disponible: 15 → 13' },
      { in: 'pedidoId = 10, estado = ACTIVA', op: 'inserta ACTIVA o busca activas para liberar', at: 'servicio-inventario/src/main/java/com/fube/inventario/repositorio/ReservaRepositorio.java', line: 11, out: 'filas de reservas del pedido 10' },
      { in: 'cantidadDisponible = 15 - 2', op: 'PostgreSQL valida CHECK (>= 0)', at: 'servicio-inventario/src/main/java/com/fube/inventario/modelos/Producto.java', line: 27, out: 'fila productos { id: 1, disp: 13 }' },
      { in: 'Producto #1 + pedidoId: 10 + cant: 2', op: 'guarda vínculo FK producto_id + estado', at: 'servicio-inventario/src/main/java/com/fube/inventario/modelos/Reserva.java', line: 31, out: 'fila reservas { id: 5, estado: ACTIVA }' }
    ]
  }
};

/**
 * Trazas visuales paso a paso para los flujos críticos en el Mapa General (Nivel 1).
 */
window.MapaArq.FLOW_STEP_TRACES = {
  'pedidos-crear': [
    { in: 'POST /api/pedidos { clienteId: 1, prod: 1 ×2 }', op: '@Valid + genera X-Trace-Id', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/controladores/PedidoControlador.java', line: 43, out: 'Pedido hacia PedidoServicioImpl' },
    { in: 'GET :8080/api/clientes/1 + X-Trace-Id', op: 'busca en clientesdb + evalúa mask-pii', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/clientes/ClienteClient.java', line: 41, out: '200 OK → cliente existe (true)' },
    { in: 'Pedido { clienteId: 1, items: [2 × $1500] }', op: 'estado=CREADO, total=3000, INSERT pedidosdb', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/servicios/PedidoServicioImpl.java', line: 63, out: 'Pedido { id: 10, estado: CREADO }' },
    { in: 'POST :8081/reservas { pedidoId: 10, prod: 1, cant: 2 }', op: 'descuenta stock 15→13 y guarda ACTIVA', at: 'servicio-inventario/src/main/java/com/fube/inventario/servicios/InventarioServicio.java', line: 55, out: '201 Created { id: 10, total: 3000 }' }
  ],
  'pedidos-rollback': [
    { in: 'POST /api/pedidos { prod: 6, cant: 99 }', op: 'cliente válido → guarda preliminar id=11', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/servicios/PedidoServicioImpl.java', line: 63, out: 'Pedido { id: 11 } intenta reservar' },
    { in: 'POST :8081/reservas (disp: 10 < 99)', op: 'Inventario rechaza con 409 Conflict', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/clientes/InventarioClient.java', line: 59, out: 'StockInsuficienteException' },
    { in: 'catch RuntimeException (pedidoId=11)', op: 'DELETE reservas previas + delete(pedido 11)', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/servicios/PedidoServicioImpl.java', line: 78, out: '409 Conflict · BD y stock limpios' }
  ],
  'pedidos-cancelar': [
    { in: 'PATCH /api/pedidos/10/estado { CANCELADO }', op: 'valida que esté CREADO o CONFIRMADO', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/servicios/PedidoServicioImpl.java', line: 162, out: 'inicia cancelación del pedido 10' },
    { in: 'DELETE :8081/api/inventario/pedidos/10/reservas', op: 'marca LIBERADA y suma stock 13 → 15', at: 'servicio-inventario/src/main/java/com/fube/inventario/servicios/InventarioServicio.java', line: 85, out: '200 OK · stock repuesto' },
    { in: 'Pedido #10 con stock ya liberado', op: 'setEstado(CANCELADO) + save() en pedidosdb', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/servicios/PedidoServicioImpl.java', line: 175, out: '200 OK { id: 10, estado: CANCELADO }' }
  ],
  'clientes-por-id': [
    { in: 'GET /api/clientes/1', op: 'TraceFilter asigna X-Trace-Id', at: 'src/main/java/com/fube/clientes/controladores/ClienteControlador.java', line: 35, out: 'buscarPorId(1)' },
    { in: 'SELECT * FROM clientes WHERE id = 1', op: 'ClienteRepositorio.findById(1)', at: 'src/main/java/com/fube/clientes/servicios/ClienteServicioImpl.java', line: 33, out: 'Juan García <juan.garcia1@gmail.com>' },
    { in: 'Statsig gate "mask-pii" = true', op: 'enmascara nombre, apellido y email', at: 'src/main/java/com/fube/clientes/servicios/ClienteServicioImpl.java', line: 38, out: '{ nombre: "J***", email: "************@*****.com" }' }
  ],
  'batch-expiraciones': [
    { in: 'POST /api/pedidos/batch/expiraciones', op: 'JobLauncher inicia expirarPedidosJob', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/controladores/PedidoControlador.java', line: 110, out: 'corrida Batch con timestamp único' },
    { in: 'Pedidos CREADO con fecha < ahora-24hs', op: 'lee página 0 ×10 y cambia a EXPIRADO', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/batch/PedidosItemProcessor.java', line: 19, out: 'chunk guardado como EXPIRADO' },
    { in: 'cada pedidoId expirado del chunk', op: 'DELETE :8081/pedidos/{id}/reservas', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/batch/PedidosItemWriter.java', line: 38, out: '200 OK · reservas LIBERADA + stock repuesto' }
  ]
};
