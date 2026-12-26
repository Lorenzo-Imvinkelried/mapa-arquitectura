window.MapaArq = window.MapaArq || {};

/**
 * Clon interactivo de Swagger UI para los microservicios de ejemplo + mapa de colores por bloque.
 */
window.MapaArq.UI_PREVIEW_HTML = `
<header class="sw-top">
  <div class="sw-brand"><span>Swagger UI</span><span class="sw-badge">OAS 3.0</span></div>
  <span style="font-family:monospace;font-size:12px;color:#cbd5e1">X-Trace-Id: a1b2c3d4</span>
</header>
<main class="sw-wrap">
  <section class="sw-sec" id="sec-pedidos">
    <div class="sw-sec-title"><span>Pedidos</span><span class="sw-sec-sub">http://localhost:8082/swagger-ui.html</span></div>
    <div class="op op-post">
      <span class="op-m m-post">POST</span><span class="op-path">/api/pedidos</span>
      <span class="op-desc">Crear pedido y reservar stock</span>
      <button type="button" class="try-btn" id="btn-ped-ok" data-flow="pedidos-crear" data-ui-hint="Camino feliz (201 Created)">Ejecutar</button>
      <button type="button" class="try-btn" id="btn-ped-err" data-flow="pedidos-rollback" data-ui-hint="Sin stock → 409 + compensación">Probar 409</button>
    </div>
    <div class="op op-patch">
      <span class="op-m m-patch">PATCH</span><span class="op-path">/api/pedidos/{id}/estado</span>
      <span class="op-desc">Cambiar estado del pedido</span>
      <button type="button" class="try-btn" id="btn-ped-conf" data-flow="pedidos-confirmar" data-ui-hint="CREADO → CONFIRMADO">Confirmar</button>
      <button type="button" class="try-btn" id="btn-ped-canc" data-flow="pedidos-cancelar" data-ui-hint="CANCELADO + libera stock">Cancelar</button>
    </div>
    <div class="op op-get">
      <span class="op-m m-get">GET</span><span class="op-path">/api/pedidos</span>
      <span class="op-desc">Listar o filtrar pedidos</span>
      <button type="button" class="try-btn" data-flow="pedidos-consultar" data-ui-hint="GET /api/pedidos?estado=CREADO">Ejecutar</button>
    </div>
  </section>

  <section class="sw-sec" id="sec-clientes">
    <div class="sw-sec-title"><span>Clientes</span><span class="sw-sec-sub">http://localhost:8080/swagger-ui.html</span></div>
    <div class="op op-get">
      <span class="op-m m-get">GET</span><span class="op-path">/api/clientes/{id}</span>
      <span class="op-desc">Consultar cliente (evalúa bandera mask-pii)</span>
      <button type="button" class="try-btn" data-flow="clientes-por-id" data-ui-hint="Statsig mask-pii">Ejecutar</button>
    </div>
    <div class="op op-get">
      <span class="op-m m-get">GET</span><span class="op-path">/api/clientes/{id}/pedidos</span>
      <span class="op-desc">Historial de pedidos del cliente</span>
      <button type="button" class="try-btn" data-flow="clientes-pedidos" data-ui-hint="Clientes → Pedidos HTTP">Ejecutar</button>
    </div>
    <div class="op op-post">
      <span class="op-m m-post">CRUD</span><span class="op-path">/api/clientes</span>
      <span class="op-desc">Alta, listado, edición o baja</span>
      <button type="button" class="try-btn" data-flow="clientes-crud" data-ui-hint="CRUD clientesdb">Ejecutar</button>
    </div>
  </section>

  <section class="sw-sec" id="sec-inventario">
    <div class="sw-sec-title"><span>Inventario</span><span class="sw-sec-sub">http://localhost:8081/swagger-ui.html</span></div>
    <div class="op op-get">
      <span class="op-m m-get">GET</span><span class="op-path">/api/inventario/productos</span>
      <span class="op-desc">Catálogo y stock disponible</span>
      <button type="button" class="try-btn" data-flow="inventario-catalogo" data-ui-hint="Consulta stock inventariodb">Ejecutar</button>
    </div>
    <div class="op op-post">
      <span class="op-m m-post">POST</span><span class="op-path">/api/inventario/reservas</span>
      <span class="op-desc">Reservar o liberar unidades</span>
      <button type="button" class="try-btn" data-flow="inventario-reservas" data-ui-hint="Transacción en inventariodb">Ejecutar</button>
    </div>
  </section>

  <section class="sw-sec" id="sec-batch">
    <div class="sw-sec-title"><span>Procesos Batch</span><span class="sw-sec-sub">Spring Batch</span></div>
    <div class="op op-post">
      <span class="op-m m-post">BATCH</span><span class="op-path">/api/pedidos/batch/expiraciones</span>
      <span class="op-desc">Vence pedidos CREADO &gt;24hs y libera stock</span>
      <button type="button" class="try-btn" data-flow="batch-expiraciones" data-ui-hint="Dispara expirarPedidosJob">Ejecutar</button>
      <button type="button" class="try-btn" data-flow="batch-clientes-cli" data-ui-hint="Job CLI fillClientesJob">Batch Clientes</button>
    </div>
  </section>

  <section class="sw-resp" id="sw-response">
    <div class="sw-resp-head"><span id="resp-op">Response</span><span id="resp-code">Esperando ejecución...</span></div>
    <pre id="resp-body">// Tocá cualquier botón "Ejecutar" arriba para recorrer ese endpoint en el mapa.</pre>
  </section>
</main>
`;

window.MapaArq.UI_PREVIEW_REGIONS = [
  { sel: '#sec-pedidos', blockId: 'servicio-pedidos', extraBlocks: ['pedidos-db'], tag: 'Pedidos (:8082)' },
  { sel: '#sec-clientes', blockId: 'servicio-clientes', extraBlocks: ['clientes-db', 'statsig'], tag: 'Clientes (:8080)' },
  { sel: '#sec-inventario', blockId: 'servicio-inventario', extraBlocks: ['inventario-db'], tag: 'Inventario (:8081)' },
  { sel: '#sec-batch', blockId: 'batch-pedidos', extraBlocks: ['batch-clientes'], tag: 'Spring Batch' }
];
