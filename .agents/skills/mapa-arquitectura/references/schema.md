# Esquema de datos de `mapa-arquitectura/data/`

Todos los archivos registran propiedades sobre `window.MapaArq = window.MapaArq || {};`.

## 1. `data/meta.js` → `window.MapaArq.META`

| Campo | Tipo | Descripción |
| :--- | :--- | :--- |
| `pageTitle`, `projectTitle`, `subtitle` | `string` | Título de pestaña y encabezado superior |
| `gridCols`, `gridRows` | `number` | Tamaño de la grilla fija del Nivel 1 (`3..5` × `2..3`) |
| `liveViewLabel`, `infraViewLabel` | `string` | Nombres de las dos vistas principales |
| `tourButtonLabel`, `uiPreviewButtonLabel`, `historyButtonLabel` | `string` | Textos de botones en barra superior |
| `drawerAppTabLabel`, `drawerInfraTabLabel` | `string` | Pestañas del panel lateral de detalle |
| `flowsLabel`, `flowsAllLabel` | `string` | Etiqueta y opción "ver todo" del selector de caminos |
| `enableFlows`, `enableUiPreview`, `enableInfraView`, `enableTour`, `enableHistory` | `boolean` | Ocultan funciones que no apliquen |

## 2. `data/blocks.js` → `window.MapaArq.BLOCKS[]`

```js
{
  id: 'api-pagos', col: 2, row: 2, kind: 'app', // 'app' | 'proxy' | 'db' | 'infra'
  color: '#2563eb', badge: 'Node · API', title: 'Cobros',
  summary: 'Qué hace en 1 frase cotidiana.', foot: 'Puerto 3000'
}
```

## 3. `data/block-files.js` → `window.MapaArq.BLOCK_FILES`

Mapa `{ [blockId]: { schema?, app: FileItem[], infra: FileItem[] } }`. Al hacer clic en un bloque se abre automáticamente el **zoom de sub-bloques visuales** (`js/block-zoom.js`): escribí `file` como `'archivo.ext (fn1, fn2)'` (o pasá `symbols: ['fn1', 'fn2']`) para que el nombre del archivo y los chips de funciones se destaquen de un vistazo:

```js
'pedidos-db': {
  schema: { // Opcional: recomendado en bloques 'db' o almacenamiento
    tables: [{ name: 'pedidos', cols: 'id PK · cliente_id · estado · monto_total' }],
    relations: ['pedidos (1) ──< (N) item_pedidos (ON DELETE CASCADE)'],
    states: [{ label: 'EstadoPedido', flow: 'CREADO → CONFIRMADO | CANCELADO | EXPIRADO' }]
  },
  app:   [{ title: '1. Tablas', file: 'V1__create_pedidos.sql (pedidos, item_pedidos)', desc: '...' }],
  infra: [{ title: 'Creación BD', file: 'scripts/init-databases.sql', desc: '...' }]
}
```

## 4. `data/connections.js` → `window.MapaArq.CONNECTIONS[]`

```js
{ id: 'e-web-api', from: 'frontend', to: 'api', label: 'envía el formulario', route: 'auto' }
```

Rutas admitidas (`route`): `'auto'`, `'h'`, `'h-left'`, `'v'`, `'v-up'`, `'right-then-down'`, `'left-then-down'`, `'bottom-left-elbow'`, `'bottom-right-elbow'`.

## 5. `data/edge-contracts.js` → `EDGE_CONTRACTS` y `FLOW_EDGE_CONTRACTS`

```js
window.MapaArq.EDGE_CONTRACTS = {
  'e-ped-inv': {
    protocol: 'HTTP REST · Síncrono', endpoint: 'POST /api/inventario/reservas',
    headers: ['Content-Type: application/json'],
    request: '{ "pedidoId": 10, "cantidad": 2 }',
    response: '201 Created → { id, estado: "ACTIVA" }',
    errors: ['409 StockInsuficienteException'],
    sender: 'InventarioClient.java', receiver: 'InventarioControlador.java'
  }
};
window.MapaArq.FLOW_EDGE_CONTRACTS = {
  'pedidos-cancelar': { 'e-ped-inv': { endpoint: 'DELETE /api/inventario/reservas', response: '...' } }
};
```

## 6. `data/flows.js` → `window.MapaArq.FLOWS[]`

