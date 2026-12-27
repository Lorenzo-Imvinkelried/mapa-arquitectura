# Instrucciones para agentes (`mapa-arquitectura/`)

Esta carpeta es un **workbench portable de ingeniería y arquitectura** (1 sola pantalla, mapa general + sub-mapa a pantalla completa dentro de cada bloque con `←`/`→`, **Simulador modal estilo grafo** que dispara paquetes JSON con `→`/`Espacio`, tira visual `ENTRA → HACE (Archivo:línea ↗) → SALE`, buscador `Ctrl+K`, vista `Día 1`, análisis de impacto "¿qué rompo?", generador `Prompt IA`, links directos al IDE, simulador UI y tooltips).

Antes de crear, adaptar o actualizar este mapa para el repositorio actual:

1. Leé el procedimiento completo en [.agents/skills/mapa-arquitectura/SKILL.md](./.agents/skills/mapa-arquitectura/SKILL.md).
2. Consultá el contrato exacto de datos en [.agents/skills/mapa-arquitectura/references/schema.md](./.agents/skills/mapa-arquitectura/references/schema.md).
3. **Inspeccioná frontend, backend, contratos, BD, tests y trampas operativas** del proyecto real antes de escribir datos.
4. **Editá únicamente `data/`** (`meta.js`, `blocks.js`, `block-files.js`, `block-maps.js`, `block-traces.js`, `connections.js`, `edge-contracts.js`, `flows.js`, `tour.js`, `infra.js`, `history.js`, `ui-preview-css.js`, `ui-preview-html.js`, `ui-preview.js`, `glossary.js`, `ops.js`), manteniendo `index.html`, `css/` y `js/` genéricos.
5. **Completá siempre las capas de utilidad diaria y aprendizaje visual:**
   - **Caminos y contratos (`data/flows.js`, `data/edge-contracts.js`):** endpoints/jobs con ejemplo `Entrada → Salida`, pasos y contratos `request/response/errors`.
   - **Sub-bloques con líneas reales y esquema BD (`data/block-files.js` + `repoPath` en `data/meta.js`):**
     - Usá rutas relativas reales (sin espacios, `+`, `·` ni `*`) con `line` para abrir directo en Antigravity IDE, Antigravity, VS Code, Cursor o Windsurf.
     - **`app` = solo tiempo de ejecución, `infra` = setup/migraciones/tests:** en bloques BD, `app` lista repositorio/queries → entidades/modelos → enums; las migraciones SQL (Flyway/Prisma/Alembic), seeds y scripts de creación van en `infra`.
     - **No saltes a un método aislado en clases multi-método:** en la tarjeta apuntá `line` a la **declaración de clase/interfaz** y listá sus operaciones principales `(fn1, fn2, ...)` para que nunca parezca que el bloque solo entra a un helper suelto; usá `uiLabel` honestos con lo que muestra la UI.
   - **Mapa interno y flujo de datos visual (`data/block-maps.js` + `data/block-traces.js`):**
     - Definí la topología interna sin cruces (`cols`, `rows`, `pos`, `links`) de cada bloque en `block-maps.js` para que al entrar se vea como otro mapa general a pantalla completa.
     - Completá `BLOCK_TRACES` (y `FLOW_STEP_TRACES` para los flujos críticos) con datos concretos `{ in, op, at, line, out }` apuntando `line` a la **línea exacta de mutación/integración** verificada en el código real.
   - **Guía de supervivencia "Día 1" e invariantes (`data/ops.js`):** comandos de arranque/tests, variables `.env`, los 3 flujos críticos, reglas que no se pueden romper y tabla *"Si falla X → mirá Y"* por bloque (alimenta `Día 1`, `Ctrl+K`, Impacto y el generador `Prompt IA`).
   - **Clon UI interactivo (`data/ui-preview*.js`) + Glosario (`data/glossary.js`):** réplica fiel con mapa de colores `UI_PREVIEW_REGIONS` y definiciones de 1 frase para tooltips (~360 ms).
6. **Repos grandes y actualización incremental:** en proyectos >10k líneas NO leas todos los archivos (seguí la estrategia de 3 pasadas y regla 80/20 de `SKILL.md`); al refrescar el mapa tras cambios, revisá `git diff` y actualizá solo lo impactado + `data/history.js`.
7. Mantené **todos los archivos ≤ 200 líneas**, 100% compatibles con `file://` y estética **anti-slop** (sin emojis como iconos, bordes 1px, sin glows decorativos).
