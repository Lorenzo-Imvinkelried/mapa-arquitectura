window.MapaArq = window.MapaArq || {};

/**
 * Historial compacto de la evolución real del repositorio (13 hitos).
 */
window.MapaArq.HISTORY = [
  { stage: 'Base',         step: 1,  title: 'Proyecto base y batch de Clientes',                 created: ['build.gradle', 'ClientesApplication.java', 'clientes/batch/*', 'V1/V2 clientes'], edited: ['application.properties'] },
  { stage: 'Inventario',   step: 2,  title: 'Microservicio de Inventario y stock',               created: ['servicio-inventario/*', 'Producto.java', 'Reserva.java', 'V1/V2 inventario'], edited: [] },
  { stage: 'Inventario',   step: 3,  title: 'API REST, liberación de stock y Swagger',           created: ['InventarioControlador.java', 'OpenApiConfig.java', 'InventarioServicioTest.java'], edited: ['InventarioServicio.java'] },
  { stage: 'Clientes',     step: 4,  title: 'CRUD REST de Clientes y fecha_alta',                created: ['V3__add_fecha_alta_to_clientes.sql', 'GlobalExceptionHandler.java'], edited: ['ClienteControlador.java', 'Cliente.java'] },
  { stage: 'Clientes',     step: 5,  title: 'Statsig mask-pii y consulta a Pedidos',             created: ['StatsigService.java', 'PedidoClient.java', 'ClientePedidosIntegrationTest.java'], edited: ['ClienteServicioImpl.java', 'build.gradle'] },
  { stage: 'Pedidos',      step: 6,  title: 'Microservicio de Pedidos y clientes HTTP',          created: ['servicio-pedidos/*', 'V1__create_pedidos_tables.sql', 'ClienteClient.java', 'InventarioClient.java'], edited: [] },
  { stage: 'Pedidos',      step: 7,  title: 'Batch de expiración (>24hs) y runner',              created: ['PedidosBatchConfig.java', 'PedidosItemReader/Processor/Writer.java', 'PedidosJobRunner.java'], edited: ['Pedido.java'] },
  { stage: 'Integración',  step: 8,  title: 'Release unificado, trazabilidad y bases',           created: ['scripts/init-databases.sql', 'TraceFilter.java × 3'], edited: ['application.properties × 3', 'V2__seed_clientes.sql'] },
  { stage: 'Integración',  step: 9,  title: 'Validaciones, endpoint batch y tests',              created: ['CrearPedidoRequestDTO.java', 'PedidosBatchTest.java', 'PedidoControladorTest.java'], edited: ['PedidoControlador.java', 'GlobalExceptionHandler.java'] },
  { stage: 'Integración',  step: 10, title: 'PATCH /estado y liberación por pedido',             created: ['ActualizarEstadoPedidoRequestDTO.java'], edited: ['PedidoControlador.java', 'InventarioControlador.java', 'InventarioClient.java'] },
  { stage: 'Calidad',      step: 11, title: 'TraceFilter a OncePerRequestFilter + @Slf4j',       created: [], edited: ['TraceFilter.java × 3', 'StatsigService.java', 'README.md'] },
  { stage: 'Calidad',      step: 12, title: 'Manejo diferenciado de errores en InventarioClient', created: ['ServicioExternoException.java'], edited: ['InventarioClient.java', 'PedidoServicioImpl.java', 'PedidosItemWriter.java', 'tests pedidos'] },
  { stage: 'Herramientas', step: 13, title: 'Incorpora mapa interactivo de arquitectura',        created: ['mapa-arquitectura/*'], edited: ['mapa-arquitectura/data/*'] }
];
