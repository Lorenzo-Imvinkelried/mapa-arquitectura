window.MapaArq = window.MapaArq || {};

/**
 * Contratos detallados de lo que viaja por cada flecha (al hacer clic en una flecha).
 * Incluye flechas base (connections.js) y flechas exclusivas de caminos (extraEdges en flows.js).
 */
window.MapaArq.EDGE_CONTRACTS = {
  'e-api-pedidos': {
    protocol: 'HTTP REST · Puerto 8082',
    endpoint: 'POST /api/pedidos · GET /api/pedidos · PATCH /api/pedidos/{id}/estado',
    headers: ['Content-Type: application/json', 'X-Trace-Id (opcional, se genera si falta)'],
    request: '{ "clienteId": 1, "items": [{ "productoId": 1, "cantidad": 2, "precioUnitario": 1500 }] }',
    response: '201 Created / 200 OK → PedidoDTO { id, clienteId, estado, montoTotal, items[] }',
    errors: ['400 Validación (@Valid) o transición de estado inválida', '404 Cliente o pedido inexistente', '409 Stock insuficiente · 502/503 Inventario caído'],
    sender: 'Swagger UI / Cliente HTTP', receiver: 'PedidoControlador.java'
  },
  'e-api-clientes': {
    protocol: 'HTTP REST · Puerto 8080',
    endpoint: 'GET/POST/PUT/DELETE /api/clientes · GET /api/clientes/{id}/pedidos',
    headers: ['Content-Type: application/json', 'X-Trace-Id (opcional)'],
    request: '{ "nombre": "Juan", "apellido": "García", "email": "juan@mail.com", "telefono": "...", "direccion": "..." }',
    response: '200 OK / 201 Created → ClienteDTO (con PII enmascarada en GET /{id}) o List<PedidoDTO>',
    errors: ['400 Datos inválidos (@Valid ClienteDTO)', '404 ClienteNoEncontradoException'],
    sender: 'Swagger UI / Cliente HTTP', receiver: 'ClienteControlador.java'
  },
  'e-api-batch': {
    protocol: 'HTTP REST · Spring Batch',
    endpoint: 'POST http://localhost:8082/api/pedidos/batch/expiraciones',
    headers: ['X-Trace-Id (propaga traza del disparo)'],
    request: 'Sin body (JobParameters recibe timestamp = System.currentTimeMillis())',
    response: '200 OK → "Batch de expiración ejecutado exitosamente"',
    errors: ['500 Error al lanzar expirarPedidosJob (JobLauncher)'],
    sender: 'Swagger UI / PedidosJobRunner.java', receiver: 'PedidoControlador.java → PedidosBatchConfig.java'
  },
  'e-batch-inv': {
    protocol: 'HTTP REST · Síncrono (desde Batch)',
    endpoint: 'DELETE http://localhost:8081/api/inventario/pedidos/{pedidoId}/reservas',
    headers: ['X-Trace-Id (si hay MDC activo)'],
    request: 'Path variable: pedidoId (por cada pedido expirado en el chunk de 10)',
    response: '200 OK → List<ReservaResponseDTO> en estado LIBERADA',
    errors: ['Loguea el error por pedido sin frenar el resto del chunk (PedidosItemWriter)'],
    sender: 'PedidosItemWriter.java → InventarioClient.java', receiver: 'InventarioControlador.java'
  },
  'e-ped-cli': {
    protocol: 'HTTP REST · RestClient síncrono',
    endpoint: 'GET http://localhost:8080/api/clientes/{clienteId}',
    headers: ['X-Trace-Id: <propagado desde MDC>'],
    request: 'Path variable: clienteId (valida existencia antes de crear el pedido)',
    response: '200 OK → Cliente existe (toBodilessEntity())',
    errors: ['404 Not Found → devuelve false y Pedidos lanza RecursoNoEncontradoException (404)', 'Error de red/HTTP → RuntimeException (500)'],
    sender: 'ClienteClient.java (Pedidos)', receiver: 'ClienteControlador.java (Clientes)'
  },
  'e-ped-inv': {
    protocol: 'HTTP REST · RestClient síncrono',
    endpoint: 'POST :8081/api/inventario/reservas  |  DELETE :8081/api/inventario/pedidos/{id}/reservas',
    headers: ['Content-Type: application/json', 'X-Trace-Id: <propagado desde MDC>'],
    request: '{ "pedidoId": 10, "productoId": 1, "cantidad": 2 }',
    response: '201 Created (reserva ACTIVA) o 200 OK (reservas pasadas a LIBERADA)',
    errors: ['409 Conflict → StockInsuficienteException (compensa reservas previas y borra pedido)', '404 Not Found → RecursoNoEncontradoException', '502/503 → ServicioExternoException (Inventario caído o error remoto)'],
    sender: 'InventarioClient.java (Pedidos)', receiver: 'InventarioControlador.java (Inventario)'
  },
  'e-cli-statsig': {
    protocol: 'SDK Statsig · Feature Gate',
    endpoint: 'Statsig.checkGateSync(StatsigUser(id), "mask-pii")',
    headers: ['statsig.server-secret-key', 'statsig.default-mask-pii=true'],
    request: 'userId = String.valueOf(clienteId), gate = "mask-pii"',
    response: 'boolean: true → enmascara nombre ("J***"), apellido y email ("*****@****.com")',
    errors: ['Sin clave real o timeout (3s) → fallback automático a statsig.default-mask-pii (true)'],
    sender: 'ClienteServicioImpl.java', receiver: 'StatsigService.java'
  },
  'e-cli-db': {
    protocol: 'JDBC · PostgreSQL (:5432/clientesdb)',
    endpoint: 'Spring Data JPA (ClienteRepositorio)',
    request: 'SELECT / INSERT / UPDATE / DELETE sobre tabla clientes (id, nombre, apellido, email, telefono, direccion, fecha_alta)',
    response: 'Entidad Cliente / List<Cliente> / existsById(id)',
    errors: ['Constraint UNIQUE en email · Validación de esquema Flyway al iniciar'],
    sender: 'ClienteRepositorio.java', receiver: 'PostgreSQL clientesdb'
  },
  'e-ped-db': {
    protocol: 'JDBC · PostgreSQL (:5432/pedidosdb)',
    endpoint: 'Spring Data JPA (PedidoRepositorio)',
    request: 'CRUD en pedidos e item_pedidos (FK ON DELETE CASCADE) + consultas por clienteId, estado y fechaCreacion',
    response: 'Entidad Pedido con sus ItemPedido',
    errors: ['Rollback @Transactional si falla reserva y borrado compensatorio de pedido preliminar'],
    sender: 'PedidoRepositorio.java', receiver: 'PostgreSQL pedidosdb'
  },
  'e-inv-db': {
    protocol: 'JDBC · PostgreSQL (:5432/inventariodb)',
    endpoint: 'Spring Data JPA (ProductoRepositorio + ReservaRepositorio)',
    request: 'Actualiza productos.cantidad_disponible (+/-) e inserta/actualiza reservas (estado ACTIVA/LIBERADA)',
    response: 'Producto y Reserva actualizados dentro de @Transactional',
    errors: ['CHECK (cantidad_disponible >= 0) y CHECK (cantidad > 0) garantizan integridad'],
    sender: 'ProductoRepositorio.java + ReservaRepositorio.java', receiver: 'PostgreSQL inventariodb'
  },
  'e-bcli-db': {
    protocol: 'Spring Batch · JPA Chunks (10)',
    endpoint: 'SELECT c FROM Cliente c WHERE c.telefono IS NULL OR c.direccion IS NULL',
    request: 'Reemplaza telefono NULL → "0000-0000" y direccion NULL → "Sin domicilio"',
    response: 'repositorio.saveAll(chunk) por lotes de 10 clientes',
    errors: ['Requiere spring.batch.job.enabled=true (por defecto desactivado para no correr solo)'],
    sender: 'ClienteItemReader/Processor/Writer.java', receiver: 'PostgreSQL clientesdb'
  },
  'ef-cli-ped': {
    protocol: 'HTTP REST · RestClient síncrono',
    endpoint: 'GET http://localhost:8082/api/pedidos/cliente/{clienteId}',
    headers: ['X-Trace-Id: <propagado desde MDC>'],
    request: 'Path variable: clienteId (solo se llama tras confirmar que el cliente existe)',
    response: '200 OK → List<PedidoDTO> (vacía [] si no tiene pedidos)',
    errors: ['Error si servicio-pedidos (:8082) no está levantado'],
    sender: 'PedidoClient.java (Clientes)', receiver: 'PedidoControlador.java (Pedidos)'
  },
  'ef-api-inv': {
    protocol: 'HTTP REST · Puerto 8081',
    endpoint: 'GET /api/inventario/productos  |  GET /api/inventario/productos/{id}/disponibilidad',
    headers: ['X-Trace-Id (opcional)'],
    request: 'Sin body (o Path variable productoId)',
    response: '200 OK → List<ProductoDTO> o { id, nombre, cantidadDisponible }',
    errors: ['404 RecursoNoEncontradoException si el productoId no existe'],
    sender: 'Swagger UI / Cliente HTTP', receiver: 'InventarioControlador.java'
  },
  'ef-api-inv-res': {
    protocol: 'HTTP REST · Puerto 8081',
    endpoint: 'POST /api/inventario/reservas  |  DELETE /api/inventario/reservas/{id}',
    headers: ['Content-Type: application/json', 'X-Trace-Id (opcional)'],
    request: '{ "productoId": 1, "pedidoId": 10, "cantidad": 2 } (o Path variable reservaId)',
    response: '201 Created / 200 OK → ReservaResponseDTO { id, productoId, pedidoId, cantidad, estado }',
    errors: ['409 StockInsuficienteException si cantidadDisponible < cantidad', '404 Producto o reserva no encontrada'],
    sender: 'Swagger UI / Cliente HTTP', receiver: 'InventarioControlador.java'
  },
  'ef-batch-ped': {
    protocol: 'Spring Batch · JPA Paging (page 0, chunks 10)',
    endpoint: 'SELECT p FROM Pedido p WHERE p.estado = CREADO AND p.fechaCreacion < now() - 24h',
    request: 'Lee página 0 fija para no saltear registros al pasar estado CREADO → EXPIRADO',
    response: 'Pedido con estado = EXPIRADO y fechaActualizacion renovada',
    errors: ['Si no hay órdenes >24hs finaliza con 0 leídos y estado COMPLETED'],
    sender: 'PedidosItemReader.java + PedidosItemProcessor.java', receiver: 'PedidosItemWriter.java'
  }
};

