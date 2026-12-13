# Mapa de Arquitectura (Plantilla 100% Portable)

Visualizador interactivo de **1 sola pantalla (0 scroll, 0 zoom)** pensado para entender cualquier sistema por capas bajo demanda: **esqueleto general**, **selector de caminos por entrada con ejemplo Entrada → Salida**, **flechas clickeables con contratos/payloads**, **resumen de tablas/estados de BD** y **archivos internos**, listo para abrirse con doble clic (`file://`).

## Todo vive dentro de esta única carpeta (todos los archivos ≤ 200 líneas)

```text
mapa-arquitectura/
├── AGENTS.md           # Punto de entrada automático para agentes
├── .agents/
│   └── skills/mapa-arquitectura/
│       ├── SKILL.md              # Procedimiento y reglas de diseño
│       └── references/schema.md  # Contrato de datos y validación
├── index.html          # Esqueleto genérico
├── css/                # Estilos modulares (base, diagram, flows, inspectors, infra-view, overlays)
├── data/               # <--- ÚNICA CARPETA QUE CAMBIA POR PROYECTO
│   ├── meta.js         # Títulos, tamaño de grilla y toggles
│   ├── blocks.js       # Nivel 1: bloques principales en (col, row)
│   ├── block-files.js  # Nivel 2: archivos internos + esquema de tablas/estados (BD)
│   ├── connections.js  # Flechas generales en lenguaje natural
│   ├── edge-contracts.js # Contratos de qué viaja por cada flecha (request/response/errores)
│   ├── flows.js        # Caminos seleccionables por entrada + ejemplo Entrada → Salida
│   ├── tour.js         # Recorrido paso a paso general (opcional)
│   ├── infra.js        # Vista secuencial de armado y arranque (4 pasos)
│   └── history.js      # Hitos de evolución (opcional)
└── js/                 # Motor genérico reutilizable sin modificaciones
```

## Cómo usarlo en cualquier otro repositorio (1 carpeta, 1 mensaje)

1. Copiá **únicamente la carpeta `mapa-arquitectura/`** a la raíz del otro proyecto.
2. Pedile al agente:
   > *"Leé `mapa-arquitectura/AGENTS.md` y adaptá `mapa-arquitectura/data/` a este repositorio."*
3. Abrí `mapa-arquitectura/index.html` con doble clic: elegí un camino arriba, tocá cualquier flecha para ver qué viaja y tocá cualquier bloque para ver sus tablas y archivos.
