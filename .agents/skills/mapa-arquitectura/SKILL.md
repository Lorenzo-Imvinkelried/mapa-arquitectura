---
name: mapa-arquitectura
description: >-
  Use this skill when the user asks to create, adapt, update, or maintain the
  portable engineering workbench and architecture map (`mapa-arquitectura/`)
  for the current repository.
---

# Mapa de Arquitectura v2 (Workbench de Ingeniería · 1 Pantalla)

Esta skill guía al agente para adaptar `mapa-arquitectura/` a **cualquier repositorio** y convertirlo en una herramienta real de trabajo diario y aprendizaje visual (onboarding Día 1, mapa general + sub-mapas a pantalla completa por bloque, flujo visual `ENTRA → HACE → SALE`, análisis de impacto "¿qué rompo?", buscador `Ctrl+K`, generador `Prompt IA` y salto directo al IDE).

## Principios irrenunciables

1. **Simple al primer vistazo (0 scroll, 0 zoom):** Nivel 1 en grilla fija (`3×2` a `5×3`, **4–12 bloques**) y Nivel 2 como **otro mapa a pantalla completa** dentro de cada bloque con breadcrumb (`← Mapa general › Bloque`), tira compacta de vecinos y pestaña separada para tablas/reglas.
2. **Capas de acción y aprendizaje visual bajo demanda:**
   - **Simulador de grafo modal + flujo de datos en vivo (`Simulador` · `data/block-traces.js` + `data/block-maps.js`):** modal con nodos vectoriales (PC, servidores, BD y componentes internos) donde `→`/`Espacio` dispara el paquete JSON sobre cada arista y muestra en vivo `ENTRA → HACE (Archivo:línea exacta ↗) → SALE` (funciona en Nivel 1 y Nivel 2 automáticamente).
   - **Buscador global (`Ctrl+K`):** indexa bloques, archivos, funciones, endpoints, errores HTTP, tablas BD y síntomas de debugging.
   - **Día 1 (`data/ops.js`):** comandos copiables de arranque/tests, variables `.env`, los 3 flujos críticos, invariantes del repo y guía *"si falla X → mirá Y"*.
   - **Análisis de impacto (`Impacto`):** resalta dependencias directas (rojo), indirectas (ámbar), caminos afectados y tests obligatorios al tocar cualquier bloque.
   - **Prompt IA (`Prompt IA`):** genera en 1 clic un brief Markdown quirúrgico (archivos, contratos, tablas, invariantes y comando de test) listo para pegar en un agente.
   - **Nivel 2 visual (`data/block-files.js`) + IDE + Glosario (`data/glossary.js`) + Clon UI (`data/ui-preview*.js`):** sub-bloques con archivos clickeables (`antigravity-ide://`/`vscode://`/`cursor://`), tooltips (~360 ms) y simulador UI híbrido con mapa de colores `UI_PREVIEW_REGIONS`.
3. **Estética técnica anti-slop:** español concreto del dominio, **sin emojis como iconos de UI**, escala neutra única + 1 acento funcional, bordes 1px sin sombras/glows decorativos y `tabular-nums`.
4. **Cero archivos gigantes y 100% `file://`:** **todos los archivos ≤ 200 líneas**, scripts clásicos sobre `window.MapaArq`, sin servidor ni CDN.

## Procedimiento para adaptar a otro repositorio

