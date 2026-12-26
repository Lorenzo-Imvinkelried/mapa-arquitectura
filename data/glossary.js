window.MapaArq = window.MapaArq || {};

/**
 * Glosario de ejemplo para los tooltips automáticos (hover ~360 ms).
 */
window.MapaArq.GLOSSARY = {
  // Badges y tecnologías
  'Swagger UI · REST': 'Interfaz web interactiva OpenAPI para probar endpoints HTTP directamente desde el navegador.',
  'Spring Batch · >24hs': 'Motor de procesos por lotes que vence pedidos antiguos en bloques de 10 registros.',
  'Spring Batch · CLI': 'Proceso por lotes disparado al arrancar el servicio con la bandera spring.batch.job.enabled=true.',
  'Feature Flag': 'Bandera dinámica que permite activar o apagar comportamiento sin recompilar ni redesplegar.',
  'Java 17 · :8080': 'Microservicio Spring Boot 3.3 de Clientes escuchando en el puerto local 8080.',
  'Java 17 · :8082': 'Microservicio Spring Boot 3.3 de Pedidos escuchando en el puerto local 8082.',
  'Java 17 · :8081': 'Microservicio Spring Boot 3.3 de Inventario escuchando en el puerto local 8081.',
  'PostgreSQL · :5432': 'Base de datos relacional aislada por servicio (patrón Database per Service).',

  // Tablas y columnas BD
  'clientes (92 filas seed)': 'Tabla de clientes precargada por Flyway V2 con 92 registros iniciales.',
  'pedidos': 'Cabecera de cada orden con su cliente, monto total y estado del ciclo de vida.',
  'item_pedidos': 'Detalle de productos y cantidades incluidos dentro de cada pedido.',
  'productos (10 filas seed)': 'Catálogo inicial de 10 productos tecnológicos y su stock disponible.',
  'reservas': 'Registro de unidades reservadas por cada pedido (ACTIVA o LIBERADA).',
  'id PK': 'Clave primaria numérica autoincremental única en la tabla.',
  'email UNIQUE': 'Correo del cliente con restricción única para evitar duplicados.',
  'cliente_id': 'Referencia lógica al ID de cliente gestionado por el servicio de Clientes.',
  'estado': 'Estado actual del ciclo de vida (CREADO, CONFIRMADO, CANCELADO, EXPIRADO o ACTIVA/LIBERADA).',
  'monto_total': 'Suma calculada de cantidad × precio_unitario de todos los ítems del pedido.',
  'pedido_id FK': 'Clave foránea al pedido dueño del ítem con borrado en cascada (ON DELETE CASCADE).',
  'producto_id FK': 'Clave foránea al producto reservado en inventariodb.',
  'cantidad_disponible INT (>= 0)': 'Unidades libres en stock; PostgreSQL impide valores negativos.',
  'fecha_alta': 'Fecha y hora en que se dio de alta el cliente (agregada en migración Flyway V3).',

  // Métodos y símbolos
  'GET': 'Consulta HTTP de solo lectura sin modificar datos.',
  'POST': 'Operación HTTP que crea un recurso o dispara un proceso.',
  'PATCH': 'Actualización parcial de un recurso existente (por ejemplo, cambiar solo el estado).',
  'DELETE': 'Elimina un recurso o libera reservas de stock.',
  'CRUD': 'Agrupa alta (POST), consulta (GET), edición (PUT) y baja (DELETE).',
  'BATCH': 'Proceso por lotes que recorre múltiples registros en chunks transaccionales.',
  'CLI': 'Proceso disparado por línea de comandos o bandera de arranque.',
  'en los 3 microservicios': 'Archivo replicado en Clientes, Pedidos e Inventario para mantener trazabilidad uniforme.',
  'TraceFilter.java': 'Filtro HTTP que lee o genera X-Trace-Id y lo carga en MDC para seguir el log punta a punta.',
  'build.gradle': 'Archivo de dependencias, compilación Gradle y reglas de cobertura mínima JaCoCo.'
};
