---
name: mapa-arquitectura
description: >-
  Use this skill when the user asks to create, adapt, update, or maintain the
  portable engineering workbench and architecture map (`mapa-arquitectura/`)
  for the current repository.
---

# Mapa de Arquitectura v2 (Workbench de Ingeniería y Aprendizaje Visual)

Esta skill guía al agente para adaptar `mapa-arquitectura/` a **cualquier repositorio** (backend, frontend, CLI, juego, librería, microservicios) y convertirlo en una herramienta real de aprendizaje visual y trabajo diario: onboarding Día 1, mapa general + sub-mapas del mismo tamaño, Simulador estilo grafo con ida/vuelta en 2 tiempos, análisis de impacto, buscador `Ctrl+K`, generador `Prompt IA` y salto directo al IDE.

## Principios irrenunciables

1. **Misma forma y 0 scroll en ambos niveles:** Nivel 1 en grilla fija (`3×2` a `5×3`, **4–12 bloques**). Al tocar un bloque, Nivel 2 reutiliza la misma barra superior (`← Mapa general › Bloque`) y centra sus piezas sobre la **misma grilla fija** para que las tarjetas tengan exactamente el mismo tamaño y forma que el Mapa General, sin barras extra ni scroll.
2. **Aprendizaje visual sin suposiciones:**
   - **Simulador modal estilo grafo (`Simulador`):** nodos vectoriales (PC, servidores, BD, filtros, routers, CPU, repos, tablas) en 2 tiempos por paso: 1er `→` muestra el **dato completo estático** para leerlo; 2do `→` lo **dispara lentamente (`1.8 s`)** por la arista (3er `→` acelera); recorre **ida (azul) y vuelta (verde)** en orden real de pila DFS.
   - **Tira `ENTRA → HACE (Archivo:línea ↗) → SALE` (`data/block-traces.js`):** prohibido el texto abstracto (*"gestiona"*, *"orquesta"*, *"integra la respuesta y sigue"*). Contá **literalmente qué hace el código** (*"se conecta a la tabla X y saca los datos"*, *"convierte el JSON en objeto Pedido"*, *"NO toca BD: hace GET HTTP a :8080"*, *"resta 2 del stock"*), incluyendo `retOp` para explicar literalmente qué hace el llamador con la respuesta.
   - **Buscador (`Ctrl+K`), Día 1 (`data/ops.js`), Impacto y Prompt IA:** búsqueda instantánea, comandos copiables, invariantes, debugging *"si falla X → mirá Y"* y brief Markdown listo para pegar en un agente.
   - **Nivel 2 + IDE + Glosario (`data/glossary.js`) + Clon UI (`data/ui-preview*.js`):** links clickeables al IDE (`antigravity-ide://`/`vscode://`/`cursor://`), tooltips (~360 ms) y simulador UI con mapa de colores.
3. **Estética técnica anti-slop:** español concreto del dominio, **sin emojis como iconos de UI**, escala neutra única + 1 acento funcional, bordes 1px sin glows decorativos y `tabular-nums`.
4. **Cero archivos gigantes y 100% `file://`:** **todos los archivos ≤ 200 líneas**, scripts clásicos sobre `window.MapaArq`, sin servidor ni CDN.

## Procedimiento para adaptar a otro repositorio

1. **Inspeccionar el proyecto completo:** frontend (estilos/rutas/controles), backend (endpoints, contratos, mappers, clientes externos, errores), BD (tablas/estados), tests, `.env`/flags y trampas conocidas.
2. **Diseñar la grilla sin cruces:** ubicá bloques en `(col, row)` de izquierda a derecha siguiendo el flujo natural de uso.
3. **Editar únicamente `mapa-arquitectura/data/`** siguiendo [references/schema.md](./references/schema.md):
   - `data/meta.js`: incluir `repoPath` (ruta absoluta con `/` en uso local; `''` si es plantilla portable) y flags (`enableDay1`, `enableUiPreview`, `enableFlows`, `enableInfraView`, `enableTour`, `enableHistory`).
   - `data/blocks.js`, `data/connections.js`, `data/edge-contracts.js`, `data/flows.js` (con `edgeLabels` numerados `1 ·`, `2 ·`... para el orden de disparo del Simulador), `data/tour.js`, `data/infra.js`, `data/history.js`.
   - `data/block-files.js`: rutas relativas reales `file: 'ruta/archivo.ext (fn1, fn2)'` + `line: N` real. **Reglas de claridad obligatorias:**
     - `app` muestra **solo tiempo de ejecución** (en BD: repositorios/queries → entidades/modelos → estados; migraciones SQL/seeds van en `infra`).
     - En clases multi-método, apuntar `line` a la **declaración de clase/interfaz** listando sus operaciones principales (nunca a un helper suelto).
     - En `desc`, dejar inequívoco el rol y la frontera (ej. *"llama por HTTP a otro servicio — NO toca BD"*, *"traduce JSON ↔ entidad"*, *"ejecuta SQL sobre la BD"*).
   - `data/block-maps.js`: topología interna sin cruces (`cols`, `rows`, `pos`, `links`); el motor la centra automáticamente sobre `META.gridCols × META.gridRows`.
   - `data/block-traces.js`: trazas completas `BLOCK_TRACES[blockId][tab][idx]` y `FLOW_STEP_TRACES[flowId][stepIdx]` con `{ in, op, at, line, out }` usando **datos reales sin recortar** y la **línea exacta verificada** donde el dato muta o se integra.
   - `data/ops.js`, `data/glossary.js` (1 frase por cada símbolo/término/columna) y `data/ui-preview*.js` (`enableUiPreview: false` si no aplica UI).
4. **Actualización incremental (`git diff`):** ante cambios en el repo, leé el diff y actualizá solo los archivos de `data/` impactados + `data/history.js`.

## Estrategia obligatoria para repos grandes (>10k líneas o >50 archivos)

**Prohibido leer todo el repositorio archivo por archivo.** Usá 3 pasadas rápidas:
1. **Escaneo estructural:** árbol de carpetas (2–3 niveles), build (`CMakeLists.txt`, `package.json`, `pom.xml`, `Cargo.toml`), punto de entrada y `grep` rápido de rutas/endpoints, tablas/saves e `#include`/`import`.
2. **Regla 80/20 (archivos ancla):** en `data/block-files.js` listá las **3–5 piezas troncales** por subsistema y agrupá el resto; en proyectos sin UI web dejá `enableUiPreview: false`.
3. **Profundización por demanda:** entregá primero Nivel 1 + `Día 1` + 5–8 flujos críticos con trazas y profundizá módulos puntuales al trabajar sobre ellos.

## Verificación obligatoria antes de terminar

1. Todas las referencias (`blocks`, `connections`, `flows`, `edge-contracts`, `block-maps`, `block-traces`, `infra`, `UI_PREVIEW`, `UI_PREVIEW_REGIONS`, `OPS`) existen, sus rutas/líneas son reales en disco y coinciden en cantidad de pasos.
2. Ningún archivo supera las **200 líneas**, sin mojibake UTF-8 y sin emojis usados como iconos de UI.
