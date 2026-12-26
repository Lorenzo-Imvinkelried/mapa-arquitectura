# Esquema de datos de `mapa-arquitectura/data/`

Todos los archivos registran propiedades sobre `window.MapaArq = window.MapaArq || {};`.

## 1. `data/meta.js` → `window.MapaArq.META`

| Campo | Tipo | Descripción |
| :--- | :--- | :--- |
| `pageTitle`, `projectTitle`, `subtitle` | `string` | Título de pestaña y encabezado superior |
| `repoPath`, `ideScheme` | `string` | Ruta absoluta del repo (con `/`) y esquema (`antigravity-ide`, `antigravity`, `vscode`, `cursor`, `windsurf`) |
| `gridCols`, `gridRows` | `number` | Tamaño de la grilla fija del Nivel 1 (`3..5` × `2..3`) |
| `liveViewLabel`, `day1ViewLabel`, `infraViewLabel` | `string` | Etiquetas de las 3 vistas (`Mapa`, `Día 1`, `Infra`) |
| `tourButtonLabel`, `uiPreviewButtonLabel`, `historyButtonLabel` | `string` | Etiquetas de acciones |
| `flowsLabel`, `flowsAllLabel` | `string` | Etiqueta y opción general del selector de caminos |
| `enableFlows`, `enableDay1`, `enableUiPreview`, `enableInfraView`, `enableTour`, `enableHistory` | `boolean` | Ocultan funciones que no apliquen |

## 2. `data/blocks.js` → `window.MapaArq.BLOCKS[]`

```js
{ id: 'api-pagos', col: 2, row: 2, kind: 'app', color: '#2563eb', badge: 'Node · API', title: 'Cobros', summary: '...', foot: 'Puerto 3000' }
```

## 3. `data/block-files.js` → `window.MapaArq.BLOCK_FILES`

Al tocar un bloque se abre el zoom en sub-bloques (`js/block-zoom.js`). Incluí `line` para abrir directo en el IDE y `uiSel`/`uiLabel` para iluminar en la UI qué parte controla cada sub-bloque:

```js
'pedidos-db': {
  schema: {
    tables: [{ name: 'pedidos', cols: 'id PK · cliente_id · estado · monto_total' }],
    relations: ['pedidos (1) ──< (N) item_pedidos (ON DELETE CASCADE)'],
    states: [{ label: 'EstadoPedido', flow: 'CREADO → CONFIRMADO | CANCELADO | EXPIRADO' }]
  },
  app:   [{ title: '1. Tablas', file: 'V1__create_pedidos.sql (pedidos, item_pedidos)', line: 1, uiSel: '#ordersTable', uiLabel: 'Tabla de pedidos', desc: '...' }],
  infra: [{ title: 'Creación BD', file: 'scripts/init-databases.sql', line: 1, desc: '...' }]
}
```

## 4. `data/connections.js` y `data/edge-contracts.js`

```js
// connections.js — routes: 'auto'|'h'|'h-left'|'v'|'v-up'|'right-then-down'|'left-then-down'|'bottom-left-elbow'|'bottom-right-elbow'
{ id: 'e-web-api', from: 'frontend', to: 'api', label: 'envía formulario', route: 'auto' }

// edge-contracts.js — EDGE_CONTRACTS y sobrescrituras por flujo en FLOW_EDGE_CONTRACTS
'e-ped-inv': {
  protocol: 'HTTP REST', endpoint: 'POST /api/inventario/reservas',
  headers: ['Content-Type: application/json'], request: '{ ... }', response: '201 Created → { ... }',
  errors: ['409 StockInsuficiente'], sender: 'InventarioClient.java', receiver: 'InventarioControlador.java'
}
```

## 5. `data/flows.js` → `window.MapaArq.FLOWS[]`

```js
{
  id: 'pedidos-crear', group: 'Pedidos', method: 'POST', entry: '/api/pedidos',
  title: 'Crear pedido', summary: 'Valida cliente y reserva stock.',
  example: { in: '{ clienteId: 1 }', out: '201 · estado: "CREADO"' },
  nodes: ['web-ui', 'pedidos', 'pedidos-db'], edges: ['e-web-ped', 'e-ped-db'],
  edgeLabels: { 'e-web-ped': '1 · POST /api/pedidos' }, extraEdges: [], hideEdges: [],
  steps: [{ title: '1. Recibe POST', text: '...', nodes: [...], edges: [...] }]
}
```

## 6. `data/ops.js` → `window.MapaArq.OPS` (Día 1, Impacto, Debugging y Prompt IA)

```js
window.MapaArq.OPS = {
  quickstart: {
    runCmd: 'npm run dev', testCmd: 'npm test',
    extraCmds: [{ label: 'Build', cmd: 'npm run build' }],
    envVars: [{ name: 'DATABASE_URL', desc: 'Conexión a PostgreSQL local.' }],
    criticalFlows: [{ flowId: 'pedidos-crear', why: 'Flujo principal de ingresos.' }]
  },
  invariants: ['Regla arquitectónica que no se puede violar sin romper producción.'],
  blockNotes: {
    'api-pagos': {
      testCmd: 'npm test -- pagos',
      rules: ['Toda reserva fallida debe compensarse.'],
      debug: [{ symptom: '409 Conflict inesperado', where: 'pagos.ts:45', fix: 'Verificar stock disponible.' }]
    }
  }
};
```

## 7. Clon UI (`data/ui-preview*.js`) y Glosario (`data/glossary.js`)

- `UI_PREVIEW_CSS`, `UI_PREVIEW_HTML` (`data-flow`, `data-flow-enter`, `data-ui-preset`, `data-ui-toggle`), `UI_PREVIEW_REGIONS` (`[{ sel, blockId, extraBlocks, tag }]`), `UI_PREVIEW` (`blockId`, `url`, `viewportWidth`, `screens?`, `presets?`, `flowStates`).
- `GLOSSARY`: `{ 'termino': 'explicación en 1 frase' }` (o `{ kind, text }`) para tooltips automáticos (~360 ms).

## 8. `data/tour.js`, `data/infra.js` y `data/history.js`

- `TOUR[]`: `{ step, title, text, nodes[], edges[] }`.
- `INFRA_VIEW`: `{ banner, stages: [{ step, title, color, kind: 'flow'|'builds'|'boot'|'access', ... }] }`.
- `HISTORY[]`: `{ stage, step, title, created[], edited[] }`.

## Validación rápida (PowerShell)

```powershell
Get-ChildItem .\mapa-arquitectura -Recurse -File | ForEach-Object {
  "{0,-42} {1,4} lineas" -f $_.Name, (Get-Content $_.FullName).Count
}
```
