window.MapaArq = window.MapaArq || {};

/**
 * Nivel 2: sub-bloques internos por bloque en orden real de ejecución.
 * - app ("Cómo trabaja adentro"): piezas que actúan en tiempo de ejecución (abren al inicio de cada clase).
 * - infra ("Build, BD y tests"): compilación, propiedades, migraciones Flyway, scripts SQL y tests.
 */
window.MapaArq.BLOCK_FILES = {
  'swagger-api': {
    app: [
      { title: '1. Configuración OpenAPI', file: 'servicio-inventario/src/main/java/com/fube/inventario/config/OpenApiConfig.java (customOpenAPI)', line: 10, uiSel: '#sec-inventario', uiLabel: 'Swagger Inventario', desc: 'Configura Swagger UI junto a las anotaciones @Tag y @Operation de los 3 controladores.' },
      { title: '2. Contratos REST Pedidos', file: 'servicio-pedidos/src/main/java/com/fube/pedidos/controladores/PedidoControlador.java (crear, buscarPorId, actualizarEstado, ejecutarBatch)', line: 26, uiSel: '#sec-pedidos', uiLabel: 'Swagger Pedidos', desc: 'Expone creación, consultas, cambio de estado (PATCH) y disparo manual del batch.' },
      { title: '3. Trazabilidad en los 3 servicios', file: 'src/main/java/com/fube/clientes/config/TraceFilter.java (doFilterInternal)', line: 20, uiSel: '#sw-response', uiLabel: 'Header X-Trace-Id', desc: 'Replica OncePerRequestFilter en los 3 puertos para leer o generar X-Trace-Id en MDC.' }
    ],
    infra: [
      { title: 'Guía de arranque y Swagger', file: 'README.md', line: 34, desc: 'Documenta los puertos 8080, 8081 y 8082 y sus URLs /swagger-ui.html.' },
      { title: 'Dependencia Springdoc', file: 'build.gradle', line: 25, desc: 'Declara springdoc-openapi-starter-webmvc-ui:2.5.0 en los 3 proyectos Gradle.' }
    ]
  },
  'servicio-clientes': {
    app: [
      { title: '1. Filtro de trazabilidad', file: 'src/main/java/com/fube/clientes/config/TraceFilter.java (doFilterInternal)', line: 20, uiSel: '#sec-clientes', uiLabel: 'Swagger Clientes', desc: 'Genera o propaga X-Trace-Id en MDC y registra método, ruta, estado y duración.' },
      { title: '2. Controlador REST /api/clientes', file: 'src/main/java/com/fube/clientes/controladores/ClienteControlador.java (crear, buscarPorId, buscarTodos, actualizar, eliminar, buscarPedidosPorCliente)', line: 17, uiSel: '#sec-clientes', uiLabel: 'Endpoints Clientes', desc: 'Recibe todas las peticiones HTTP de Clientes, valida @Valid ClienteDTO y delega al servicio.' },
      { title: '3. Lógica de negocio y máscara PII', file: 'src/main/java/com/fube/clientes/servicios/ClienteServicioImpl.java (crear, buscarPorId, buscarTodos, actualizar, eliminar, buscarPedidosPorCliente)', line: 14, uiSel: '#sec-clientes', uiLabel: 'GET /clientes/{id}', desc: 'Ejecuta CRUD sobre clientesdb, enmascara nombre/email en buscarPorId y valida ID antes de pedir pedidos.' },
      { title: '4. Cliente HTTP hacia Pedidos', file: 'src/main/java/com/fube/clientes/servicios/PedidoClient.java (obtenerPedidosPorCliente)', line: 15, uiSel: '#sec-clientes', uiLabel: 'GET /{id}/pedidos', desc: 'NO toca BD: llama por HTTP (RestClient) a Pedidos :8082/api/pedidos/cliente/{id} con X-Trace-Id.' },
      { title: '5. Manejo global de errores', file: 'src/main/java/com/fube/clientes/excepciones/GlobalExceptionHandler.java (handleClienteNoEncontrado, handleValidacion, handleGeneral)', line: 15, uiSel: '#sw-response', uiLabel: 'Respuesta Error JSON', desc: 'Traduce 400 (validaciones), 404 (cliente inexistente) y 500 a ErrorRespuesta.' }
    ],
    infra: [
      { title: 'Build Gradle y JaCoCo', file: 'build.gradle', line: 25, desc: 'Java 17, Spring Boot 3.3, Batch, Flyway, Statsig 1.24 y cobertura mínima 15%.' },
      { title: 'Propiedades de Clientes', file: 'src/main/resources/application.properties', line: 1, desc: 'Conecta a clientesdb, pedidos.service.url=:8082 y statsig.default-mask-pii=true.' },
      { title: 'Integración con MockServer', file: 'src/test/java/com/fube/clientes/controladores/ClientePedidosIntegrationTest.java', line: 1, desc: 'Prueba la llamada síncrona a Pedidos junto a tests unitarios de servicio, repo y controlador.' }
    ]
  },
  'servicio-pedidos': {
    app: [
      { title: '1. Filtro de trazabilidad', file: 'servicio-pedidos/src/main/java/com/fube/pedidos/config/TraceFilter.java (doFilterInternal)', line: 20, uiSel: '#sec-pedidos', uiLabel: 'Swagger Pedidos', desc: 'Registra X-Trace-Id en MDC y mide la duración de cada request en el puerto 8082.' },
      { title: '2. Controlador REST /api/pedidos', file: 'servicio-pedidos/src/main/java/com/fube/pedidos/controladores/PedidoControlador.java (crear, buscarPorId, buscarTodos, actualizarEstado, ejecutarBatch)', line: 26, uiSel: '#btn-ped-ok', uiLabel: 'Endpoints Pedidos', desc: 'Recibe el JSON HTTP, lo valida (@Valid), lo convierte en entidad Pedido vía PedidoMapper y delega al servicio.' },
      { title: '3. Servicio de pedidos', file: 'servicio-pedidos/src/main/java/com/fube/pedidos/servicios/PedidoServicioImpl.java (crear, confirmar, cancelar, buscarPorId, actualizar, eliminar)', line: 22, uiSel: '#btn-ped-err', uiLabel: 'Orquestación + 409', desc: 'Valida cliente por HTTP, guarda la fila en pedidosdb vía PedidoRepositorio, pide reservar stock y borra si falla.' },
      { title: '4. Cliente HTTP hacia Clientes', file: 'servicio-pedidos/src/main/java/com/fube/pedidos/clientes/ClienteClient.java (existeCliente, obtenerCliente)', line: 13, uiSel: '#sec-clientes', uiLabel: 'Consulta Clientes :8080', desc: 'NO toca ninguna BD: llama por HTTP (GET :8080/api/clientes/{id}) a Clientes y devuelve true/false (404 → false).' },
      { title: '5. Cliente HTTP hacia Inventario', file: 'servicio-pedidos/src/main/java/com/fube/pedidos/clientes/InventarioClient.java (reservarItem, liberarReservasPorPedido)', line: 20, uiSel: '#btn-ped-canc', uiLabel: 'Reserva / libera :8081', desc: 'NO toca ninguna BD: llama por HTTP a Inventario :8081 para reservar o liberar stock (distingue 409, 404, 502 y 503).' },
      { title: '6. Traductor de excepciones', file: 'servicio-pedidos/src/main/java/com/fube/pedidos/excepciones/GlobalExceptionHandler.java (manejarValidacion, manejarStockInsuficiente, manejarRecursoNoEncontrado, manejarServicioExterno)', line: 14, uiSel: '#sw-response', uiLabel: 'ErrorDetalleDTO', desc: 'Convierte errores de negocio y fallos remotos (400, 404, 409, 502, 503) en JSON uniforme.' }
    ],
    infra: [
      { title: 'Build Gradle y JaCoCo', file: 'servicio-pedidos/build.gradle', line: 25, desc: 'Spring Boot 3.3, Validation, JPA, Batch, Flyway y cobertura mínima 30%.' },
      { title: 'Propiedades de Pedidos', file: 'servicio-pedidos/src/main/resources/application.properties', line: 1, desc: 'Puerto 8082, pedidosdb (:5432), clientes.url (:8080) e inventario.url (:8081).' },
      { title: 'Suite de tests (7 clases)', file: 'servicio-pedidos/src/test/java/com/fube/pedidos/servicios/PedidoServicioTest.java', line: 1, desc: 'Cubre servicio, ClienteClient, InventarioClient, controlador, mapper, repositorio y batch.' }
    ]
  },
  'servicio-inventario': {
    app: [
      { title: '1. Filtro de trazabilidad', file: 'servicio-inventario/src/main/java/com/fube/inventario/config/TraceFilter.java (doFilterInternal)', line: 20, uiSel: '#sec-inventario', uiLabel: 'Swagger Inventario', desc: 'Carga X-Trace-Id en MDC y registra tiempo de respuesta en el puerto 8081.' },
      { title: '2. Controlador REST /api/inventario', file: 'servicio-inventario/src/main/java/com/fube/inventario/controladores/InventarioControlador.java (listarProductos, consultarDisponibilidad, crearReserva, liberarReserva, liberarReservasPorPedido)', line: 24, uiSel: '#sec-inventario', uiLabel: 'Endpoints Inventario', desc: 'Expone catálogo, stock disponible, creación de reservas y liberación individual o por pedido.' },
      { title: '3. Servicio transaccional de stock', file: 'servicio-inventario/src/main/java/com/fube/inventario/servicios/InventarioServicio.java (listarProductos, consultarDisponibilidad, crearReserva, liberarReserva, liberarReservasPorPedido)', line: 21, uiSel: '#sec-inventario', uiLabel: 'Reservas y stock', desc: 'Descuenta unidades en @Transactional (409 si falta) y repone stock al liberar reservas ACTIVA.' },
      { title: '4. Manejo global de errores', file: 'servicio-inventario/src/main/java/com/fube/inventario/excepciones/GlobalExceptionHandler.java (manejarStockInsuficiente, manejarRecursoNoEncontrado, manejarErrorGeneral)', line: 12, uiSel: '#sw-response', uiLabel: 'ErrorDetalleDTO', desc: 'Responde 409 Conflict por stock insuficiente, 404 Not Found y 500 JSON.' }
    ],
    infra: [
      { title: 'Build Gradle y JaCoCo', file: 'servicio-inventario/build.gradle', line: 25, desc: 'Spring Boot 3.3, JPA, Flyway, Lombok y cobertura mínima 30%.' },
      { title: 'Propiedades de Inventario', file: 'servicio-inventario/src/main/resources/application.properties', line: 1, desc: 'Puerto 8081, conexión a inventariodb y formato de logs con traceId.' },
      { title: 'Tests de stock y reservas', file: 'servicio-inventario/src/test/java/com/fube/inventario/servicios/InventarioServicioTest.java', line: 1, desc: 'Valida creación/liberación de reservas, stock insuficiente, controlador y repositorio.' }
    ]
  },
  statsig: {
    app: [
      { title: '1. Evaluador de gate mask-pii', file: 'src/main/java/com/fube/clientes/servicios/StatsigService.java (init, isMaskPiiEnabled, shutdown)', line: 16, uiSel: '#sec-clientes', uiLabel: 'GET /clientes/{id}', desc: 'Inicializa Statsig (timeout 3s) y evalúa mask-pii; si falta clave real devuelve default-mask-pii.' }
    ],
    infra: [
      { title: 'Clave y fallback local', file: 'src/main/resources/application.properties', line: 18, desc: 'Define statsig.server-secret-key y statsig.default-mask-pii=true.' },
      { title: 'Dependencia SDK servidor', file: 'build.gradle', line: 33, desc: 'Declara com.statsig:serversdk:1.24.0 en el servicio de Clientes.' }
    ]
  },
  'batch-pedidos': {
    app: [
      { title: '1. Disparo al arrancar (CLI)', file: 'servicio-pedidos/src/main/java/com/fube/pedidos/batch/PedidosJobRunner.java (run)', line: 15, uiSel: '#sec-batch', uiLabel: 'Batch Expiraciones', desc: 'CommandLineRunner condicional cuando spring.batch.job.enabled=true (aparte del endpoint REST).' },
      { title: '2. Configuración del job', file: 'servicio-pedidos/src/main/java/com/fube/pedidos/batch/PedidosBatchConfig.java (expirarPedidosStep, expirarPedidosJob)', line: 25, uiSel: '#sec-batch', uiLabel: 'expirarPedidosJob', desc: 'Define chunks de 10, evita doble ejecución de Spring Boot y loguea el resumen de la corrida.' },
      { title: '3. Lectura de vencidos (>24hs)', file: 'servicio-pedidos/src/main/java/com/fube/pedidos/batch/PedidosItemReader.java (doOpen, getPage, read)', line: 14, uiSel: '#sec-batch', uiLabel: 'Lee CREADO >24hs', desc: 'Consulta pedidos CREADO con más de 24hs fijando página 0 para no saltear filas al expirar.' },
      { title: '4. Cambio a EXPIRADO', file: 'servicio-pedidos/src/main/java/com/fube/pedidos/batch/PedidosItemProcessor.java (process)', line: 13, uiSel: '#sec-pedidos', uiLabel: 'Estado EXPIRADO', desc: 'Cambia cada pedido leído a estado EXPIRADO y actualiza fechaActualizacion.' },
      { title: '5. Guardado y liberación', file: 'servicio-pedidos/src/main/java/com/fube/pedidos/batch/PedidosItemWriter.java (write)', line: 13, uiSel: '#sec-inventario', uiLabel: 'Libera reservas', desc: 'Persiste el chunk en pedidosdb y llama a InventarioClient.liberarReservasPorPedido.' }
    ],
    infra: [
      { title: 'Esquema y flag de Batch', file: 'servicio-pedidos/src/main/resources/application.properties', line: 28, desc: 'initialize-schema=always y job.enabled=false para correr solo bajo demanda.' },
      { title: 'Tests del proceso batch', file: 'servicio-pedidos/src/test/java/com/fube/pedidos/batch/PedidosBatchTest.java', line: 1, desc: 'Verifica expiración de órdenes >24hs y llamada de liberación a Inventario.' }
    ]
  },
  'batch-clientes': {
    app: [
      { title: '1. Arranque condicional (CLI)', file: 'src/main/java/com/fube/clientes/batch/ClienteJobRunner.java (run)', line: 16, uiSel: '#sec-batch', uiLabel: 'Batch Clientes CLI', desc: 'ApplicationRunner que lanza fillClientesJob con timestamp único si job.enabled=true.' },
      { title: '2. Configuración del step', file: 'src/main/java/com/fube/clientes/batch/ClienteBatchConfig.java (fillClientesStep, fillClientesJob)', line: 19, uiSel: '#sec-batch', uiLabel: 'fillClientesJob', desc: 'Procesa en chunks de 10 con listener de inicio y estado final.' },
      { title: '3. Lectura de incompletos', file: 'src/main/java/com/fube/clientes/batch/ClienteItemReader.java (read)', line: 11, uiSel: '#sec-clientes', uiLabel: 'Clientes incompletos', desc: 'JpaPagingItemReader que consulta clientes donde telefono IS NULL o direccion IS NULL.' },
      { title: '4. Relleno por defecto', file: 'src/main/java/com/fube/clientes/batch/ClienteItemProcessor.java (process)', line: 10, uiSel: '#sec-clientes', uiLabel: 'Defaults contacto', desc: 'Asigna "0000-0000" a teléfono nulo y "Sin domicilio" a dirección nula.' },
      { title: '5. Escritura por lotes', file: 'src/main/java/com/fube/clientes/batch/ClienteItemWriter.java (write)', line: 12, uiSel: '#sw-response', uiLabel: 'Guarda chunk ×10', desc: 'Persiste cada chunk normalizado en clientesdb con ClienteRepositorio.saveAll().' }
    ],
    infra: [
      { title: 'Reset de datos nulos', file: 'src/main/resources/scripts/reset_clientes.sql', line: 1, desc: 'Restaura teléfonos y direcciones nulas según el patrón del seed V2.' },
      { title: 'Limpieza de metadatos Batch', file: 'src/main/resources/scripts/drop-batch-tables.sql', line: 1, desc: 'Elimina tablas y secuencias BATCH_* para repetir corridas limpias.' }
    ]
  },
  'clientes-db': {
    schema: {
      tables: [{ name: 'clientes (92 filas seed)', cols: 'id PK · nombre · apellido · email UNIQUE · telefono? · direccion? · fecha_alta' }],
      states: [{ label: 'Normalización Batch', flow: 'telefono/direccion NULL → "0000-0000" / "Sin domicilio"' }]
    },
    app: [
      { title: '1. Repositorio JPA (tabla clientes)', file: 'src/main/java/com/fube/clientes/repositorio/ClienteRepositorio.java (save, findById, existsById, findByTelefonoIsNullOrDireccionIsNull)', line: 11, uiSel: '#sec-clientes', uiLabel: 'Swagger Clientes', desc: 'Se conecta a la tabla clientes en PostgreSQL para leer, guardar, editar o borrar filas y buscar nulos.' },
      { title: '2. Entidad tabla clientes', file: 'src/main/java/com/fube/clientes/modelos/Cliente.java (nombre, apellido, email, telefono, direccion, prePersist)', line: 13, uiSel: '#sec-clientes', uiLabel: 'Swagger Clientes', desc: 'Mapea cada columna de clientes (email único) y completa fecha_alta en @PrePersist.' }
    ],
    infra: [
      { title: 'Creación de BD clientesdb', file: 'scripts/init-databases.sql', line: 12, desc: 'Ejecuta CREATE DATABASE clientesdb; en PostgreSQL localhost:5432.' },
      { title: 'Flyway V1 — Tabla clientes', file: 'src/main/resources/db/migration/V1__create_clientes_table.sql (clientes)', line: 1, desc: 'Crea la tabla clientes con email UNIQUE al iniciar el servicio.' },
      { title: 'Flyway V2 — Seed 92 clientes', file: 'src/main/resources/db/migration/V2__seed_clientes.sql (clientes_id_seq)', line: 1, desc: 'Carga 92 clientes iniciales con campos nulos para probar el batch.' },
      { title: 'Flyway V3 — Columna fecha_alta', file: 'src/main/resources/db/migration/V3__add_fecha_alta_to_clientes.sql (fecha_alta)', line: 1, desc: 'Agrega fecha_alta con CURRENT_TIMESTAMP por defecto.' }
    ]
  },
  'pedidos-db': {
    schema: {
      tables: [
        { name: 'pedidos', cols: 'id PK · cliente_id · estado · monto_total · fecha_creacion · fecha_actualizacion' },
        { name: 'item_pedidos', cols: 'id PK · pedido_id FK · producto_id · cantidad · precio_unitario' }
      ],
      relations: ['pedidos (1) ──< (N) item_pedidos (ON DELETE CASCADE)'],
      states: [{ label: 'EstadoPedido', flow: 'CREADO → CONFIRMADO | CANCELADO | EXPIRADO (>24hs)' }]
    },
    app: [
      { title: '1. Repositorio JPA (tabla pedidos)', file: 'servicio-pedidos/src/main/java/com/fube/pedidos/repositorio/PedidoRepositorio.java (save, findByClienteId, findByEstado, findByEstadoAndFechaCreacionBefore)', line: 12, uiSel: '#sec-pedidos', uiLabel: 'Swagger Pedidos', desc: 'Se conecta a la tabla pedidos en PostgreSQL para sacar filas, guardar pedidos nuevos + ítems o borrarlos.' },
      { title: '2. Entidad tabla pedidos (cabecera)', file: 'servicio-pedidos/src/main/java/com/fube/pedidos/modelos/Pedido.java (clienteId, estado, montoTotal, items, prePersist, calcularMontoTotal)', line: 20, uiSel: '#sec-pedidos', uiLabel: 'Swagger Pedidos', desc: 'Mapea toda la fila de pedidos: setea CREADO y fechas en @PrePersist, calcula total y guarda ítems en cascada.' },
      { title: '3. Entidad tabla item_pedidos (detalle)', file: 'servicio-pedidos/src/main/java/com/fube/pedidos/modelos/ItemPedido.java (pedido, productoId, cantidad, precioUnitario, getSubtotal)', line: 17, uiSel: '#sec-pedidos', uiLabel: 'Swagger Pedidos', desc: 'Guarda cada producto del pedido vinculado por pedido_id (ON DELETE CASCADE) y calcula su subtotal.' },
      { title: '4. Estados persistidos', file: 'servicio-pedidos/src/main/java/com/fube/pedidos/modelos/EstadoPedido.java (CREADO, CONFIRMADO, CANCELADO, EXPIRADO)', line: 3, uiSel: '#btn-ped-conf', uiLabel: 'PATCH /estado', desc: 'Enum guardado como texto en pedidos.estado para controlar el ciclo de vida del pedido.' }
    ],
    infra: [
      { title: 'Creación de BD pedidosdb', file: 'scripts/init-databases.sql', line: 14, desc: 'Ejecuta CREATE DATABASE pedidosdb; y Spring Batch crea aparte sus tablas BATCH_*.' },
      { title: 'Flyway V1 — Tablas e índices', file: 'servicio-pedidos/src/main/resources/db/migration/V1__create_pedidos_tables.sql (pedidos, item_pedidos)', line: 3, desc: 'Crea pedidos, item_pedidos, FK ON DELETE CASCADE e índices al arrancar el servicio.' }
    ]
  },
  'inventario-db': {
    schema: {
      tables: [
        { name: 'productos (10 filas seed)', cols: 'id PK · nombre · cantidad_disponible INT (>= 0)' },
        { name: 'reservas', cols: 'id PK · producto_id FK · pedido_id · cantidad (> 0) · estado' }
      ],
      relations: ['productos (1) ──< (N) reservas (índices en pedido_id y producto_id)'],
      states: [{ label: 'EstadoReserva', flow: 'ACTIVA (descuenta stock) → LIBERADA (repone stock)' }]
    },
    app: [
      { title: '1. Repositorio de productos', file: 'servicio-inventario/src/main/java/com/fube/inventario/repositorio/ProductoRepositorio.java (findById, findAll, save)', line: 8, uiSel: '#sec-inventario', uiLabel: 'Swagger Inventario', desc: 'Lee el catálogo/stock y guarda el nuevo cantidad_disponible tras reservar o liberar.' },
      { title: '2. Repositorio de reservas', file: 'servicio-inventario/src/main/java/com/fube/inventario/repositorio/ReservaRepositorio.java (save, findByPedidoIdAndEstado)', line: 11, uiSel: '#sec-inventario', uiLabel: 'Swagger Inventario', desc: 'Inserta reservas ACTIVA y busca reservas activas por pedidoId para pasarlas a LIBERADA.' },
      { title: '3. Entidad tabla productos', file: 'servicio-inventario/src/main/java/com/fube/inventario/modelos/Producto.java (nombre, cantidadDisponible)', line: 18, uiSel: '#sec-inventario', uiLabel: 'Swagger Inventario', desc: 'Mapea cada artículo del catálogo con su stock libre actual (CHECK >= 0 en PostgreSQL).' },
      { title: '4. Entidad reservas y estados', file: 'servicio-inventario/src/main/java/com/fube/inventario/modelos/Reserva.java (producto, pedidoId, cantidad, estado)', line: 23, uiSel: '#sec-inventario', uiLabel: 'Swagger Inventario', desc: 'Registra cuántas unidades apartó un pedido y si la reserva sigue ACTIVA o fue LIBERADA.' }
    ],
    infra: [
      { title: 'Creación de BD inventariodb', file: 'scripts/init-databases.sql', line: 13, desc: 'Ejecuta CREATE DATABASE inventariodb; en PostgreSQL localhost:5432.' },
      { title: 'Flyway V1 — Tablas e índices', file: 'servicio-inventario/src/main/resources/db/migration/V1__create_inventario_tables.sql (productos, reservas)', line: 1, desc: 'Crea productos (CHECK >= 0), reservas (CHECK > 0) e índices por pedido y producto.' },
      { title: 'Flyway V2 — Seed 10 productos', file: 'servicio-inventario/src/main/resources/db/migration/V2__seed_productos.sql (productos)', line: 1, desc: 'Inserta 10 artículos tecnológicos iniciales al levantar Inventario por primera vez.' }
    ]
  }
};
