# Instrucciones para agentes (`mapa-arquitectura/`)

Esta carpeta es una **plantilla portable** de mapa interactivo de arquitectura (1 sola pantalla sin scroll, 2 niveles de detalle, selector de caminos por entrada, flechas clickeables con contratos de datos, simulador visual híbrido de la UI real y lenguaje natural).

Antes de crear, adaptar o actualizar este mapa para el repositorio actual:

1. Leé el procedimiento completo en [.agents/skills/mapa-arquitectura/SKILL.md](./.agents/skills/mapa-arquitectura/SKILL.md).
2. Consultá el contrato exacto de datos en [.agents/skills/mapa-arquitectura/references/schema.md](./.agents/skills/mapa-arquitectura/references/schema.md).
3. **Inspeccioná tanto el frontend como el backend, contratos y BD** del proyecto real antes de escribir datos.
4. **Editá únicamente `data/`** (`meta.js`, `blocks.js`, `block-files.js`, `connections.js`, `edge-contracts.js`, `flows.js`, `tour.js`, `infra.js`, `history.js`, `ui-preview-css.js`, `ui-preview-html.js`, `ui-preview.js`, `glossary.js`), manteniendo `index.html`, `css/` y `js/` genéricos.
5. **Completá siempre las 5 capas de detalle real:**
   - **Caminos seleccionables (`data/flows.js`):** cada endpoint API, evento, acción UI o job Batch/CLI con su recorrido, pasos (`steps`) y ejemplo `Entrada → Salida` (`example`).
   - **Contratos en flechas (`data/edge-contracts.js`):** qué viaja exactamente en cada flecha (`protocol`, `endpoint`, `headers`, `request`, `response`, `errors`, `sender → receiver`) más sobrescrituras en `FLOW_EDGE_CONTRACTS`.
   - **Esquema de datos en bloques BD (`schema` en `data/block-files.js`):** tablas, columnas clave, relaciones (`1 ──< N`) y ciclo de estados.
   - **Clon visual interactivo de la UI real (`data/ui-preview-css.js`, `data/ui-preview-html.js`, `data/ui-preview.js`):** réplica visual fiel del frontend (paleta, tipografía, layout y todos sus controles activos con `data-flow`, `data-flow-enter`, `data-ui-preset`, `data-ui-toggle`), más el **mapa de colores UI ↔ Bloques (`UI_PREVIEW_REGIONS` / `blockRegions`)** para marcar cada sección con el color exacto de su bloque en `blocks.js`. Si el repo no tiene frontend, configurá `enableUiPreview: false` en `data/meta.js` (o armá una consola visual REST/CLI equivalente).
   - **Glosario de tooltips al dejar el cursor (`data/glossary.js`):** diccionario `{ 'termino': 'explicación en 1 frase cotidiana' }` cubriendo cada función/símbolo de `block-files.js`, archivos clave, tablas/columnas BD y badges técnicos; el motor (`js/tooltips.js`) muestra automáticamente el tooltip tras ~360 ms de hover.
6. Mantené **todos los archivos por debajo de 200 líneas**, 100% compatibles con apertura directa `file://` (sin servidor ni ES modules) y respetando la estética técnica limpia (**anti-slop**: sin emojis como iconos de UI, sin sombras/glows decorativos, escala neutra única + 1 acento funcional y copy específico del dominio).
