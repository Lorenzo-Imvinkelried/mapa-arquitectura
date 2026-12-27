# Instrucciones para agentes (`mapa-arquitectura/`)

Esta carpeta es un **workbench portable de ingeniería y aprendizaje visual** para entender cualquier repositorio (1 sola pantalla, mapa general + sub-mapa del mismo tamaño y grilla dentro de cada bloque con `←`/`→`, **Simulador modal estilo grafo** con dato completo estático → disparo lento → ida y vuelta, tira `ENTRA → HACE (Archivo:línea ↗) → SALE`, buscador `Ctrl+K`, vista `Día 1`, impacto, `Prompt IA`, links al IDE, simulador UI y tooltips).

Antes de crear, adaptar o actualizar este mapa para el repositorio actual:

1. Leé el procedimiento completo en [.agents/skills/mapa-arquitectura/SKILL.md](./.agents/skills/mapa-arquitectura/SKILL.md).
2. Consultá el contrato exacto de datos en [.agents/skills/mapa-arquitectura/references/schema.md](./.agents/skills/mapa-arquitectura/references/schema.md).
3. **Inspeccioná frontend, backend, contratos, BD, tests y trampas operativas** del proyecto real antes de escribir datos.
4. **Editá únicamente `data/`** (`meta.js`, `blocks.js`, `block-files.js`, `block-maps.js`, `block-traces.js`, `connections.js`, `edge-contracts.js`, `flows.js`, `tour.js`, `infra.js`, `history.js`, `ui-preview-css.js`, `ui-preview-html.js`, `ui-preview.js`, `glossary.js`, `ops.js`), manteniendo `index.html`, `css/` y `js/` genéricos.
5. **Reglas de oro para que un aprendiz visual entienda CUALQUIER repo al verlo (sin adivinar):**
   - **PROHIBIDO hablar en abstracto o con relleno:** nunca escribas *"gestiona"*, *"orquesta"*, *"procesa"*, *"integra la respuesta y sigue"* ni *"continúa el flujo"*. Escribí **LITERALMENTE qué hace el código** en español cotidiano (ej. *"se conecta a la tabla `pedidos` y saca las filas"*, *"multiplica `cantidad × precio` para sumar el total"*, *"NO toca BD: hace GET HTTP a `:8080` y devuelve `true`/`false`"*, *"resta 2 unidades al stock en la tabla `productos`"*).
   - **Rol y frontera explícita en cada pieza (`data/block-files.js`):** dejá siempre inequívoco **qué entra, qué hace y con quién habla** (distinguir cliente HTTP externo que no toca BD, mapper JSON ↔ entidad, repositorio que consulta la BD).
   - **`app` = solo tiempo de ejecución, `infra` = setup/migraciones/tests:** en bloques BD, `app` lista repositorio/queries → entidades/modelos → enums; las migraciones SQL (Flyway/Prisma/Alembic), seeds y scripts de creación van en `infra`.
   - **Líneas honestas y sin engaños (`data/block-files.js` + `repoPath` en `data/meta.js`):** usá rutas relativas reales (sin espacios, `+`, `·` ni `*`). En tarjetas de clases multi-método, apuntá `line` a la **declaración de clase/interfaz** listando sus operaciones principales `(fn1, fn2, ...)` — nunca a un helper aislado que haga creer que solo entra ahí; usá `uiLabel` fieles a la UI real.
   - **Sub-mapa + trazas de datos completas (`data/block-maps.js` + `data/block-traces.js`):**
     - Definí la topología interna sin cruces (`cols`, `rows`, `pos`, `links`) en `block-maps.js` (el motor la centra automáticamente en la misma grilla del Mapa General para conservar el tamaño exacto de tarjetas).
     - Completá `BLOCK_TRACES` y `FLOW_STEP_TRACES` con **datos completos y concretos** `{ in, op, at, line, out }` (sin abreviar de más): indicá qué tipo/formato entra, qué campo se agrega o transforma en la **línea exacta `line`** verificada en código, y qué dato sale (alimenta `ENTRA → HACE → SALE` y el Simulador en 2 tiempos *leer estático → disparar ida y vuelta*).
   - **Caminos y contratos (`data/flows.js`, `data/edge-contracts.js`):** endpoints/jobs con ejemplo `Entrada → Salida`, pasos, `edgeLabels` numerados (`1 ·`, `2 ·`...) y contratos `request/response/errors`.
   - **Guía "Día 1" e invariantes (`data/ops.js`):** comandos de arranque/tests, variables `.env`, los 3 flujos críticos, reglas que no se pueden romper y tabla *"Si falla X → mirá Y"* por bloque.
   - **Clon UI (`data/ui-preview*.js`) + Glosario (`data/glossary.js`):** réplica fiel con `UI_PREVIEW_REGIONS` y definiciones de 1 frase para cada símbolo, columna y término.
6. **Repos grandes y actualización incremental:** en proyectos >10k líneas NO leas todos los archivos (seguí la estrategia de 3 pasadas y regla 80/20 de `SKILL.md`); al refrescar tras cambios, revisá `git diff` y actualizá solo lo impactado + `data/history.js`.
7. Mantené **todos los archivos ≤ 200 líneas**, 100% compatibles con `file://` y estética **anti-slop** (sin emojis como iconos, bordes 1px, sin glows decorativos).
