# Mapa de Arquitectura (Plantilla 100% Portable)

Visualizador interactivo de **1 sola pantalla (0 scroll, 0 zoom)** pensado para entender cualquier sistema por capas bajo demanda: **esqueleto general**, **simulador visual híbrido de la UI real (modal ↔ vista dividida sincronizada paso a paso)**, **selector de caminos con ejemplo Entrada → Salida**, **flechas clickeables con contratos/payloads**, **resumen de tablas/estados de BD** y **archivos internos**, listo para abrirse con doble clic (`file://`).

## Todo vive dentro de esta única carpeta (todos los archivos ≤ 200 líneas)

```text
mapa-arquitectura/
├── AGENTS.md           # Punto de entrada automático para agentes
├── .agents/
│   └── skills/mapa-arquitectura/
│       ├── SKILL.md              # Procedimiento y reglas de diseño
│       └── references/schema.md  # Contrato de datos y validación
├── index.html          # Esqueleto genérico
├── css/                # Estilos modulares (base, diagram, flows, inspectors, infra-view, overlays, ui-preview, block-zoom)
├── data/               # <--- ÚNICA CARPETA QUE CAMBIA POR PROYECTO
│   ├── meta.js         # Títulos, tamaño de grilla y toggles
│   ├── blocks.js       # Nivel 1: bloques principales en (col, row)
│   ├── block-files.js  # Nivel 2: archivos internos + esquema de tablas/estados (BD)
│   ├── connections.js  # Flechas generales en lenguaje natural
│   ├── edge-contracts.js # Contratos de qué viaja por cada flecha (request/response/errores)
│   ├── flows.js        # Caminos seleccionables por entrada + ejemplo Entrada → Salida
│   ├── ui-preview-css.js  # CSS fiel del frontend real (aislado en iframe srcdoc)
│   ├── ui-preview-html.js # HTML interactivo de la UI real con disparadores data-flow
│   ├── ui-preview.js   # Estados visuales antes/durante/después por flujo y paso
│   ├── glossary.js     # Tooltips al dejar el cursor sobre funciones, archivos, columnas y badges
│   ├── tour.js         # Recorrido paso a paso general (opcional)
│   ├── infra.js        # Vista secuencial de armado y arranque (4 pasos)
│   └── history.js      # Hitos de evolución (opcional)
└── js/                 # Motor genérico reutilizable sin modificaciones
```

## Cómo usarlo en cualquier otro repositorio (1 carpeta, 1 mensaje)

1. Copiá **únicamente la carpeta `mapa-arquitectura/`** a la raíz del otro proyecto.
2. Pedile al agente:
   > *"Leé `mapa-arquitectura/AGENTS.md` y adaptá `mapa-arquitectura/data/` a este repositorio (incluyendo el clon interactivo de la interfaz)."*
3. Abrí `mapa-arquitectura/index.html` con doble clic:
   - Tocá **`🖥 Ver UI`** en el bloque de interfaz (o **`🖥 Interfaz`** arriba) para abrir el clon fiel de la pantalla real.
   - Escribí o hacé clic en cualquier botón real dentro de esa UI: se acopla en **vista dividida** junto al mapa y te muestra paso a paso los endpoints, payloads y el resultado pintado en pantalla.
