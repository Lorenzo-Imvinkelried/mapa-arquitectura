window.MapaArq = window.MapaArq || {};

/**
 * Nivel 2: archivos reales de cada bloque explicados paso a paso en lenguaje natural.
 * - app: flujo interno ("Cómo trabaja adentro").
 * - infra: compilación, configuración, migraciones y tests ("Build, BD y tests").
 */
window.MapaArq.BLOCK_FILES = {
  'swagger-api': {
    app: [
      { title: '1. Documentación OpenAPI', file: 'servicio-inventario/src/main/java/com/fube/inventario/config/OpenApiConfig.java', desc: 'Configura Swagger UI junto a las anotaciones @Tag y @Operation de los 3 controladores.' },
      { title: '2. Contratos REST expuestos', file: 'ClienteControlador.java · PedidoControlador.java · InventarioControlador.java', desc: 'Permite probar altas, consultas, reservas, cambios de estado y el batch de expiración.' },
      { title: '3. Trazabilidad punta a punta', file: 'TraceFilter.java (en los 3 microservicios)', desc: 'Acepta o genera el header X-Trace-Id en cada llamada para seguir el recorrido en logs.' }
    ],
    infra: [
      { title: 'Guía de arranque y URLs', file: 'README.md', desc: 'Documenta los puertos 8080, 8081 y 8082 y el enlace /swagger-ui.html de cada servicio.' },
      { title: 'Librería Springdoc', file: 'build.gradle (en los 3 microservicios)', desc: 'Declara springdoc-openapi-starter-webmvc-ui:2.5.0.' }
    ]
  },
  'servicio-clientes': {
    app: [
      { title: '1. Filtro de trazabilidad', file: 'src/main/java/com/fube/clientes/config/TraceFilter.java', desc: 'OncePerRequestFilter que carga traceId en MDC y mide cada request.' },
      { title: '2. Puerta REST /api/clientes', file: 'src/main/java/com/fube/clientes/controladores/ClienteControlador.java', desc: 'Atiende CRUD de clientes y GET /api/clientes/{id}/pedidos.' },
      { title: '3. Reglas y enmascarado PII', file: 'src/main/java/com/fube/clientes/servicios/ClienteServicioImpl.java', desc: 'Busca clientes y tapa nombre, apellido y email si mask-pii está activo.' },
      { title: '4. Mensajero hacia Pedidos', file: 'src/main/java/com/fube/clientes/servicios/PedidoClient.java', desc: 'Llama por RestClient a :8082/api/pedidos/cliente/{id} propagando X-Trace-Id.' },
      { title: '5. Datos y manejo de errores', file: 'Cliente.java · ClienteRepositorio.java · GlobalExceptionHandler.java', desc: 'Mapea la tabla clientes y responde 400/404/500 con formato uniforme.' }
    ],
    infra: [
      { title: 'Build Gradle y JaCoCo', file: 'build.gradle', desc: 'Java 17, Spring Boot 3.3, Batch, Flyway, Statsig y cobertura mínima 15%.' },
      { title: 'Ajustes locales', file: 'src/main/resources/application.properties', desc: 'Conecta a clientesdb, pedidos.service.url=:8082 y statsig.default-mask-pii=true.' },
      { title: 'Tests + MockServer', file: 'src/test/java/com/fube/clientes/*', desc: 'Pruebas unitarias con Mockito e integración HTTP simulando Pedidos.' }
    ]
  },
  'servicio-pedidos': {
    app: [
      { title: '1. Filtro de trazabilidad', file: 'servicio-pedidos/src/main/java/com/fube/pedidos/config/TraceFilter.java', desc: 'OncePerRequestFilter que registra X-Trace-Id en cada operación.' },
      { title: '2. Puerta REST /api/pedidos', file: 'servicio-pedidos/src/main/java/com/fube/pedidos/controladores/PedidoControlador.java', desc: 'Expone creación, filtros, PATCH /{id}/estado y disparo manual del batch.' },
      { title: '3. Orquestador de compra', file: 'servicio-pedidos/src/main/java/com/fube/pedidos/servicios/PedidoServicioImpl.java', desc: 'Valida cliente, guarda CREADO, reserva stock y compensa si algún ítem falla.' },
      { title: '4. Mensajeros HTTP externos', file: 'ClienteClient.java + InventarioClient.java', desc: 'Llaman a :8080 y :8081 con X-Trace-Id y distinguen 404, 409, 502 y 503.' },
      { title: '5. Entidades y excepciones', file: 'Pedido.java · ItemPedido.java · GlobalExceptionHandler.java', desc: 'Controla estados CREADO/CONFIRMADO/CANCELADO/EXPIRADO y traduce errores.' }
    ],
    infra: [
      { title: 'Build Gradle y JaCoCo', file: 'servicio-pedidos/build.gradle', desc: 'Spring Boot 3.3, Validation, JPA, Batch, Flyway y cobertura mínima 30%.' },
      { title: 'Ajustes locales', file: 'servicio-pedidos/src/main/resources/application.properties', desc: 'Puerto 8082, base pedidosdb y URLs de Clientes (:8080) e Inventario (:8081).' },
      { title: 'Suite completa de tests', file: 'servicio-pedidos/src/test/java/com/fube/pedidos/*', desc: '7 clases probando servicio, clientes HTTP, controlador, mapper, repo y batch.' }
    ]
  },
  'servicio-inventario': {
    app: [
      { title: '1. Filtro de trazabilidad', file: 'servicio-inventario/src/main/java/com/fube/inventario/config/TraceFilter.java', desc: 'OncePerRequestFilter con traceId en MDC y tiempo de respuesta.' },
      { title: '2. Puerta REST /api/inventario', file: 'servicio-inventario/src/main/java/com/fube/inventario/controladores/InventarioControlador.java', desc: 'Lista productos, consulta stock, crea reservas y libera por reserva o pedido.' },
      { title: '3. Control transaccional', file: 'servicio-inventario/src/main/java/com/fube/inventario/servicios/InventarioServicio.java', desc: 'Descuenta unidades en @Transactional (409 si falta) y repone al liberar.' },
      { title: '4. Modelos y excepciones', file: 'Producto.java · Reserva.java · GlobalExceptionHandler.java', desc: 'Persiste productos y reservas (ACTIVA/LIBERADA) y responde errores JSON.' }
    ],
    infra: [
      { title: 'Build Gradle y JaCoCo', file: 'servicio-inventario/build.gradle', desc: 'Spring Boot 3.3, JPA, Flyway, Lombok y cobertura mínima 30%.' },
      { title: 'Ajustes locales', file: 'servicio-inventario/src/main/resources/application.properties', desc: 'Puerto 8081, conexión a inventariodb y patrón de log con traceId.' },
      { title: 'Tests de stock y reservas', file: 'servicio-inventario/src/test/java/com/fube/inventario/*', desc: 'Valida controlador, stock insuficiente, reposición y repositorio.' }
    ]
  },
  statsig: {
    app: [
      { title: 'Evaluador de bandera mask-pii', file: 'src/main/java/com/fube/clientes/servicios/StatsigService.java', desc: 'Con clave real consulta Statsig; sin clave usa statsig.default-mask-pii (true).' }
    ],
    infra: [
      { title: 'Configuración de fallback', file: 'src/main/resources/application.properties', desc: 'Define statsig.server-secret-key y statsig.default-mask-pii=true.' },
      { title: 'SDK de servidor', file: 'build.gradle', desc: 'Declara la dependencia com.statsig:serversdk:1.24.0.' }
    ]
  },
  'batch-pedidos': {
    app: [
      { title: '1. Disparo REST o arranque', file: 'PedidosJobRunner.java + PedidoControlador.java', desc: 'Se lanza vía POST /api/pedidos/batch/expiraciones o con spring.batch.job.enabled=true.' },
      { title: '2. Armado del job', file: 'servicio-pedidos/src/main/java/com/fube/pedidos/batch/PedidosBatchConfig.java', desc: 'Define expirarPedidosJob en chunks de 10 y registra resumen de corrida.' },
      { title: '3. Lectura de vencidos (>24hs)', file: 'servicio-pedidos/src/main/java/com/fube/pedidos/batch/PedidosItemReader.java', desc: 'Lee pedidos CREADO antiguos fijando página 0 para no saltear filas.' },
      { title: '4. Cambio a EXPIRADO', file: 'servicio-pedidos/src/main/java/com/fube/pedidos/batch/PedidosItemProcessor.java', desc: 'Actualiza el estado a EXPIRADO y renueva fechaActualizacion.' },
      { title: '5. Guardado y liberación', file: 'servicio-pedidos/src/main/java/com/fube/pedidos/batch/PedidosItemWriter.java', desc: 'Guarda el chunk en pedidosdb y llama a InventarioClient para soltar stock.' }
    ],
    infra: [
      { title: 'Esquema y flag de Batch', file: 'servicio-pedidos/src/main/resources/application.properties', desc: 'initialize-schema=always y job.enabled=false para correr solo bajo demanda.' },
      { title: 'Test del proceso batch', file: 'servicio-pedidos/src/test/java/com/fube/pedidos/batch/PedidosBatchTest.java', desc: 'Comprueba expiración de órdenes >24hs y llamada a Inventario.' }
    ]
  },
  'batch-clientes': {
    app: [
      { title: '1. Arranque condicional', file: 'src/main/java/com/fube/clientes/batch/ClienteJobRunner.java', desc: 'Ejecuta fillClientesJob con timestamp único si spring.batch.job.enabled=true.' },
      { title: '2. Definición del step', file: 'src/main/java/com/fube/clientes/batch/ClienteBatchConfig.java', desc: 'Procesa en chunks de 10 con listener de inicio y finalización.' },
      { title: '3. Lectura de incompletos', file: 'src/main/java/com/fube/clientes/batch/ClienteItemReader.java', desc: 'Selecciona clientes donde telefono o direccion sean NULL.' },
      { title: '4. Relleno y guardado', file: 'ClienteItemProcessor.java + ClienteItemWriter.java', desc: 'Asigna 0000-0000 o "Sin domicilio" y guarda el chunk en clientesdb.' }
    ],
    infra: [
      { title: 'Scripts de reinicio SQL', file: 'src/main/resources/scripts/drop-batch-tables.sql + reset_clientes.sql', desc: 'Limpian tablas de metadatos Batch y restauran datos para repetir pruebas.' }
    ]
  },
  'clientes-db': {
    schema: {
      tables: [
        { name: 'clientes (92 filas seed)', cols: 'id PK · nombre · apellido · email UNIQUE · telefono? · direccion? · fecha_alta' }
      ],
      states: [
        { label: 'Normalización Batch', flow: 'telefono/direccion NULL → "0000-0000" / "Sin domicilio"' }
      ]
    },
    app: [
      { title: '1. Esquema base', file: 'src/main/resources/db/migration/V1__create_clientes_table.sql', desc: 'Crea la tabla clientes con email único y campos opcionales de contacto.' },
      { title: '2. Seed de 92 clientes', file: 'src/main/resources/db/migration/V2__seed_clientes.sql', desc: 'Carga 92 clientes con valores nulos para ejercitar el batch de normalización.' },
      { title: '3. Columna fecha_alta', file: 'src/main/resources/db/migration/V3__add_fecha_alta_to_clientes.sql', desc: 'Agrega fecha_alta con CURRENT_TIMESTAMP automático.' }
    ],
    infra: [
      { title: 'Creación inicial en PostgreSQL', file: 'scripts/init-databases.sql', desc: 'Ejecuta CREATE DATABASE clientesdb; en PostgreSQL localhost:5432.' }
    ]
  },
  'pedidos-db': {
    schema: {
      tables: [
        { name: 'pedidos', cols: 'id PK · cliente_id · estado · monto_total · fecha_creacion · fecha_actualizacion' },
        { name: 'item_pedidos', cols: 'id PK · pedido_id FK · producto_id · cantidad · precio_unitario' }
      ],
      relations: ['pedidos (1) ──< (N) item_pedidos (ON DELETE CASCADE)'],
      states: [
        { label: 'EstadoPedido', flow: 'CREADO → CONFIRMADO | CANCELADO | EXPIRADO (>24hs)' }
      ]
    },
    app: [
      { title: 'Tablas pedidos e item_pedidos', file: 'servicio-pedidos/src/main/resources/db/migration/V1__create_pedidos_tables.sql', desc: 'Crea cabecera, ítems con FK ON DELETE CASCADE e índices de consulta.' }
    ],
    infra: [
      { title: 'Creación inicial en PostgreSQL', file: 'scripts/init-databases.sql', desc: 'Ejecuta CREATE DATABASE pedidosdb; y Spring Batch crea sus tablas de control.' }
    ]
  },
  'inventario-db': {
    schema: {
      tables: [
        { name: 'productos (10 filas seed)', cols: 'id PK · nombre · cantidad_disponible INT (>= 0)' },
        { name: 'reservas', cols: 'id PK · producto_id FK · pedido_id · cantidad (> 0) · estado' }
      ],
      relations: ['productos (1) ──< (N) reservas (índices en pedido_id y producto_id)'],
      states: [
        { label: 'EstadoReserva', flow: 'ACTIVA (descuenta stock) → LIBERADA (repone stock)' }
      ]
    },
    app: [
      { title: '1. Tablas productos y reservas', file: 'servicio-inventario/src/main/resources/db/migration/V1__create_inventario_tables.sql', desc: 'Define control de stock >= 0, reservas por pedido_id e índices.' },
      { title: '2. Seed de 10 productos', file: 'servicio-inventario/src/main/resources/db/migration/V2__seed_productos.sql', desc: 'Inserta 10 artículos tecnológicos (notebooks, monitores y periféricos).' }
    ],
    infra: [
      { title: 'Creación inicial en PostgreSQL', file: 'scripts/init-databases.sql', desc: 'Ejecuta CREATE DATABASE inventariodb; en PostgreSQL localhost:5432.' }
    ]
  }
};