```js
{
  id: 'pedidos-crear', group: 'Pedidos', method: 'POST', entry: '/api/pedidos',
  title: 'Crear pedido', summary: 'Valida cliente y reserva stock.',
  example: { in: '{ clienteId: 1 }', out: '201 · estado: "CREADO"' },
  nodes: ['web-ui', 'pedidos', 'pedidos-db'], edges: ['e-web-ped', 'e-ped-db'],
  edgeLabels: { 'e-web-ped': '1 · POST /api/pedidos' },
  extraEdges: [{ id: 'ef-1', from: 'a', to: 'b', label: '...', route: 'h' }],
  hideEdges: ['e-conflicto'],
  steps: [{ title: '1. Recibe POST', text: '...', nodes: [...], edges: [...] }]
}
```

## 7. Clon visual de UI (`data/ui-preview-css.js`, `data/ui-preview-html.js`, `data/ui-preview.js`)

Corre aislado dentro de un `<iframe sandbox="allow-scripts allow-forms" srcdoc>` (100% `file://`, cero choques de CSS):
- `window.MapaArq.UI_PREVIEW_CSS`: string con los estilos reales fieles del frontend.
- `window.MapaArq.UI_PREVIEW_HTML`: HTML autocontenido donde cada control real usa `data-flow="<flowId>"`, `data-flow-enter="<flowId>"` (Enter en inputs), `data-ui-hint="..."`, `data-ui-preset="<presetId>"` (modos/pestañas) o `data-ui-toggle="#panel"` (desplegables).
- `window.MapaArq.UI_PREVIEW_REGIONS` (o `UI_PREVIEW.blockRegions`): mapea secciones de la UI con sus bloques de `blocks.js` heredando su `color` exacto + leyenda interactiva y hover bidireccional:
```js
window.MapaArq.UI_PREVIEW_REGIONS = [
  { sel: '#askForm', blockId: 'servidor-http', extraBlocks: ['motor-store'], tag: 'Servidor API REST' }
];
```
- `window.MapaArq.UI_PREVIEW`:
```js
window.MapaArq.UI_PREVIEW = {
  blockId: 'frontend',          // Bloque del diagrama que muestra el pill "Ver UI" y botón en drawer
  title: 'Mi App', url: 'http://localhost:3000', viewportWidth: 960,
  idleHint: 'Tocá cualquier botón resaltado para ver su recorrido.',
  screens: [{ id: 'home', label: 'Inicio', url: '...', html: '...' }], // Opcional si hay >1 vista
  presets: { 'tab-pro': { patches: [{ sel: '#btn', addClass: 'active', attr: { 'data-flow': 'x' } }] } },
  flowStates: {
    'pedidos-crear': {
      defaultInput: 'Notebook Pro', basePatches: [],
      steps: [ // Misma cantidad que flow.steps en data/flows.js
        { status: 'Usuario pulsa Comprar...', patches: [{ sel: '#q', value: '{{input}}' }], zones: [{ sel: '#buyBtn', label: '1 · Acción', blockId: 'api-pagos' }] },
        { status: 'Pedido creado y pintado en UI.', patches: [{ sel: '#res', html: '<strong>OK</strong>' }], zones: [{ sel: '#res', label: '2 · Resultado', blockId: 'pedidos-db' }] }
      ]
    }
  }
};
```
Parches admitidos (`patches[]`): `{ sel, text?, html?, value?, addClass?, removeClass?, show?, hide?, attr? }`. `zones[]`: `{ sel, label, blockId?, color?, tone?: ''|'ok'|'ai' }`. Si el proyecto no tiene UI, usar `enableUiPreview: false` y `window.MapaArq.UI_PREVIEW = null`.

## 8. `data/glossary.js` → `window.MapaArq.GLOSSARY`

Diccionario plano para el tooltip automático con retardo (`~360 ms` de hover en `js/tooltips.js`). Cubre chips de funciones (`.sb-sym`), archivos (`.sb-file`), tablas/columnas BD, badges técnicos (`.svc-badge`) y cualquier elemento con `data-tip`:

```js
window.MapaArq.GLOSSARY = {
  'build_rag_prompt': 'Junta los mejores fragmentos con sus citas y tu pregunta para mandarlos a la IA.',
  'id PK': { kind: 'Columna BD', text: 'Identificador numérico único asignado automáticamente.' }
};
```

## 9. `data/tour.js`, `data/infra.js` y `data/history.js`

- `TOUR[]`: `{ step, title, text, nodes[], edges[] }`.
- `INFRA_VIEW`: `{ banner, stages: [{ step, title, color, kind: 'flow'|'builds'|'boot'|'access', ... }] }`.
- `HISTORY[]`: `{ stage, step, title, created[], edited[] }`.

## Validación rápida (PowerShell)

```powershell
Get-ChildItem .\mapa-arquitectura -Recurse -File | ForEach-Object {
  "{0,-38} {1,4} lineas" -f $_.Name, (Get-Content $_.FullName).Count
}
```
