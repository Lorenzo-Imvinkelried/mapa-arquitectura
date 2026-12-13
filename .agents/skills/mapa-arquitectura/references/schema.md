# Esquema de datos de `mapa-arquitectura/data/`

Todos los archivos registran propiedades sobre `window.MapaArq = window.MapaArq || {};`.

## 1. `data/meta.js` → `window.MapaArq.META`

| Campo | Tipo | Descripción |
| :--- | :--- | :--- |
| `pageTitle`, `projectTitle`, `subtitle` | `string` | Título de pestaña y encabezado superior |
| `gridCols`, `gridRows` | `number` | Tamaño de la grilla fija del Nivel 1 (`3..5` × `2..3`) |
| `liveViewLabel`, `infraViewLabel` | `string` | Nombres de las dos vistas principales |
| `tourButtonLabel`, `historyButtonLabel` | `string` | Textos de botones en barra superior |
| `drawerAppTabLabel`, `drawerInfraTabLabel` | `string` | Pestañas del panel lateral de detalle |
| `flowsLabel`, `flowsAllLabel` | `string` | Etiqueta y opción "ver todo" del selector de caminos |
| `enableFlows`, `enableInfraView`, `enableTour`, `enableHistory` | `boolean` | Ocultan funciones que no apliquen |

## 2. `data/blocks.js` → `window.MapaArq.BLOCKS[]`

```js
{
  id: 'api-pagos', col: 2, row: 2, kind: 'app', // 'app' | 'proxy' | 'db' | 'infra'
  color: '#2563eb', badge: 'Node · API', title: 'Cobros',
  summary: 'Qué hace en 1 frase cotidiana.', foot: 'Puerto 3000'
}
```

## 3. `data/block-files.js` → `window.MapaArq.BLOCK_FILES`

Mapa `{ [blockId]: { schema?, app: FileItem[], infra: FileItem[] } }`:

```js
'pedidos-db': {
  schema: { // Opcional: recomendado en bloques 'db' o almacenamiento
    tables: [{ name: 'pedidos', cols: 'id PK · cliente_id · estado · monto_total' }],
    relations: ['pedidos (1) ──< (N) item_pedidos (ON DELETE CASCADE)'],
    states: [{ label: 'EstadoPedido', flow: 'CREADO → CONFIRMADO | CANCELADO | EXPIRADO' }]
  },
  app:   [{ title: '1. Tablas', file: 'V1__create_pedidos.sql', desc: '...' }],
  infra: [{ title: 'Creación BD', file: 'scripts/init-databases.sql', desc: '...' }]
}
```

## 4. `data/connections.js` → `window.MapaArq.CONNECTIONS[]`

```js
{ id: 'e-web-api', from: 'frontend', to: 'api', label: 'envía el formulario', route: 'auto' }
```

Rutas admitidas (`route`): `'auto'`, `'h'`, `'h-left'`, `'v'`, `'v-up'`, `'right-then-down'`, `'left-then-down'`, `'bottom-left-elbow'`, `'bottom-right-elbow'`.

## 5. `data/edge-contracts.js` → `EDGE_CONTRACTS` y `FLOW_EDGE_CONTRACTS`

Define qué viaja al hacer clic en cualquier flecha (base o `extraEdges`):

```js
window.MapaArq.EDGE_CONTRACTS = {
  'e-ped-inv': {
    protocol: 'HTTP REST · Síncrono',
    endpoint: 'POST /api/inventario/reservas',
    headers: ['Content-Type: application/json', 'X-Trace-Id: <uuid-8>'],
    request: '{ "pedidoId": 10, "productoId": 1, "cantidad": 2 }',
    response: '201 Created → ReservaResponseDTO { id, estado: "ACTIVA" }',
    errors: ['409 StockInsuficienteException', '503 ServicioExternoException'],
    sender: 'InventarioClient.java', receiver: 'InventarioControlador.java'
  }
};
// Opcional: sobrescritura parcial cuando un camino concreto está activo
window.MapaArq.FLOW_EDGE_CONTRACTS = {
  'pedidos-cancelar': { 'e-ped-inv': { endpoint: 'DELETE /api/inventario/pedidos/{id}/reservas', response: '...' } }
};
```

## 6. `data/flows.js` → `window.MapaArq.FLOWS[]`

Entradas seleccionables (API, UI, webhook, Batch/CLI) con ejemplo `Entrada → Salida`:

```js
{
  id: 'pedidos-crear', group: 'Pedidos (:8082)', method: 'POST', entry: '/api/pedidos',
  title: 'Crear pedido', summary: 'Valida cliente y reserva stock.',
  example: { in: '{ clienteId: 1, items: [...] }', out: '201 · estado: "CREADO" (stock 15 → 13)' },
  nodes: ['swagger-api', 'pedidos', 'pedidos-db'],
  edges: ['e-api-ped', 'e-ped-db'],
  edgeLabels: { 'e-api-ped': '1 · POST /api/pedidos' },           // Opcional
  extraEdges: [{ id: 'ef-1', from: 'a', to: 'b', label: '...', route: 'h' }], // Opcional
  hideEdges: ['e-conflicto'],                                     // Opcional
  steps: [{ title: '1. Recibe POST', text: '...', nodes: [...], edges: [...] }]
}
```

Nota: si un `extraEdge` conecta `(A, B)`, cualquier flecha base entre `A` y `B` se oculta automáticamente mientras ese camino esté activo.

## 7. `data/tour.js`, `data/infra.js` y `data/history.js`

- `TOUR[]`: `{ step, title, text, nodes[], edges[] }`.
- `INFRA_VIEW`: `{ banner, stages: [{ step, title, color, kind: 'flow'|'builds'|'boot'|'access', ... }] }`.
- `HISTORY[]`: `{ stage, step, title, created[], edited[] }`.

## Validación rápida (PowerShell)

```powershell
Get-ChildItem .\mapa-arquitectura -Recurse -File | ForEach-Object {
  "{0,-38} {1,4} lineas" -f $_.Name, (Get-Content $_.FullName).Count
}
```
