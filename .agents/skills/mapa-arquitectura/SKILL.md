---
name: mapa-arquitectura
description: >-
  Use this skill when the user asks to create, adapt, update, or maintain the
  interactive single-screen natural-language architecture map (`mapa-arquitectura/`)
  with its hybrid interactive UI clone for the current repository.
---

# Mapa de Arquitectura (1 Pantalla · UI Real Híbrida · Lenguaje Natural)

Esta skill guía al agente para adaptar la plantilla modular `mapa-arquitectura/` a **cualquier repositorio** (apps web, APIs, microservicios, automatizaciones con IA, pipelines, etc.) para que cualquier persona entienda el sistema desde la interfaz real hasta la base de datos sin scroll ni servidores.

## Principios irrenunciables

1. **Una sola pantalla fija (0 scroll, 0 zoom):** el Nivel 1 entra completo en `100vh` sobre una grilla ordenada (`3×2`, `3×3`, `4×3` o máximo `5×3`) con entre **4 y 12 bloques**.
2. **4 capas progresivas bajo demanda:**
   - **Nivel 1 (`data/blocks.js` + `data/connections.js`):** esqueleto general sin cruces.
   - **Caminos seleccionables (`data/flows.js`):** al elegir un endpoint/acción se iluminan sus bloques y flechas numeradas, con un ejemplo mini `Entrada → Salida` y recorrido paso a paso (`steps`).
   - **Flechas clickeables (`data/edge-contracts.js`):** contrato exacto de cada salto (`protocol`, `endpoint`, `headers`, `request`, `response`, `errors`, `sender → receiver`) + `FLOW_EDGE_CONTRACTS`.
   - **Nivel 2 visual (`data/block-files.js`), Glosario (`data/glossary.js`) y Clon UI (`data/ui-preview*.js`):** al tocar un bloque se abre un **zoom interno con sub-bloques visuales** mostrando archivo, chips de funciones, tablas BD y vecinos clickeables; al dejar el cursor ~360 ms sobre cualquier función, archivo, columna BD o badge técnico aparece un **tooltip explicativo en español claro** desde `data/glossary.js`. Además, la **réplica visual fiel de la UI real** corre aislada en `<iframe srcdoc>` y se acopla en vista dividida sincronizada paso a paso al disparar acciones (`data-flow`).
3. **Lenguaje natural cotidiano y estética técnica (anti-slop):** títulos y flechas en español concreto del dominio (cero frases genéricas), **sin emojis usados como iconos de interfaz**, escala neutra única (`neutral`) + 1 acento funcional, bordes hairline de 1px sin sombras/glows decorativos y `tabular-nums` en cifras.
4. **Cero archivos gigantes:** cada archivo dentro de `mapa-arquitectura/` debe tener **≤ 200 líneas**.
5. **100% portable sin servidor (`file://`):** sin bundlers, sin CDN externos ni `<script type="module">`. Usá siempre scripts clásicos sobre `window.MapaArq`.

## Procedimiento para adaptar a otro repositorio

1. **Inspeccionar el proyecto completo (frontend + backend + persistencia):**
   - Leé los componentes, rutas y estilos reales del frontend (CSS/Tailwind/tokens, paleta, tipografía, layout, botones, formularios).
   - Identificá endpoints, eventos, jobs CLI, payloads/headers/errores reales y tablas/estados de BD.
2. **Diseñar la grilla sin cruces:** ubicá bloques en `(col, row)` de izquierda a derecha siguiendo el flujo natural de uso.
3. **Editar únicamente `mapa-arquitectura/data/`** siguiendo [references/schema.md](./references/schema.md):
   - `data/meta.js`: título, grilla, etiquetas y flags (`enableFlows`, `enableUiPreview`, `enableInfraView`, `enableTour`, `enableHistory`).
   - `data/blocks.js`, `data/block-files.js`, `data/connections.js`, `data/edge-contracts.js`, `data/flows.js`, `data/tour.js`, `data/infra.js`, `data/history.js`.
   - **Glosario interactivo (`data/glossary.js`):** explicá en 1 frase cotidiana cada función/símbolo que aparezca en los sub-bloques de `block-files.js`, los archivos principales, columnas/tablas BD y badges técnicos, para que el usuario entienda cualquier pieza al dejar el mouse encima (~360 ms).
   - **Clon visual de la UI real (`data/ui-preview-css.js`, `data/ui-preview-html.js`, `data/ui-preview.js`):**
     - Extraé los colores, fuentes y layout reales del frontend a HTML+CSS puro autocontenido (sin React/Vue/Tailwind externos).
     - En apps grandes con muchas pantallas, cloná la pantalla principal (o 2–3 vistas clave usando `screens[]`) donde viven los flujos principales.
     - Etiquetá **todos** los controles reales que funcionan en la app con `data-flow="<flowId>"`, `data-flow-enter="<flowId>"` (inputs), `data-ui-preset="..."` (pestañas/modos) o `data-ui-toggle="#id"` (paneles desplegables), para que ningún botón quede "muerto".
     - Definí `window.MapaArq.UI_PREVIEW_REGIONS` (o `UI_PREVIEW.blockRegions`) asociando cada sección de la UI con su `blockId` (y `extraBlocks`) de `blocks.js`: el motor colorea automáticamente cada zona con el color exacto del bloque, muestra la leyenda superior y sincroniza hover/clic en ambos sentidos.
     - En `flowStates[flowId].steps`, alineá **1 a 1** la cantidad de pasos con `data/flows.js`: paso inicial resaltando el botón/input tocado (`zones`), pasos intermedios mostrando carga/proceso, paso final pintando la respuesta real en el DOM (`patches`).
     - **Repos sin frontend (solo API/CLI):** poné `enableUiPreview: false` en `data/meta.js` (y `window.MapaArq.UI_PREVIEW = null`), o armá un simulador visual tipo consola/Swagger para disparar los endpoints.
4. **Mantener actualizado:** cada cambio en UI, endpoints, contratos o tablas se refleja en `data/` + un hito en `data/history.js`.

## Verificación obligatoria antes de terminar

1. Todos los `from`/`to`, `nodes`, claves de `block-files.js`, `members`/`blockId` de `infra.js` y `UI_PREVIEW.blockId` existen en `blocks.js`.
2. Todos los `edges`/`hideEdges` y claves de `EDGE_CONTRACTS`/`FLOW_EDGE_CONTRACTS` existen en `connections.js` o `extraEdges`.
3. Todos los `data-flow`/`data-flow-enter` del clon HTML y todas las claves de `UI_PREVIEW.flowStates` existen en `flows.js`, todos los `blockId`/`extraBlocks` de `UI_PREVIEW_REGIONS` existen en `blocks.js`, y `flowStates[id].steps.length` coincide con `flow.steps.length`.
4. No hay bloques superpuestos en `(col, row)` y **ningún archivo supera las 200 líneas**.
