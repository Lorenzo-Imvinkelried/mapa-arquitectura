window.MapaArq = window.MapaArq || {};

/**
 * Vista secundaria en 4 pasos secuenciales: cómo se configura, compila y levanta el sistema en local.
 */
window.MapaArq.INFRA_VIEW = {
  banner: 'Requisitos locales: Java 17 y PostgreSQL corriendo en localhost:5432 (usuario y clave "postgres"). Cada microservicio se levanta por separado con Gradle.',
  stages: [
    {
      step: '1',
      title: 'Configura y prepara',
      color: '#7c3aed',
      kind: 'flow',
      cards: [
        {
          title: 'Propiedades de cada servicio',
          tag: 'application.properties × 3',
          desc: 'Define conexión a PostgreSQL (:5432), puertos 8080/8081/8082, URLs internas, formato traceId y flags de Statsig y Batch.'
        },
        {
          title: 'Proyectos Gradle independientes',
          tag: 'gradlew + build.gradle × 3',
          desc: 'Toman las propiedades al compilar y levantar cada app Spring Boot 3.3 o al correr tests con H2 en memoria.'
        }
      ],
      note: 'Antes del primer arranque ejecutá scripts/init-databases.sql en PostgreSQL.'
    },
    {
      step: '2',
      title: 'Compila y valida tests',
      color: '#2563eb',
      kind: 'builds',
      intro: 'Cada carpeta corre "./gradlew test" con JUnit 5, H2 en memoria y verificación JaCoCo:',
      items: [
        { blockId: 'servicio-clientes',   name: 'Clientes (raíz ./)',  metric: 'JaCoCo ≥ 15%', desc: 'Spring Boot 3.3 + Batch + Statsig + MockServer' },
        { blockId: 'servicio-inventario', name: 'Inventario',          metric: 'JaCoCo ≥ 30%', desc: 'JPA + Flyway V1–V2 + control de reservas' },
        { blockId: 'servicio-pedidos',    name: 'Pedidos',             metric: 'JaCoCo ≥ 30%', desc: 'RestClient + Batch >24hs + 7 clases de test' },
        { blockId: 'clientes-db',         name: 'Migraciones Flyway',  metric: 'Auto al iniciar', desc: 'Crean tablas, índices y seeds (92 clientes, 10 productos)' }
      ],
      note: 'Tocá cualquiera para inspeccionar su build.gradle, propiedades y tests.'
    },
    {
      step: '3',
      title: 'Enciende en orden',
      color: '#ea580c',
      kind: 'boot',
      tiers: [
        {
          label: '1° PostgreSQL (:5432) y 3 bases',
          hint: 'Ejecutá scripts/init-databases.sql una única vez',
          members: [
            { blockId: 'clientes-db',   label: '💾 clientesdb' },
            { blockId: 'inventario-db', label: '💾 inventariodb' },
            { blockId: 'pedidos-db',    label: '💾 pedidosdb' }
          ]
        },
        {
          label: '2° Servicios base (./gradlew bootRun)',
          hint: 'Flyway crea tablas y carga seeds automáticamente',
          members: [
            { blockId: 'servicio-clientes',   label: 'Clientes :8080' },
            { blockId: 'servicio-inventario', label: 'Inventario :8081' }
          ]
        },
        {
          label: '3° Orquestador y procesos Batch',
          hint: 'Pedidos coordina ambos servicios y expone su job',
          members: [
            { blockId: 'servicio-pedidos', label: 'Pedidos :8082' },
            { blockId: 'batch-pedidos',    label: 'Batch >24hs' },
            { blockId: 'batch-clientes',   label: 'Batch Clientes' }
          ]
        }
      ],
      waitText: 'Flyway valida esquema y arranca'
    },
    {
      step: '4',
      title: 'Puertos y aislamiento',
      color: '#15803d',
      kind: 'access',
      zones: [
        {
          tone: 'public',
          title: '🌐 Swagger UI local (3 puertos)',
          items: [
            { blockId: 'servicio-clientes',   text: 'localhost:8080/swagger-ui.html → Clientes' },
            { blockId: 'servicio-inventario', text: 'localhost:8081/swagger-ui.html → Inventario' },
            { blockId: 'servicio-pedidos',    text: 'localhost:8082/swagger-ui.html → Pedidos' }
          ]
        },
        {
          tone: 'internal',
          title: '🔗 Integración HTTP + X-Trace-Id',
          desc: 'RestClient conecta :8080, :8081 y :8082 en localhost propagando X-Trace-Id para correlacionar logs.'
        },
        {
          tone: 'private',
          title: '🔒 3 bases aisladas (Database per Service)',
          list: [
            'clientesdb → solo accede Clientes (+ su Batch)',
            'inventariodb → solo accede Inventario',
            'pedidosdb → solo accede Pedidos (+ su Batch)'
          ]
        }
      ]
    }
  ]
};
