# Instrucciones para agentes (`mapa-arquitectura/`)

Esta carpeta es un **workbench portable de ingeniería y arquitectura** (1 sola pantalla, buscador `Ctrl+K`, vista `Día 1`, análisis de impacto "¿qué rompo?", generador de contexto quirúrgico para IA, links directos al IDE, zoom en sub-bloques, simulador híbrido de UI y tooltips).

Antes de crear, adaptar o actualizar este mapa para el repositorio actual:

1. Leé el procedimiento completo en [.agents/skills/mapa-arquitectura/SKILL.md](./.agents/skills/mapa-arquitectura/SKILL.md).
2. Consultá el contrato exacto de datos en [.agents/skills/mapa-arquitectura/references/schema.md](./.agents/skills/mapa-arquitectura/references/schema.md).
3. **Inspeccioná frontend, backend, contratos, BD, tests y trampas operativas** del proyecto real antes de escribir datos.
4. **Editá únicamente `data/`** (`meta.js`, `blocks.js`, `block-files.js`, `connections.js`, `edge-contracts.js`, `flows.js`, `tour.js`, `infra.js`, `history.js`, `ui-preview-css.js`, `ui-preview-html.js`, `ui-preview.js`, `glossary.js`, `ops.js`), manteniendo `index.html`, `css/` y `js/` genéricos.
5. **Completá siempre las capas de utilidad diaria:**
   - **Caminos y contratos (`data/flows.js`, `data/edge-contracts.js`):** endpoints/jobs con ejemplo `Entrada → Salida`, pasos y contratos `request/response/errors`.
   - **Sub-bloques con líneas reales y esquema BD (`data/block-files.js` + `repoPath` en `data/meta.js`):** incluí `line` en cada pieza para abrir archivos directo en Antigravity IDE, Antigravity, VS Code, Cursor o Windsurf.
   - **Guía de supervivencia "Día 1" e invariantes (`data/ops.js`):** comandos de arranque/tests, variables `.env`, los 3 flujos críticos, reglas que no se pueden romper y tabla *"Si falla X → mirá Y"* por bloque (alimenta `Día 1`, `Ctrl+K`, Impacto y el generador `Prompt IA`).
   - **Clon UI interactivo (`data/ui-preview*.js`) + Glosario (`data/glossary.js`):** réplica fiel con mapa de colores `UI_PREVIEW_REGIONS` y definiciones de 1 frase para tooltips (~360 ms).
6. **Repos grandes y actualización incremental:** en proyectos >10k líneas NO leas todos los archivos (seguí la estrategia de 3 pasadas y regla 80/20 de `SKILL.md`); al refrescar el mapa tras cambios, revisá `git diff` y actualizá solo lo impactado + `data/history.js`.
7. Mantené **todos los archivos ≤ 200 líneas**, 100% compatibles con `file://` y estética **anti-slop** (sin emojis como iconos, bordes 1px, sin glows decorativos).
