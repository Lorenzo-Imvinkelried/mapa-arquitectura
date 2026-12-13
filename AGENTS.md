# Instrucciones para agentes (`mapa-arquitectura/`)

Esta carpeta es una **plantilla portable** de mapa interactivo de arquitectura (1 sola pantalla sin scroll, 2 niveles de detalle, selector de caminos por entrada, flechas clickeables con contratos de datos y lenguaje natural).

Antes de crear, adaptar o actualizar este mapa para el repositorio actual:

1. Leé el procedimiento completo en [.agents/skills/mapa-arquitectura/SKILL.md](./.agents/skills/mapa-arquitectura/SKILL.md).
2. Consultá el contrato exacto de datos en [.agents/skills/mapa-arquitectura/references/schema.md](./.agents/skills/mapa-arquitectura/references/schema.md).
3. **Editá únicamente `data/`** (`meta.js`, `blocks.js`, `block-files.js`, `connections.js`, `edge-contracts.js`, `flows.js`, `tour.js`, `infra.js`, `history.js`), manteniendo `index.html`, `css/` y `js/` genéricos.
4. **Completá siempre las 3 capas de detalle real:**
   - **Caminos seleccionables (`data/flows.js`):** cada endpoint API, evento, acción UI o job Batch/CLI con su recorrido y un **ejemplo mini `Entrada → Salida` (`example`)** que muestre cómo se transforma el dato.
   - **Contratos en flechas (`data/edge-contracts.js`):** qué viaja exactamente en cada flecha (`protocol`, `endpoint`, `headers`, `request`, `response`, `errors` y `sender → receiver` en código) más sobrescrituras por camino en `FLOW_EDGE_CONTRACTS`.
   - **Esquema de datos en bloques BD (`schema` en `data/block-files.js`):** tablas, columnas clave, relaciones (`1 ──< N`) y ciclo de estados para entender la persistencia sin abrir archivos SQL.
5. Mantené todos los archivos por debajo de **200 líneas** y 100% compatibles con apertura directa `file://` (sin servidor ni ES modules).
