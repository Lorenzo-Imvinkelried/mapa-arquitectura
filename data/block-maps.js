window.MapaArq = window.MapaArq || {};

/**
 * Topología interna (grilla + flechas etiquetadas) del mapa dentro de cada bloque (Nivel 2).
 * Opcional al portar a otro repo: si falta un bloque, js/block-map.js arma un mapa automático.
 */
window.MapaArq.BLOCK_MAPS = {
  'swagger-api': {
    app: {
      cols: 3, rows: 1,
      pos: [{ col: 1, row: 1 }, { col: 2, row: 1 }, { col: 3, row: 1 }],
      links: [
        { from: 0, to: 1, label: 'expone OAS 3.0', route: 'h' },
        { from: 1, to: 2, label: 'inyecta X-Trace-Id', route: 'h' }
      ]
    }
  },
  'servicio-clientes': {
    app: {
      cols: 3, rows: 2,
      pos: [{ col: 1, row: 1 }, { col: 2, row: 1 }, { col: 3, row: 1 }, { col: 3, row: 2 }, { col: 2, row: 2 }],
      links: [
        { from: 0, to: 1, label: 'propaga X-Trace-Id', route: 'h' },
        { from: 1, to: 2, label: 'delega CRUD / PII', route: 'h' },
        { from: 2, to: 3, label: 'pide pedidos :8082', route: 'v' },
        { from: 1, to: 4, label: '400 / 404 / 500', route: 'v' }
      ]
    }
  },
  'servicio-pedidos': {
    app: {
      cols: 3, rows: 2,
      pos: [{ col: 1, row: 1 }, { col: 2, row: 1 }, { col: 3, row: 1 }, { col: 2, row: 2 }, { col: 3, row: 2 }, { col: 1, row: 2 }],
      links: [
        { from: 0, to: 1, label: 'propaga X-Trace-Id', route: 'h' },
        { from: 1, to: 2, label: 'delega negocio', route: 'h' },
        { from: 2, to: 3, label: 'valida cliente :8080', route: 'bottom-left-elbow' },
        { from: 2, to: 4, label: 'reserva / libera :8081', route: 'v' },
        { from: 1, to: 5, label: '400 / 404 / 409 / 503', route: 'bottom-left-elbow' }
      ]
    }
  },
  'servicio-inventario': {
    app: {
      cols: 3, rows: 2,
      pos: [{ col: 1, row: 1 }, { col: 2, row: 1 }, { col: 3, row: 1 }, { col: 2, row: 2 }],
      links: [
        { from: 0, to: 1, label: 'asigna X-Trace-Id', route: 'h' },
        { from: 1, to: 2, label: '@Transactional stock', route: 'h' },
        { from: 1, to: 3, label: '404 / 409 / 500', route: 'v' }
      ]
    }
  },
  statsig: {
    app: { cols: 1, rows: 1, pos: [{ col: 1, row: 1 }], links: [] }
  },
  'batch-pedidos': {
    app: {
      cols: 3, rows: 2,
      pos: [{ col: 1, row: 1 }, { col: 2, row: 1 }, { col: 3, row: 1 }, { col: 3, row: 2 }, { col: 2, row: 2 }],
      links: [
        { from: 0, to: 1, label: 'dispara al iniciar', route: 'h' },
        { from: 1, to: 2, label: 'chunks ×10', route: 'h' },
        { from: 2, to: 3, label: 'CREADO >24hs', route: 'v' },
        { from: 3, to: 4, label: 'marca EXPIRADO', route: 'h-left' }
      ]
    }
  },
  'batch-clientes': {
    app: {
      cols: 3, rows: 2,
      pos: [{ col: 1, row: 1 }, { col: 2, row: 1 }, { col: 3, row: 1 }, { col: 3, row: 2 }, { col: 2, row: 2 }],
      links: [
        { from: 0, to: 1, label: 'lanza fillClientesJob', route: 'h' },
        { from: 1, to: 2, label: 'chunks ×10', route: 'h' },
        { from: 2, to: 3, label: 'tel / dir NULL', route: 'v' },
        { from: 3, to: 4, label: 'aplica defaults', route: 'h-left' }
      ]
    }
  },
  'clientes-db': {
    app: {
      cols: 2, rows: 1,
      pos: [{ col: 1, row: 1 }, { col: 2, row: 1 }],
      links: [{ from: 0, to: 1, label: 'CRUD / nulos batch', route: 'h' }]
    },
    infra: {
      cols: 2, rows: 2,
      pos: [{ col: 1, row: 1 }, { col: 2, row: 1 }, { col: 2, row: 2 }, { col: 1, row: 2 }],
      links: [
        { from: 0, to: 1, label: 'Flyway V1', route: 'h' },
        { from: 1, to: 2, label: 'seed 92 filas', route: 'v' },
        { from: 2, to: 3, label: 'agrega fecha_alta', route: 'h-left' }
      ]
    }
  },
  'pedidos-db': {
    app: {
      cols: 3, rows: 2,
      pos: [{ col: 1, row: 1 }, { col: 2, row: 1 }, { col: 3, row: 1 }, { col: 2, row: 2 }],
      links: [
        { from: 0, to: 1, label: 'save / findBy...', route: 'h' },
        { from: 1, to: 2, label: '1:N cascada', route: 'h' },
        { from: 1, to: 3, label: 'columna estado', route: 'v' }
      ]
    },
    infra: {
      cols: 2, rows: 1,
      pos: [{ col: 1, row: 1 }, { col: 2, row: 1 }],
      links: [{ from: 0, to: 1, label: 'Flyway crea tablas', route: 'h' }]
    }
  },
  'inventario-db': {
    app: {
      cols: 2, rows: 2,
      pos: [{ col: 1, row: 1 }, { col: 1, row: 2 }, { col: 2, row: 1 }, { col: 2, row: 2 }],
      links: [
        { from: 0, to: 2, label: 'lee / descuenta', route: 'h' },
        { from: 1, to: 3, label: 'ACTIVA / LIBERADA', route: 'h' },
        { from: 3, to: 2, label: 'FK producto_id', route: 'v-up' }
      ]
    },
    infra: {
      cols: 3, rows: 1,
      pos: [{ col: 1, row: 1 }, { col: 2, row: 1 }, { col: 3, row: 1 }],
      links: [
        { from: 0, to: 1, label: 'crea tablas', route: 'h' },
        { from: 1, to: 2, label: 'seed 10 productos', route: 'h' }
      ]
    }
  }
};
