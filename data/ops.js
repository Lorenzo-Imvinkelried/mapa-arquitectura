window.MapaArq = window.MapaArq || {};

/**
 * Guía operativa "Día 1", invariantes del repositorio y guía de debugging por bloque.
 */
window.MapaArq.OPS = {
  quickstart: {
    runCmd: '.\\gradlew.bat bootRun   # Clientes (:8080) en raíz; repetir en servicio-inventario (:8081) y servicio-pedidos (:8082)',
    testCmd: '.\\gradlew.bat check   # corre tests + jacocoTestCoverageVerification (repetir en servicio-inventario y servicio-pedidos)',
    extraCmds: [
      { label: '1. Inicializar 3 bases PostgreSQL (solo 1ra vez)', cmd: 'psql -U postgres -d postgres -f scripts/init-databases.sql' },
      { label: '2. Levantar Inventario (:8081)', cmd: 'cd servicio-inventario ; .\\gradlew.bat bootRun' },
      { label: '3. Levantar Pedidos (:8082)', cmd: 'cd servicio-pedidos ; .\\gradlew.bat bootRun' },
      { label: '4. Correr Batch de Clientes (CLI)', cmd: '.\\gradlew.bat bootRun --args="--spring.batch.job.enabled=true --spring.batch.jdbc.initialize-schema=always"' }
    ],
    envVars: [
      { name: 'spring.datasource.url', desc: 'PostgreSQL localhost:5432 (usuario/clave "postgres") con clientesdb, inventariodb y pedidosdb.' },
      { name: 'statsig.server-secret-key', desc: 'Clave de servidor Statsig; si mantiene "placeholder", usa el fallback local.' },
      { name: 'statsig.default-mask-pii', desc: 'true por defecto en Clientes: enmascara nombre, apellido y email en GET /api/clientes/{id}.' },
      { name: 'pedidos.service.url', desc: 'URL base de Pedidos consumida por Clientes (default http://localhost:8082).' },
      { name: 'clientes.url / inventario.url', desc: 'URLs base en Pedidos hacia :8080 y :8081 (RestClient síncrono).' },
      { name: 'spring.batch.job.enabled', desc: 'false por defecto en Clientes y Pedidos; true dispara el job automáticamente al arrancar.' },
      { name: 'spring.batch.jdbc.initialize-schema', desc: 'never en Clientes (ojo al correr batch local) vs always en Pedidos.' }
    ],
    criticalFlows: [
      { flowId: 'pedidos-crear', why: 'Orquestación principal entre los 3 microservicios (valida cliente, guarda CREADO y reserva stock).' },
      { flowId: 'pedidos-rollback', why: 'Compensación ante falta de stock (409) o caída externa (502/503) para no dejar reservas colgadas.' },
      { flowId: 'batch-expiraciones', why: 'Job >24hs que vence pedidos CREADO sin confirmar y repone stock en inventariodb.' }
    ]
  },
  invariants: [
    'Database per Service: cada microservicio accede únicamente a su propia base PostgreSQL (clientesdb, inventariodb, pedidosdb).',
    'Propagar siempre el header X-Trace-Id vía MDC + interceptor RestClient para correlacionar logs entre los 3 puertos.',
    'Si falla cualquier reserva al crear un pedido, compensar inmediatamente con DELETE /api/inventario/pedidos/{id}/reservas y borrar el pedido.',
    'PedidosItemReader.getPage() debe devolver siempre 0: cada chunk cambia CREADO → EXPIRADO y paginar hacia adelante saltearía filas.',
    'La máscara PII (mask-pii) aplica solo en GET /api/clientes/{id}; GET /api/clientes (listado) devuelve los datos sin enmascarar.'
  ],
  blockNotes: {
    'servicio-pedidos': {
      testCmd: 'cd servicio-pedidos ; .\\gradlew.bat check',
      rules: [
        'Solo confirmar pedidos en estado CREADO; solo cancelar en CREADO o CONFIRMADO.',
        'InventarioClient debe diferenciar 409 (StockInsuficiente), 404 (RecursoNoEncontrado), 502 (error remoto) y 503 (caído).'
      ],
      debug: [
        { symptom: '409 Conflict al crear pedido', where: 'PedidoServicioImpl.java:65', fix: 'Revisar stock en inventariodb y verificar que se dispare liberarReservasPorPedido + delete.' },
        { symptom: '502/503 ServicioExternoException', where: 'InventarioClient.java:64', fix: 'Confirmar que servicio-inventario (:8081) esté levantado y respondiendo.' },
        { symptom: 'Error de conexión a PostgreSQL', where: 'servicio-pedidos/src/main/resources/application.properties:8', fix: 'Usar puerto 5432 (servicio-pedidos/README.md menciona 5433 pero la app usa 5432).' }
      ]
    },
    'servicio-clientes': {
      testCmd: '.\\gradlew.bat check',
      rules: [
        'Mantener enmascaramiento PII en buscarPorId cuando mask-pii esté activo en Statsig o fallback local.',
        'ClienteControlador.buscarPedidosPorCliente debe validar existsById antes de llamar a Pedidos.'
      ],
      debug: [
        { symptom: 'Nombre/email llegan como J*** / ****@****.com', where: 'ClienteServicioImpl.java:38', fix: 'Esperado con statsig.default-mask-pii=true; cambiar propiedad a false para ver PII real.' },
        { symptom: 'Error en GET /api/clientes/{id}/pedidos', where: 'PedidoClient.java:36', fix: 'Confirmar que servicio-pedidos (:8082) esté levantado en pedidos.service.url.' }
      ]
    },
    'servicio-inventario': {
      testCmd: 'cd servicio-inventario ; .\\gradlew.bat check',
      rules: [
        'Toda reserva o liberación corre en @Transactional garantizando CHECK (cantidad_disponible >= 0).',
        'DELETE /api/inventario/pedidos/{pedidoId}/reservas retorna 200 OK con la lista liberada (idempotente si ya estaban LIBERADA).'
      ],
      debug: [
        { symptom: 'Stock no se repone al cancelar', where: 'InventarioServicio.java:81', fix: 'Verificar que la reserva estuviera en estado ACTIVA y que Pedidos envíe el pedidoId correcto.' }
      ]
    },
    'batch-pedidos': {
      testCmd: 'cd servicio-pedidos ; .\\gradlew.bat test --tests "*PedidosBatchTest"',
      rules: [
        'No eliminar el override vacío de JobLauncherApplicationRunner en PedidosBatchConfig: evita doble corrida al usar job.enabled=true.'
      ],
      debug: [
        { symptom: 'El batch expira solo la mitad de los pedidos', where: 'PedidosItemReader.java:31', fix: 'Confirmar que getPage() siga retornando 0 para releer siempre la página inicial.' },
        { symptom: 'Pedido expirado pero stock sigue reservado', where: 'PedidosItemWriter.java:36', fix: 'Revisar logs de error: el writer atrapa excepciones de Inventario para no frenar el chunk.' }
      ]
    },
    'batch-clientes': {
      testCmd: '.\\gradlew.bat test',
      rules: [
        'En Clientes spring.batch.jdbc.initialize-schema está en never: crear tablas BATCH_* o pasar --spring.batch.jdbc.initialize-schema=always.'
      ],
      debug: [
        { symptom: 'Falla fillClientesJob por tablas BATCH_* inexistentes', where: 'src/main/resources/application.properties:10', fix: 'Arrancar con --spring.batch.jdbc.initialize-schema=always o revisar drop-batch-tables.sql.' }
      ]
    },
    statsig: {
      testCmd: '.\\gradlew.bat test --tests "*ClienteServicioTest"',
      rules: [
        'Nunca bloquear el arranque si Statsig no responde: init() aplica timeout de 3 segundos y cae al valor por defecto.'
      ],
      debug: [
        { symptom: 'Statsig no consulta la nube aunque haya clave', where: 'StatsigService.java:27', fix: 'Verificar que statsig.server-secret-key no esté vacía ni contenga la palabra "placeholder".' }
      ]
    },
    'pedidos-db': {
      testCmd: 'cd servicio-pedidos ; .\\gradlew.bat test --tests "*PedidoRepositorioTest"',
      rules: [
        'Al crear un pedido se insertan primero pedidos + item_pedidos (CascadeType.ALL) para obtener el ID y reservar stock; si falla Inventario, el servicio borra el pedido.',
        'Hibernate usa ddl-auto=validate: cualquier columna nueva en Pedido o ItemPedido requiere una migración Flyway.'
      ],
      debug: [
        { symptom: 'Schema-validation error al arrancar Pedidos', where: 'V1__create_pedidos_tables.sql:3', fix: 'Alinear columnas entre entidades JPA y migraciones Flyway en pedidosdb.' }
      ]
    },
    'clientes-db': {
      testCmd: '.\\gradlew.bat test --tests "*ClienteRepositorioTest"',
      rules: [
        'La columna email es UNIQUE y fecha_alta se asigna en @PrePersist (y DEFAULT CURRENT_TIMESTAMP en V3).'
      ],
      debug: [
        { symptom: 'Error de secuencia o duplicado tras el seed V2', where: 'V2__seed_clientes.sql:95', fix: 'Verificar setval(clientes_id_seq, 92) si se insertan clientes manualmente.' }
      ]
    },
    'inventario-db': {
      testCmd: 'cd servicio-inventario ; .\\gradlew.bat test --tests "*ReservaRepositorioTest"',
      rules: [
        'PostgreSQL refuerza CHECK (cantidad_disponible >= 0) en productos y CHECK (cantidad > 0) en reservas.'
      ],
      debug: [
        { symptom: 'Constraint violation al descontar stock', where: 'V1__create_inventario_tables.sql:4', fix: 'Verificar que toda baja de stock valide disponibilidad dentro de @Transactional.' }
      ]
    }
  }
};
