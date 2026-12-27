# Mapa de Arquitectura v2 (Workbench Portable de Ingeniería)

Herramienta interactiva de **1 sola pantalla (`file://`, sin servidor)** pensada para entender y trabajar sobre cualquier repositorio desde el Día 1: **mapa general + sub-mapa a pantalla completa dentro de cada bloque**, **paquetes animados + tira visual `ENTRA → HACE (Archivo:línea ↗) → SALE`**, **recorrido con `←`/`→` por bloque**, **buscador instantáneo (`Ctrl+K`)**, **guía Día 1**, **análisis de impacto ("¿qué rompo?")**, **generador de contexto quirúrgico para IA**, **links directos al IDE**, **simulador híbrido de UI real** y **tooltips técnicos**.

## Estructura modular (todos los archivos ≤ 200 líneas)

```text
mapa-arquitectura/
├── AGENTS.md           # Instrucciones automáticas para agentes
├── .agents/skills/mapa-arquitectura/
│   ├── SKILL.md                  # Procedimiento, reglas anti-slop y verificación
│   └── references/schema.md      # Contrato exacto de data/
├── index.html          # Esqueleto genérico (topbar limpia + modales)
├── css/                # Estilos modulares anti-slop (tema oscuro técnico + claro)
├── data/               # <--- ÚNICA CARPETA QUE CAMBIA POR PROYECTO
│   ├── meta.js         # Títulos, repoPath (IDE), grilla y toggles
│   ├── blocks.js       # Nivel 1: bloques principales en (col, row)
│   ├── block-files.js  # Nivel 2: sub-bloques con archivos/líneas + esquema BD
│   ├── block-maps.js   # Nivel 2: grilla y flechas internas del mapa de cada bloque
│   ├── block-traces.js # Trazas visuales "Entra → Hace (línea exacta) → Sale"
│   ├── connections.js  # Flechas generales sin cruces
│   ├── edge-contracts.js # Contratos request/response/errores por flecha
│   ├── flows.js        # Caminos seleccionables + ejemplo Entrada → Salida
│   ├── ops.js          # Día 1 (comandos, env, flujos críticos), invariantes y debugging
│   ├── glossary.js     # Tooltips (~360 ms) para funciones, archivos y columnas
│   ├── ui-preview*.js  # Clon visual interactivo de la UI real + mapa de colores
│   ├── tour.js / infra.js / history.js
└── js/                 # Motor genérico reutilizable sin modificaciones
```

## Cómo usarlo al llegar a un proyecto nuevo (1 carpeta, 1 prompt)

1. Copiá **únicamente la carpeta `mapa-arquitectura/`** a la raíz del repositorio.
2. Pedile al agente:
   > *"Leé `mapa-arquitectura/AGENTS.md` y adaptá `mapa-arquitectura/data/` a este repositorio."*
3. Abrí `mapa-arquitectura/index.html` con doble clic:
   - Arrancá en **`Día 1`** para ver comandos, variables y los 3 flujos críticos.
   - Tocá **`Simulador`** (en la barra superior o dentro de cualquier bloque) para abrir el **modal estilo grafo** (PC, servidores, bases y componentes): el 1er `→` / `Espacio` muestra el **dato completo estático** para leerlo, el 2do `→` lo **dispara lentamente** por la arista (ida azul y respuesta verde en orden real de pila) y otro `→` lo acelera.
   - Tocá cualquier bloque para entrar a su **sub-mapa del mismo tamaño y grilla que el Mapa General** y movete con **`←`/`→`** viendo **qué dato entra, en qué línea exacta se transforma (`↗`) y qué dato sale**.
   - Apretá **`Ctrl+K`** para encontrar al instante cualquier archivo, endpoint, tabla o error.
   - Tocá un bloque → **`Impacto`** para saber qué rompés antes de editar, o **`Prompt IA`** para copiar el contexto exacto del ticket.
   - Hacé clic en cualquier archivo o línea para abrirlo directo en **Antigravity IDE / Antigravity / VS Code / Cursor / Windsurf** (configurable en `Más`).
