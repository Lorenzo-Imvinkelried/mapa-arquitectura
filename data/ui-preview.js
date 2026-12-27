window.MapaArq = window.MapaArq || {};

/**
 * Estados sincronizados paso a paso entre la consola Swagger UI y data/flows.js.
 */
(function (ns) {
  function resp(op, code, body, isErr) {
    return [
      { sel: '#resp-op', text: op },
      { sel: '#resp-code', text: code },
      { sel: '#resp-body', text: body },
      { sel: '#sw-response', [isErr ? 'addClass' : 'removeClass']: 'err' }
    ];
  }

  ns.UI_PREVIEW = {
    blockId: 'swagger-api',
    title: 'Swagger UI — Microservicios',
    url: 'http://localhost:8082/swagger-ui.html',
    viewportWidth: 920,
    idleHint: 'Tocá "Ejecutar" en cualquier endpoint para recorrer el flujo paso a paso en el mapa.',
    flowStates: {
      'pedidos-crear': {
        steps: [
          { status: 'Envía POST /api/pedidos con X-Trace-Id.', patches: resp('POST /api/pedidos', 'Enviando...', '{ "clienteId": 1, "items": [{ "productoId": 1, "cantidad": 2, "precioUnitario": 1500 }] }'), zones: [{ sel: '#btn-ped-ok', label: '1 · Request', blockId: 'servicio-pedidos' }] },
          { status: 'Pedidos valida el cliente en :8080 (Statsig mask-pii).', patches: resp('GET :8080/api/clientes/1', '200 OK', 'Cliente verificado en clientesdb'), zones: [{ sel: '#sec-clientes', label: '2 · Valida cliente', blockId: 'servicio-clientes' }] },
          { status: 'Guarda el pedido en estado CREADO en pedidosdb.', patches: resp('INSERT pedidosdb', 'CREADO', '{ "id": 10, "estado": "CREADO", "montoTotal": 3000.00 }'), zones: [{ sel: '#sec-pedidos', label: '3 · Guarda pedido', blockId: 'pedidos-db' }] },
          { status: 'Reserva stock en :8081 y devuelve 201 Created.', patches: resp('POST /api/pedidos', '201 Created', '{ "id": 10, "estado": "CREADO", "montoTotal": 3000.00 } // stock 15 → 13'), zones: [{ sel: '#sw-response', label: '4 · 201 Created', blockId: 'servicio-inventario' }] }
        ]
      },
      'pedidos-rollback': {
        steps: [
          { status: 'Envía pedido con cantidad=99 (disponible: 10).', patches: resp('POST /api/pedidos', 'Enviando...', '{ "clienteId": 1, "items": [{ "productoId": 6, "cantidad": 99, "precioUnitario": 1200 }] }'), zones: [{ sel: '#btn-ped-err', label: '1 · Request', blockId: 'servicio-pedidos' }] },
          { status: 'Inventario responde 409 Conflict por stock insuficiente.', patches: resp('POST :8081/api/inventario/reservas', '409 Conflict', '{ "status": 409, "error": "Conflict", "mensaje": "Stock insuficiente para el producto \'Silla Gamer Ergonomica\'" }', true), zones: [{ sel: '#sec-inventario', label: '2 · Error 409', blockId: 'servicio-inventario' }] },
          { status: 'Compensa reservas previas y elimina el pedido en pedidosdb.', patches: resp('POST /api/pedidos', '409 Conflict (compensado)', '{ "status": 409, "error": "Conflict", "mensaje": "Stock insuficiente para el producto ID 6", "path": "/api/pedidos" }', true), zones: [{ sel: '#sw-response', label: '3 · Compensado', blockId: 'pedidos-db' }] }
        ]
      },
      'pedidos-confirmar': {
        steps: [
          { status: 'Envía PATCH /api/pedidos/10/estado → CONFIRMADO.', patches: resp('PATCH /api/pedidos/10/estado', 'Enviando...', '{ "estado": "CONFIRMADO" }'), zones: [{ sel: '#btn-ped-conf', label: '1 · PATCH', blockId: 'servicio-pedidos' }] },
          { status: 'Actualiza estado directo en pedidosdb.', patches: resp('PATCH /api/pedidos/10/estado', '200 OK', '{ "id": 10, "estado": "CONFIRMADO" }'), zones: [{ sel: '#sw-response', label: '2 · 200 OK', blockId: 'pedidos-db' }] }
        ]
      },
      'pedidos-cancelar': {
        steps: [
          { status: 'Envía PATCH /api/pedidos/10/estado → CANCELADO.', patches: resp('PATCH /api/pedidos/10/estado', 'Enviando...', '{ "estado": "CANCELADO" }'), zones: [{ sel: '#btn-ped-canc', label: '1 · PATCH', blockId: 'servicio-pedidos' }] },
          { status: 'Libera reservas en Inventario y repone stock.', patches: resp('DELETE :8081/api/inventario/pedidos/10/reservas', '200 OK', '[{ "pedidoId": 10, "estado": "LIBERADA" }] // stock 13 → 15'), zones: [{ sel: '#sec-inventario', label: '2 · Repone stock', blockId: 'servicio-inventario' }] },
          { status: 'Guarda estado CANCELADO en pedidosdb.', patches: resp('PATCH /api/pedidos/10/estado', '200 OK', '{ "id": 10, "estado": "CANCELADO" }'), zones: [{ sel: '#sw-response', label: '3 · Cancelado', blockId: 'pedidos-db' }] }
        ]
      },
      'pedidos-consultar': {
        steps: [
          { status: 'Envía GET /api/pedidos?estado=CREADO.', patches: resp('GET /api/pedidos?estado=CREADO', 'Consultando...', '// Leyendo pedidosdb...'), zones: [{ sel: '#sec-pedidos', label: '1 · GET', blockId: 'servicio-pedidos' }] },
          { status: 'Devuelve lista JSON desde pedidosdb.', patches: resp('GET /api/pedidos?estado=CREADO', '200 OK', '[{ "id": 10, "clienteId": 1, "estado": "CREADO", "montoTotal": 3000.00 }]'), zones: [{ sel: '#sw-response', label: '2 · Lista JSON', blockId: 'pedidos-db' }] }
        ]
      },
      'clientes-por-id': {
        steps: [
          { status: 'Envía GET /api/clientes/1.', patches: resp('GET /api/clientes/1', 'Consultando...', '// Buscando cliente ID 1...'), zones: [{ sel: '#sec-clientes', label: '1 · GET Cliente', blockId: 'servicio-clientes' }] },
          { status: 'Recupera registro real de clientesdb.', patches: resp('SELECT clientesdb', 'Encontrado', 'Juan García <juan.garcia1@gmail.com>'), zones: [{ sel: '#sec-clientes', label: '2 · clientesdb', blockId: 'clientes-db' }] },
          { status: 'Statsig mask-pii=true → devuelve datos enmascarados.', patches: resp('GET /api/clientes/1', '200 OK (mask-pii)', '{ "id": 1, "nombre": "J***", "apellido": "G***", "email": "************@*****.com" }'), zones: [{ sel: '#sw-response', label: '3 · PII enmascarado', blockId: 'statsig' }] }
        ]
      },
      'clientes-pedidos': {
        steps: [
          { status: 'Envía GET /api/clientes/1/pedidos.', patches: resp('GET /api/clientes/1/pedidos', 'Consultando...', '// X-Trace-Id: a1b2c3d4'), zones: [{ sel: '#sec-clientes', label: '1 · Entrada :8080', blockId: 'servicio-clientes' }] },
          { status: 'Verifica existencia en clientesdb.', patches: resp('SELECT clientesdb', 'OK', 'Cliente #1 existe'), zones: [{ sel: '#sec-clientes', label: '2 · Valida ID', blockId: 'clientes-db' }] },
          { status: 'Llama por HTTP síncrono a Pedidos (:8082).', patches: resp('GET :8082/api/pedidos/cliente/1', 'Propagando Trace', 'Header X-Trace-Id reenviado'), zones: [{ sel: '#sec-pedidos', label: '3 · HTTP :8082', blockId: 'servicio-pedidos' }] },
          { status: 'Responde historial de órdenes del cliente.', patches: resp('GET /api/clientes/1/pedidos', '200 OK', '[{ "id": 10, "estado": "CONFIRMADO", "montoTotal": 3000.00 }]'), zones: [{ sel: '#sw-response', label: '4 · Historial JSON', blockId: 'pedidos-db' }] }
        ]
      },
      'clientes-crud': {
        steps: [
          { status: 'Operación CRUD sobre /api/clientes.', patches: resp('POST /api/clientes', 'Validando...', '{ "nombre": "Ana", "apellido": "Paz", "email": "ana@mail.com" }'), zones: [{ sel: '#sec-clientes', label: '1 · CRUD', blockId: 'servicio-clientes' }] },
          { status: 'Persistido directo en clientesdb.', patches: resp('POST /api/clientes', '201 Created', '{ "id": 93, "nombre": "Ana", "apellido": "Paz", "email": "ana@mail.com" }'), zones: [{ sel: '#sw-response', label: '2 · 201 Created', blockId: 'clientes-db' }] }
        ]
      },
      'inventario-catalogo': {
        steps: [
          { status: 'Consulta GET /api/inventario/productos.', patches: resp('GET /api/inventario/productos', 'Consultando...', '// Leyendo catálogo...'), zones: [{ sel: '#sec-inventario', label: '1 · Catálogo', blockId: 'servicio-inventario' }] },
          { status: 'Devuelve stock actual desde inventariodb.', patches: resp('GET /api/inventario/productos', '200 OK', '[{ "id": 1, "nombre": "Notebook Lenovo ThinkPad E14", "cantidadDisponible": 15 }]'), zones: [{ sel: '#sw-response', label: '2 · Stock actual', blockId: 'inventario-db' }] }
        ]
      },
      'inventario-reservas': {
        steps: [
          { status: 'Envía POST /api/inventario/reservas.', patches: resp('POST /api/inventario/reservas', 'Reservando...', '{ "productoId": 1, "pedidoId": 10, "cantidad": 2 }'), zones: [{ sel: '#sec-inventario', label: '1 · Reserva', blockId: 'servicio-inventario' }] },
          { status: 'Descuenta stock atómicamente en inventariodb.', patches: resp('POST /api/inventario/reservas', '201 Created', '{ "id": 5, "estado": "ACTIVA" } // stock 15 → 13'), zones: [{ sel: '#sw-response', label: '2 · ACTIVA', blockId: 'inventario-db' }] }
        ]
      },
      'batch-expiraciones': {
        steps: [
          { status: 'Dispara expirarPedidosJob.', patches: resp('POST /api/pedidos/batch/expiraciones', 'Job iniciado', 'Buscando pedidos CREADO >24hs en chunks de 10...'), zones: [{ sel: '#sec-batch', label: '1 · Job >24hs', blockId: 'batch-pedidos' }] },
          { status: 'Marca pedidos vencidos como EXPIRADO en pedidosdb.', patches: resp('Spring Batch Chunk', 'Procesando', 'Pedidos vencidos → estado = EXPIRADO'), zones: [{ sel: '#sec-pedidos', label: '2 · EXPIRADO', blockId: 'pedidos-db' }] },
          { status: 'Libera reservas vencidas y responde 200 OK.', patches: resp('POST /api/pedidos/batch/expiraciones', '200 OK', '"Batch de expiración ejecutado exitosamente"'), zones: [{ sel: '#sw-response', label: '3 · 200 OK', blockId: 'inventario-db' }] }
        ]
      },
      'batch-clientes-cli': {
        steps: [
          { status: 'Arranca fillClientesJob por flag CLI.', patches: resp('CLI spring.batch.job.enabled=true', 'RUNNING', 'Leyendo clientes incompletos en chunks de 10...'), zones: [{ sel: '#sec-batch', label: '1 · Job CLI', blockId: 'batch-clientes' }] },
          { status: 'Normaliza teléfonos y domicilios nulos en clientesdb.', patches: resp('fillClientesJob', 'COMPLETED', '{ "telefono": "0000-0000", "direccion": "Sin domicilio" }'), zones: [{ sel: '#sw-response', label: '2 · Normalizado', blockId: 'clientes-db' }] }
        ]
      }
    }
  };
})(window.MapaArq);