1. **Inspeccionar el proyecto completo:** frontend (estilos/rutas/controles), backend (endpoints, contratos, errores), BD (tablas/estados), tests, `.env`/flags y trampas conocidas.
2. **Diseñar la grilla sin cruces:** ubicá bloques en `(col, row)` de izquierda a derecha siguiendo el flujo natural de uso.
3. **Editar únicamente `mapa-arquitectura/data/`** siguiendo [references/schema.md](./references/schema.md):
   - `data/meta.js`: incluir `repoPath` (ruta absoluta con `/` para links directos al IDE) y flags (`enableDay1`, `enableUiPreview`, `enableFlows`, `enableInfraView`, `enableTour`, `enableHistory`).
   - `data/blocks.js`, `data/connections.js`, `data/edge-contracts.js`, `data/flows.js`, `data/tour.js`, `data/infra.js`, `data/history.js`.
   - `data/block-files.js`: rutas relativas reales `file: 'ruta/archivo.ext (fn1, fn2)'` + `line: N` real. Reglas de claridad: **`app` muestra solo tiempo de ejecución** (en BD: repositorios/queries → entidades/modelos → estados; migraciones SQL/seeds van en `infra`), en clases multi-método apuntar `line` a la **declaración de clase/interfaz** listando sus operaciones principales (nunca a un helper suelto que engañe sobre qué corre), usar `uiSel`/`uiLabel` fieles a la UI real y `schema` en bloques BD.
   - `data/block-maps.js`: topología interna (`cols`, `rows`, `pos`, `links`) sin cruces para el mapa interno a pantalla completa de cada bloque (si se omite, `js/block-map.js` arma un mapa automático en serpiente).
   - `data/block-traces.js`: trazas concretas `BLOCK_TRACES[blockId][tab][idx]` y `FLOW_STEP_TRACES[flowId][stepIdx]` con `{ in, op, at, line, out }` usando **datos reales del dominio** y la **línea exacta donde el dato se transforma o integra**.
   - `data/ops.js`: completar `quickstart` (`runCmd`, `testCmd`, `envVars`, `criticalFlows`), `invariants[]` y `blockNotes[blockId]` (`rules`, `debug: [{ symptom, where, fix }]`, `testCmd`).
   - `data/glossary.js`: 1 frase cotidiana para cada función/símbolo, archivo, columna BD y badge técnico.
   - `data/ui-preview*.js`: réplica fiel HTML+CSS con `data-flow`, `data-flow-enter`, `data-ui-preset`, `data-ui-toggle` y `UI_PREVIEW_REGIONS` (si no hay frontend: `enableUiPreview: false` o consola REST/CLI).
4. **Actualización incremental (`git diff`):** ante cambios en el repo, leé el diff y actualizá solo los bloques, flujos, contratos, `block-maps.js`, `block-traces.js`, `ops.js` y `history.js` impactados.

## Estrategia obligatoria para repos grandes (>10k líneas o >50 archivos)

**Prohibido leer todo el repositorio archivo por archivo.** Usá 3 pasadas rápidas:
1. **Escaneo estructural (sin abrir código masivo):** leé solo árbol de carpetas (2–3 niveles), archivo de build (`CMakeLists.txt`, `package.json`, `pom.xml`, `Cargo.toml`), punto de entrada (`main.*`, `Game.*`, `app.*`) y corré un `grep` rápido de rutas/endpoints, tablas/saves e `#include`/`import` entre carpetas.
2. **Regla 80/20 (solo archivos ancla):** en `data/block-files.js` listá únicamente las **3–5 piezas troncales** por subsistema (orquestadores, routers, loops, esquemas) y agrupá el resto (`src/physics/shapes/*`). En proyectos sin UI web (juegos C++, motores, CLIs) dejá `enableUiPreview: false`.
3. **Profundización por demanda:** entregá primero Nivel 1 + `Día 1` + los 5–8 flujos críticos; profundizá bloques puntuales solo cuando el usuario trabaje en ese módulo o mediante `git diff`.

## Verificación obligatoria antes de terminar

1. Todas las referencias (`blocks`, `connections`, `flows`, `edge-contracts`, `block-maps`, `block-traces`, `infra`, `UI_PREVIEW`, `UI_PREVIEW_REGIONS`, `OPS.quickstart.criticalFlows`, `OPS.blockNotes`) existen, sus rutas/líneas son reales en disco y coinciden en cantidad de pasos.
2. Ningún archivo supera las **200 líneas** y no hay emojis usados como iconos de UI.
