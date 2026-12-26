window.MapaArq = window.MapaArq || {};

/**
 * Guía operativa "Día 1", invariantes y debugging de ejemplo para microservicios Spring Boot.
 */
window.MapaArq.OPS = {
  quickstart: {
    runCmd: './gradlew bootRun   # levantar Clientes (:8080), Inventario (:8081) y Pedidos (:8082)',
    testCmd: './gradlew test jacocoTestCoverageVerification',
    extraCmds: [
      { label: 'Inicializar 3 bases PostgreSQL', cmd: 'psql -U postgres -f scripts/init-databases.sql' }
    ],
    envVars: [
      { name: 'spring.datasource.url', desc: 'PostgreSQL localhost:5432 con clientesdb, inventariodb y pedidosdb aisladas.' },
      { name: 'statsig.default-mask-pii', desc: 'Fallback local true para enmascarar nombre y email si no hay clave de Statsig.' },
      { name: 'spring.batch.job.enabled', desc: 'false por defecto en Pedidos; true para correr jobs Batch al arrancar.' }
    ],
    criticalFlows: [
      { flowId: 'pedidos-crear', why: 'Orquestación principal entre los 3 microservicios (valida cliente, guarda CREADO y reserva stock).' },
      { flowId: 'pedidos-rollback', why: 'Compensación ante falta de stock (409) o caída externa (503) para no dejar reservas colgadas.' },
      { flowId: 'batch-expiraciones', why: 'Job >24hs que vence pedidos impagos y devuelve unidades a inventariodb.' }
    ]
  },
  invariants: [
    'Cada microservicio accede únicamente a su propia base PostgreSQL (Database per Service).',
    'Propagar siempre el header X-Trace-Id en llamadas RestClient para correlacionar logs entre puertos.',
    'Si falla cualquier reserva al crear un pedido, compensar inmediatamente con DELETE /pedidos/{id}/reservas y borrar el pedido.'
  ],
  blockNotes: {
    'servicio-pedidos': {
      testCmd: 'cd servicio-pedidos && ./gradlew test',
      rules: ['Solo confirmar pedidos en estado CREADO; solo cancelar en CREADO o CONFIRMADO.'],
      debug: [
        { symptom: '409 Conflict al crear pedido', where: 'InventarioClient.java', fix: 'Verificar cantidadDisponible en inventariodb y que la compensación borre el pedido.' },
        { symptom: '503 ServicioExternoException', where: 'ClienteClient.java / InventarioClient.java', fix: 'Confirmar que :8080 y :8081 estén levantados y accesibles.' }
      ]
    },
    'servicio-clientes': {
      testCmd: './gradlew test',
      rules: ['Mantener enmascaramiento PII cuando mask-pii esté activo en Statsig o fallback local.'],
      debug: [
        { symptom: 'Nombre/email llegan como J*** / ***@***.com', where: 'StatsigService.java', fix: 'Es comportamiento esperado con statsig.default-mask-pii=true.' }
      ]
    },
    'servicio-inventario': {
      testCmd: 'cd servicio-inventario && ./gradlew test',
      rules: ['Toda reserva o liberación corre en @Transactional garantizando cantidad_disponible >= 0.'],
      debug: [
        { symptom: 'Stock no se repone al cancelar', where: 'InventarioServicio.java', fix: 'Verificar que la reserva estuviera en estado ACTIVA y que Pedidos llame DELETE /pedidos/{id}/reservas.' }
      ]
    }
  }
};
