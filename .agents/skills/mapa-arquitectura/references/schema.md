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

Al tocar un bloque se abre el sub-mapa interno (`js/block-zoom.js` + `js/block-map.js`) reutilizando la misma barra superior (`#flow-bar`) y la misma grilla fija `META.gridCols × META.gridRows`.
- `app` ("Cómo trabaja adentro"): piezas en **tiempo de ejecución** en orden real (en BD: repositorio/queries → entidades → estados). En clases multi-método apuntá `line` a la declaración de clase/interfaz y listá todas sus operaciones clave `(fn1, fn2, ...)` para no sugerir que solo se ejecuta un método aislado.
- En `desc`, dejá explícito **qué entra, qué hace y con quién habla** (aclarando si es un cliente HTTP externo que no toca BD, un mapper JSON ↔ entidad, o un repositorio SQL).
- `infra` ("Build, BD y tests"): build, configuración, migraciones SQL/seeds, scripts de inicialización y tests.
- Incluí `line` real + ruta relativa sin espacios/`+`/`·`/`*` para abrir directo en el IDE, y `uiSel`/`uiLabel` honestos con lo que muestra la UI:

```js
'pedidos-db': {
  schema: {
    tables: [{ name: 'pedidos', cols: 'id PK · cliente_id · estado · monto_total' }],
    relations: ['pedidos (1) ──< (N) item_pedidos (ON DELETE CASCADE)'],
    states: [{ label: 'EstadoPedido', flow: 'CREADO → CONFIRMADO | CANCELADO | EXPIRADO' }]
  },
  app: [
    { title: '1. Repositorio JPA', file: 'servicio-pedidos/.../PedidoRepositorio.java (save, findByClienteId, findByEstado)', line: 12, uiSel: '#sec-pedidos', uiLabel: 'Swagger Pedidos', desc: '...' },
    { title: '2. Entidad pedidos', file: 'servicio-pedidos/.../Pedido.java (clienteId, estado, montoTotal, items, prePersist)', line: 20, uiSel: '#sec-pedidos', uiLabel: 'Swagger Pedidos', desc: '...' }
  ],
  infra: [
    { title: 'Creación BD', file: 'scripts/init-databases.sql', line: 14, desc: '...' },
    { title: 'Migración Flyway V1', file: 'servicio-pedidos/.../V1__create_pedidos_tables.sql (pedidos, item_pedidos)', line: 3, desc: '...' }
  ]
}
```

## 4. `data/block-maps.js` y `data/block-traces.js` (opcionales)

- `BLOCK_MAPS[blockId][tab]`: `{ cols, rows, pos: [{ col, row }], links: [{ from, to, label, route }] }`. Define el mapa interno a pantalla completa sin cruces (si se omite, `js/block-map.js` genera uno automático).
- `BLOCK_TRACES[blockId][tab][idx]` y `FLOW_STEP_TRACES[flowId][stepIdx]`: `{ in, op, at, line, out, retOp? }`. Escribí `op` y `retOp` **literalmente** (qué lee, qué calcula, qué tabla toca o qué llamada HTTP hace — nunca frases vacías como *"integra la respuesta y sigue"*). Alimenta la tira `ENTRA → HACE (Archivo:línea ↗) → SALE` y el Simulador en 2 tiempos.

```js
'pedidos-db': {
  app: [
    { in: 'Pedido { clienteId: 1, items: [1×2] }', op: 'save() dispara INSERT y genera BIGSERIAL', at: 'servicio-pedidos/.../PedidoRepositorio.java', line: 12, out: 'Pedido con id = 10 asignado por BD' }
  ]
}
```

## 5. `data/connections.js` y `data/edge-contracts.js`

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
