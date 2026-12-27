window.MapaArq = window.MapaArq || {};

/**
 * Trazas LITERALES ("Entra → Qué hace exactamente en esa línea → Sale" + "retOp" al volver)
 * escritas sin jerga abstracta para entender viendo qué pasa con cada dato.
 */
window.MapaArq.BLOCK_TRACES = {
  'swagger-api': {
    app: [
      { in: 'GET /swagger-ui.html', op: 'carga el título, versión y lista de botones de Swagger en el navegador', at: 'servicio-inventario/src/main/java/com/fube/inventario/config/OpenApiConfig.java', line: 13, out: 'pantalla web de Swagger lista para probar' },
      { in: 'JSON que escribís en Swagger', op: 'manda ese JSON por HTTP al endpoint del controlador (/api/pedidos, /clientes o /inventario)', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/controladores/PedidoControlador.java', line: 43, out: 'petición HTTP llegando al microservicio' },
      { in: 'petición HTTP sin código de seguimiento', op: 'inventa un código de 8 letras (X-Trace-Id) y lo pega en los logs y en la respuesta', at: 'src/main/java/com/fube/clientes/config/TraceFilter.java', line: 35, out: 'petición con X-Trace-Id: a1b2c3d4' }
    ]
  },
  'servicio-clientes': {
    app: [
      { in: 'GET /api/clientes/1', op: 'lee el header X-Trace-Id (o crea uno nuevo) para imprimirlo en cada línea del log', at: 'src/main/java/com/fube/clientes/config/TraceFilter.java', line: 35, out: 'petición marcada con [traceId=a1b2c3d4]' },
      { in: 'id = 1 en la URL (o JSON de cliente)', op: 'chequea que nombre, apellido y email sean válidos y llama a ClienteServicioImpl', at: 'src/main/java/com/fube/clientes/controladores/ClienteControlador.java', line: 35, out: 'llama a buscarPorId(1)' },
      { in: 'fila de BD: { nombre: "Juan", email: "juan@gmail.com" }', op: 'busca al cliente en la tabla clientes; si mask-pii está en true tapa nombre y email con asteriscos', at: 'src/main/java/com/fube/clientes/servicios/ClienteServicioImpl.java', line: 38, out: '{ nombre: "J***", email: "*****@*****.com" }', retOp: 'ClienteControlador agarra el cliente ya enmascarado y se lo devuelve como JSON al que preguntó' },
      { in: 'clienteId = 1 + traceId', op: 'NO toca BD: hace un GET HTTP al puerto 8082 (/api/pedidos/cliente/1) para traer sus pedidos', at: 'src/main/java/com/fube/clientes/servicios/PedidoClient.java', line: 40, out: 'lista JSON de pedidos del cliente 1', retOp: 'ClienteServicioImpl recibe la lista que trajo de Pedidos (:8082) y se la devuelve al controlador' },
      { in: 'error ClienteNoEncontradoException(99)', op: 'atrapa el error y arma un JSON prolijo con status 404, fecha y mensaje en vez de romper', at: 'src/main/java/com/fube/clientes/excepciones/GlobalExceptionHandler.java', line: 17, out: '404 { status: 404, mensaje: "Cliente no encontrado" }' }
    ]
  },
  'servicio-pedidos': {
    app: [
      { in: 'POST /api/pedidos (sin header)', op: 'crea un X-Trace-Id de 8 letras y lo guarda para que aparezca en los logs de los 3 servicios', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/config/TraceFilter.java', line: 35, out: 'petición marcada con X-Trace-Id: a1b2c3d4' },
      { in: 'JSON: { clienteId: 1, items: [{ prod: 1, cant: 2, $1500 }] }', op: 'chequea que no falten campos (@Valid) y convierte ese JSON en un objeto Java Pedido con PedidoMapper', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/controladores/PedidoControlador.java', line: 43, out: 'objeto Pedido { clienteId: 1, total: 3000 }', retOp: 'TraceFilter cierra el reloj de cuánto tardó la petición y devuelve la respuesta HTTP 201 al cliente' },
      { in: 'objeto Pedido todavía sin ID', op: 'pregunta por HTTP si existe el cliente, le pone estado CREADO, lo guarda en la tabla pedidos y pide reservar stock', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/servicios/PedidoServicioImpl.java', line: 63, out: 'PedidoDTO { id: 10, estado: CREADO, total: 3000 }', retOp: 'PedidoControlador recibe el PedidoDTO guardado y responde HTTP 201 Created en JSON' },
      { in: 'clienteId = 1 + X-Trace-Id', op: 'NO toca BD: hace GET HTTP a Clientes (:8080/api/clientes/1) solo para ver si da 200 o 404', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/clientes/ClienteClient.java', line: 41, out: 'true (si dio 200) o false (si dio 404)', retOp: 'Como recibió true, PedidoServicioImpl guarda el pedido en pedidosdb (si fuera false corta con error 404)' },
      { in: '{ pedidoId: 10, productoId: 1, cant: 2 }', op: 'NO toca BD: manda POST HTTP a Inventario (:8081/api/inventario/reservas) para apartar 2 unidades', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/clientes/InventarioClient.java', line: 51, out: '201 reserva ACTIVA (si falta stock lanza 409)', retOp: 'Como Inventario reservó bien el stock, PedidoServicioImpl devuelve el pedido creado (si fallaba borraba el pedido de BD)' },
      { in: 'excepción de validación, 404, 409 o 503', op: 'atrapa la excepción y responde el código HTTP exacto (400, 404, 409 o 502/503) en formato JSON', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/excepciones/GlobalExceptionHandler.java', line: 32, out: 'JSON ErrorDetalleDTO con status y mensaje' }
    ]
  },
  'servicio-inventario': {
    app: [
      { in: 'POST /api/inventario/reservas + X-Trace-Id', op: 'agarra el mismo X-Trace-Id que mandó Pedidos y lo imprime en los logs de Inventario', at: 'servicio-inventario/src/main/java/com/fube/inventario/config/TraceFilter.java', line: 35, out: 'petición marcada con el mismo traceId' },
      { in: 'JSON: { productoId: 1, pedidoId: 10, cant: 2 }', op: 'recibe el JSON de la reserva y se lo pasa directo a InventarioServicio.crearReserva()', at: 'servicio-inventario/src/main/java/com/fube/inventario/controladores/InventarioControlador.java', line: 46, out: 'HTTP 201 Created con la reserva creada' },
      { in: 'Producto #1 (stock: 15) y pedido de 2 unidades', op: 'se conecta a la tabla productos, chequea 15 >= 2, resta 15 - 2 = 13 y guarda una fila ACTIVA en reservas', at: 'servicio-inventario/src/main/java/com/fube/inventario/servicios/InventarioServicio.java', line: 55, out: 'stock actualizado a 13 + fila Reserva ACTIVA', retOp: 'InventarioControlador recibe la ReservaResponseDTO y se la devuelve como JSON 201 a Pedidos' },
      { in: 'error StockInsuficiente (disponible 10 < 99)', op: 'atrapa la falta de stock y responde HTTP 409 Conflict avisando cuántas unidades había', at: 'servicio-inventario/src/main/java/com/fube/inventario/excepciones/GlobalExceptionHandler.java', line: 14, out: '409 Conflict { mensaje: "Stock insuficiente..." }' }
    ]
  },
  statsig: {
    app: [
      { in: 'userId = "1", bandera = "mask-pii"', op: 'pregunta a Statsig si la bandera está prendida; si no hay clave real devuelve el fallback local (true)', at: 'src/main/java/com/fube/clientes/servicios/StatsigService.java', line: 49, out: 'true → Clientes va a tapar nombre y email' }
    ]
  },
  'batch-pedidos': {
    app: [
      { in: 'flag spring.batch.job.enabled=true', op: 'al iniciar el servicio arma un timestamp único y arranca el job expirarPedidosJob', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/batch/PedidosJobRunner.java', line: 31, out: 'job iniciado una sola vez' },
      { in: 'expirarPedidosJob', op: 'configura el lote para leer, cambiar y guardar de a 10 pedidos por tanda', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/batch/PedidosBatchConfig.java', line: 48, out: 'tandas de 10 pasando por Reader → Processor → Writer' },
      { in: 'fecha límite = ahora menos 24 horas', op: 'hace SELECT en la tabla pedidos buscando filas en CREADO más viejas que 24hs (siempre página 0)', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/batch/PedidosItemReader.java', line: 31, out: 'Pedido { id: 4, estado: CREADO, >24hs }' },
      { in: 'Pedido { id: 4, estado: CREADO }', op: 'le cambia el campo estado de CREADO a EXPIRADO y actualiza la fecha de modificación', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/batch/PedidosItemProcessor.java', line: 19, out: 'Pedido { id: 4, estado: EXPIRADO }' },
      { in: 'tanda de hasta 10 pedidos EXPIRADO', op: 'guarda los cambios en la tabla pedidos y manda DELETE HTTP a Inventario (:8081) para devolver el stock', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/batch/PedidosItemWriter.java', line: 38, out: 'pedidos marcados EXPIRADO y stock devuelto' }
    ]
  },
  'batch-clientes': {
    app: [
      { in: 'flag spring.batch.job.enabled=true', op: 'al arrancar Clientes dispara fillClientesJob con la hora actual como parámetro', at: 'src/main/java/com/fube/clientes/batch/ClienteJobRunner.java', line: 31, out: 'job de limpieza iniciado' },
      { in: 'fillClientesJob', op: 'arma tandas de a 10 clientes para no cargar toda la tabla de golpe en memoria', at: 'src/main/java/com/fube/clientes/batch/ClienteBatchConfig.java', line: 28, out: 'tandas de 10 pasando por Reader → Processor → Writer' },
      { in: 'tabla clientes (92 filas)', op: 'hace SELECT en la tabla clientes buscando filas que tengan teléfono NULL o dirección NULL', at: 'src/main/java/com/fube/clientes/batch/ClienteItemReader.java', line: 16, out: 'Cliente { id: 3, telefono: null, direccion: null }' },
      { in: '{ telefono: null, direccion: null }', op: 'si el teléfono está vacío escribe "0000-0000" y si la dirección está vacía escribe "Sin domicilio"', at: 'src/main/java/com/fube/clientes/batch/ClienteItemProcessor.java', line: 20, out: '{ telefono: "0000-0000", direccion: "Sin domicilio" }' },
      { in: 'tanda de 10 clientes ya completos', op: 'hace UPDATE en la tabla clientes guardando los 10 registros juntos', at: 'src/main/java/com/fube/clientes/batch/ClienteItemWriter.java', line: 26, out: 'filas actualizadas sin valores nulos en clientesdb' }
    ]
  },
  'clientes-db': {
    app: [
      { in: 'objeto Cliente { nombre: "Ana", email: "ana@mail.com" }', op: 'se conecta a la tabla clientes en PostgreSQL para insertar, buscar por ID, listar o borrar filas', at: 'src/main/java/com/fube/clientes/repositorio/ClienteRepositorio.java', line: 11, out: 'fila guardada o leída de la tabla clientes' },
      { in: 'objeto Cliente nuevo sin fechaAlta', op: 'copia cada atributo a su columna y llena fecha_alta con la hora actual antes de insertar', at: 'src/main/java/com/fube/clientes/modelos/Cliente.java', line: 38, out: 'fila { id: 93, nombre: "Ana", fecha_alta: 2026-... }' }
    ]
  },
  'pedidos-db': {
    app: [
      { in: 'objeto Pedido { clienteId: 1, items: [prod:1 ×2] }', op: 'se conecta a la tabla pedidos en PostgreSQL, ejecuta INSERT y PostgreSQL le genera el id = 10', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/repositorio/PedidoRepositorio.java', line: 12, out: 'Pedido guardado con id = 10 asignado por PostgreSQL' },
      { in: 'Pedido { id: 10, items: [2 × $1500] }', op: 'llena fecha_creacion, suma cantidad × precio de cada ítem (2 × 1500 = 3000) y guarda la fila cabecera', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/modelos/Pedido.java', line: 47, out: 'fila en pedidos: { id: 10, cliente_id: 1, estado: CREADO, monto_total: 3000 }', retOp: 'PedidoRepositorio recibe la fila ya guardada con id = 10 y se la devuelve al servicio' },
      { in: 'ItemPedido { productoId: 1, cant: 2, precio: 1500 }', op: 'le pega automáticamente pedido_id = 10 (CascadeType.ALL) e inserta la fila hija en la tabla item_pedidos', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/modelos/ItemPedido.java', line: 24, out: 'fila en item_pedidos: { pedido_id: 10, producto_id: 1, cant: 2, subtotal: 3000 }', retOp: 'La cabecera Pedido queda vinculada a sus ítems guardados en item_pedidos' },
      { in: 'columna pedidos.estado = "CREADO"', op: 'solo deja guardar uno de los 4 textos válidos: CREADO, CONFIRMADO, CANCELADO o EXPIRADO', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/modelos/EstadoPedido.java', line: 3, out: 'estado guardado como texto en la tabla pedidos', retOp: 'La entidad Pedido queda con su estado válido listo para persistir' }
    ]
  },
  'inventario-db': {
    app: [
      { in: 'productoId = 1 (restar o sumar unidades)', op: 'se conecta a la tabla productos en PostgreSQL, lee el stock actual y guarda el nuevo número', at: 'servicio-inventario/src/main/java/com/fube/inventario/repositorio/ProductoRepositorio.java', line: 8, out: 'fila en productos actualizada: cantidad_disponible 15 → 13' },
      { in: 'pedidoId = 10, estado = ACTIVA', op: 'se conecta a la tabla reservas en PostgreSQL para insertar una reserva nueva o buscar las activas de un pedido', at: 'servicio-inventario/src/main/java/com/fube/inventario/repositorio/ReservaRepositorio.java', line: 11, out: 'filas de reservas creadas o leídas para el pedido 10' },
      { in: 'nuevo cantidad_disponible = 13', op: 'PostgreSQL verifica la regla CHECK (cantidad_disponible >= 0) para que nunca quede stock negativo', at: 'servicio-inventario/src/main/java/com/fube/inventario/modelos/Producto.java', line: 27, out: 'fila en productos { id: 1, cantidad_disponible: 13 }' },
      { in: 'Producto #1 + pedidoId: 10 + cant: 2', op: 'guarda en la tabla reservas cuántas unidades apartó el pedido 10 con estado ACTIVA (o LIBERADA)', at: 'servicio-inventario/src/main/java/com/fube/inventario/modelos/Reserva.java', line: 31, out: 'fila en reservas { id: 5, producto_id: 1, pedido_id: 10, estado: ACTIVA }' }
    ]
  }
};

/**
 * Trazas visuales LITERALES paso a paso para los flujos críticos en el Mapa General (Nivel 1).
 */
window.MapaArq.FLOW_STEP_TRACES = {
  'pedidos-crear': [
    { in: 'POST /api/pedidos { clienteId: 1, prod: 1 ×2 }', op: 'valida el JSON (@Valid), inventa X-Trace-Id y convierte el JSON a objeto Pedido', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/controladores/PedidoControlador.java', line: 43, out: 'objeto Pedido listo para procesar', retOp: 'Pedidos devuelve el HTTP 201 Created con id = 10 y total = 3000 a Swagger' },
    { in: 'GET :8080/api/clientes/1 + X-Trace-Id', op: 'Pedidos llama por HTTP a Clientes (:8080) para confirmar que el cliente #1 exista', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/clientes/ClienteClient.java', line: 41, out: '200 OK → true (el cliente existe)', retOp: 'Como Clientes respondió 200 OK, Pedidos sabe que el cliente existe y ahora guarda el pedido en pedidosdb' },
    { in: 'Pedido { clienteId: 1, items: [2 × $1500] }', op: 'pone estado CREADO, calcula 2 × 1500 = 3000 e inserta las filas en pedidos e item_pedidos', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/servicios/PedidoServicioImpl.java', line: 63, out: 'Pedido guardado con id = 10', retOp: 'Ya con el id = 10 generado por PostgreSQL, Pedidos ahora le pide a Inventario reservar 2 unidades' },
    { in: 'POST :8081/reservas { pedidoId: 10, prod: 1, cant: 2 }', op: 'chequea stock en la tabla productos, resta 15 - 2 = 13 y guarda una fila ACTIVA en reservas', at: 'servicio-inventario/src/main/java/com/fube/inventario/servicios/InventarioServicio.java', line: 55, out: '201 Created (stock 15 → 13)', retOp: 'Con el stock ya reservado, Pedidos termina y devuelve el pedido 10 al usuario' }
  ],
  'pedidos-rollback': [
    { in: 'POST /api/pedidos { prod: 6, cant: 99 }', op: 'valida que el cliente exista y guarda un pedido provisorio id = 11 en pedidosdb', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/servicios/PedidoServicioImpl.java', line: 63, out: 'Pedido provisorio id = 11 intentando reservar' },
    { in: 'POST :8081/reservas (hay 10, piden 99)', op: 'Inventario ve que 10 < 99, no descuenta nada y rechaza con HTTP 409 Conflict', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/clientes/InventarioClient.java', line: 59, out: 'error 409 StockInsuficienteException', retOp: 'Al recibir el 409, Pedidos dispara la limpieza: libera reservas previas y borra el pedido 11 de pedidosdb' },
    { in: 'catch error de reserva (pedidoId = 11)', op: 'manda DELETE a Inventario por si ya había reservado otros ítems y borra el pedido 11 de la tabla pedidos', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/servicios/PedidoServicioImpl.java', line: 78, out: '409 Conflict · sin pedido basura ni stock trabado' }
  ],
  'pedidos-cancelar': [
    { in: 'PATCH /api/pedidos/10/estado { CANCELADO }', op: 'busca el pedido 10 en pedidosdb y chequea que esté en CREADO o CONFIRMADO', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/servicios/PedidoServicioImpl.java', line: 162, out: 'pedido 10 habilitado para cancelar' },
    { in: 'DELETE :8081/api/inventario/pedidos/10/reservas', op: 'busca las reservas ACTIVA del pedido 10, las cambia a LIBERADA y suma de vuelta 13 + 2 = 15 en productos', at: 'servicio-inventario/src/main/java/com/fube/inventario/servicios/InventarioServicio.java', line: 85, out: '200 OK · stock vuelto a 15', retOp: 'Ya con el stock devuelto en Inventario, Pedidos guarda el estado CANCELADO en pedidosdb' },
    { in: 'Pedido #10 con stock ya repuesto', op: 'escribe estado = CANCELADO en la tabla pedidos y responde al usuario', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/servicios/PedidoServicioImpl.java', line: 175, out: '200 OK { id: 10, estado: CANCELADO }' }
  ],
  'clientes-por-id': [
    { in: 'GET /api/clientes/1', op: 'TraceFilter pone un X-Trace-Id y el controlador llama a buscarPorId(1)', at: 'src/main/java/com/fube/clientes/controladores/ClienteControlador.java', line: 35, out: 'pide el cliente 1 al servicio' },
    { in: 'SELECT * FROM clientes WHERE id = 1', op: 'se conecta a la tabla clientes en PostgreSQL y saca la fila del cliente 1', at: 'src/main/java/com/fube/clientes/servicios/ClienteServicioImpl.java', line: 33, out: 'Juan García <juan.garcia1@gmail.com>', retOp: 'Ya con los datos reales sacados de la tabla, Clientes consulta a Statsig si debe taparlos' },
    { in: 'bandera mask-pii = true', op: 'reemplaza las letras del nombre y email por asteriscos antes de responder', at: 'src/main/java/com/fube/clientes/servicios/ClienteServicioImpl.java', line: 38, out: '{ nombre: "J***", email: "************@*****.com" }' }
  ],
  'batch-expiraciones': [
    { in: 'POST /api/pedidos/batch/expiraciones', op: 'arranca manualmente el proceso por lotes expirarPedidosJob con la hora actual', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/controladores/PedidoControlador.java', line: 110, out: 'batch corriendo en tandas de 10' },
    { in: 'filas de pedidos en CREADO de hace >24hs', op: 'saca de a 10 pedidos viejos de la tabla pedidos y les cambia estado a EXPIRADO', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/batch/PedidosItemProcessor.java', line: 19, out: 'tanda guardada como EXPIRADO en pedidosdb' },
    { in: 'cada pedidoId recién expirado', op: 'llama por HTTP DELETE a Inventario (:8081) para pasar sus reservas a LIBERADA y sumar el stock', at: 'servicio-pedidos/src/main/java/com/fube/pedidos/batch/PedidosItemWriter.java', line: 38, out: '200 OK · stock devuelto a la tabla productos' }
  ]
};