/**
 * Sobrescrituras específicas de contrato cuando un camino concreto está seleccionado.
 */
window.MapaArq.FLOW_EDGE_CONTRACTS = {
  'pedidos-crear': {
    'e-ped-db': {
      endpoint: 'PedidoRepositorio.save(pedido) → INSERT pedidos + INSERT item_pedidos (CascadeType.ALL)',
      request: 'Guarda cabecera (cliente_id, estado="CREADO", monto_total, fechas) y sus ítems para obtener el pedido.id antes de reservar stock',
      response: 'Pedido guardado con ID autogenerado listo para invocar a Inventario (:8081)'
    }
  },
  'pedidos-rollback': {
    'e-ped-inv': {
      endpoint: '1° POST /api/inventario/reservas (falla) → 2° DELETE /api/inventario/pedidos/{id}/reservas (compensa)',
      request: 'Al fallar un ítem, envía DELETE con pedidoId para liberar las reservas previas del mismo pedido',
      response: 'Compensación completada → luego propaga 409 / 404 / 502 / 503 al cliente',
      errors: ['409 StockInsuficienteException', '502 Bad Gateway (error HTTP de Inventario)', '503 Service Unavailable (Inventario caído)']
    }
  },
  'pedidos-confirmar': {
    'e-api-pedidos': {
      endpoint: 'PATCH http://localhost:8082/api/pedidos/{id}/estado',
      request: '{ "estado": "CONFIRMADO" }',
      response: '200 OK → PedidoDTO con estado = "CONFIRMADO"',
      errors: ['400 IllegalStateException si no está en CREADO', '404 Pedido no encontrado']
    }
  },
  'pedidos-cancelar': {
    'e-api-pedidos': {
      endpoint: 'PATCH http://localhost:8082/api/pedidos/{id}/estado',
      request: '{ "estado": "CANCELADO" }',
      response: '200 OK → PedidoDTO con estado = "CANCELADO" (stock ya repuesto)',
      errors: ['400 Si ya está CANCELADO o EXPIRADO', '404 Pedido no encontrado', '502/503 Si falla liberación en Inventario']
    },
    'e-ped-inv': {
      endpoint: 'DELETE http://localhost:8081/api/inventario/pedidos/{pedidoId}/reservas',
      request: 'Path variable: pedidoId (libera todas las reservas ACTIVA del pedido)',
      response: '200 OK → List<ReservaResponseDTO> pasadas a LIBERADA y stock repuesto'
    }
  },
  'clientes-por-id': {
    'e-api-clientes': {
      endpoint: 'GET http://localhost:8080/api/clientes/{id}',
      request: 'Path variable: id del cliente',
      response: '200 OK → { id, nombre: "J***", apellido: "G***", email: "*****@*****.com", ... }'
    }
  },
  'clientes-pedidos': {
    'e-api-clientes': {
      endpoint: 'GET http://localhost:8080/api/clientes/{id}/pedidos',
      request: 'Path variable: id del cliente',
      response: '200 OK → List<PedidoDTO> traída en vivo desde servicio-pedidos (:8082)'
    }
  }
};
