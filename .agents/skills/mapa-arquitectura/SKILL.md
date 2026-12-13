---
name: mapa-arquitectura
description: >-
  Use this skill when the user asks to create, adapt, update, or maintain the
  interactive single-screen natural-language architecture map (`mapa-arquitectura/`)
  for the current repository.
---

# Mapa de Arquitectura (1 Pantalla · Lenguaje Natural)

Esta skill guía al agente para adaptar la plantilla modular `mapa-arquitectura/` a **cualquier repositorio** (apps web, APIs, microservicios, automatizaciones con IA, pipelines, etc.) para que cualquier persona entienda el sistema de un vistazo por capas progresivas, sin archivos gigantes ni scroll.

## Principios irrenunciables

1. **Una sola pantalla fija (0 scroll, 0 zoom):** el Nivel 1 debe entrar completo en `100vh` sobre una grilla ordenada (`3×2`, `3×3`, `4×3` o máximo `5×3`) con entre **4 y 12 bloques**. Nunca pongas 30–50 archivos individuales en el diagrama principal.
2. **Capas progresivas bajo demanda:**
   - **Nivel 1 (`data/blocks.js` + `data/connections.js`):** esqueleto general del sistema con flechas sin cruces.
   - **Caminos seleccionables (`data/flows.js`):** elegís un endpoint/evento/job puntual, se iluminan solo sus bloques y flechas numeradas, y se muestra arriba un **ejemplo mini `Entrada → Salida` (`example`)** real.
   - **Flechas clickeables (`data/edge-contracts.js`):** al tocar cualquier flecha se inspecciona qué dato viaja (protocolo, operación/query, headers, request, response OK, manejo de errores y origen→destino en código), con sobrescrituras específicas por camino (`FLOW_EDGE_CONTRACTS`).
   - **Nivel 2 (`data/block-files.js`):** al tocar un bloque se ven sus archivos reales paso a paso y, en bloques de base de datos/almacenamiento, un resumen **`schema`** con tablas, columnas clave, relaciones y estados posibles.
3. **Lenguaje natural cotidiano:** títulos de bloques y etiquetas de flechas explican **qué hace y qué le pide** en español claro (ej. `"valida al cliente"`, `"reserva o libera stock"`), dejando contratos técnicos y rutas reales en los paneles bajo demanda.
4. **Cero archivos gigantes:** mantené cada archivo de `mapa-arquitectura/` por debajo de **200 líneas**. Si un archivo crece demasiado, dividilo por responsabilidad.
5. **100% portable sin servidor (`file://`):** sin bundlers, sin CDN externos ni `<script type="module">`. Usá siempre scripts clásicos compartiendo `window.MapaArq`.

## Procedimiento para adaptar a otro repositorio

1. **Inspeccionar el proyecto real:** identificá bloques principales, **todas las entradas/métodos relevantes** (endpoints, casos de error/compensación, jobs CLI/cron), **payloads/headers/errores reales** de cada salto entre componentes, y **tablas/entidades + máquinas de estado** en BD.
2. **Diseñar la grilla sin cruces:** ubicá los bloques en `(col, row)` de izquierda a derecha siguiendo el flujo natural de uso y dejando bloques conectados adyacentes siempre que sea posible.
3. **Editar únicamente `mapa-arquitectura/data/`:** no modifiques `index.html`, `css/` ni `js/` salvo que necesites un nuevo patrón visual. Consultá el contrato exacto en [references/schema.md](./references/schema.md):
   - `data/meta.js`: título, grilla, etiquetas del selector y flags (`enableFlows`, `enableInfraView`, `enableTour`, `enableHistory`).
   - `data/blocks.js`: bloques de Nivel 1 en `(col, row)`.
   - `data/block-files.js`: archivos internos (`app` e `infra`) + `schema` (`tables`, `relations`, `states`) en bloques BD/persistencia.
   - `data/connections.js`: flechas generales y su `route`.
   - `data/edge-contracts.js`: `EDGE_CONTRACTS` para todas las flechas (base y `extraEdges`) + `FLOW_EDGE_CONTRACTS` para contratos específicos según el camino activo.
   - `data/flows.js`: entradas seleccionables con `method`, `entry`, `example: { in, out }`, `nodes`, `edges`, `edgeLabels`, `extraEdges`/`hideEdges` y `steps`.
   - `data/tour.js`: recorrido guiado general (opcional si se navega solo por `flows.js`).
   - `data/infra.js`: vista secundaria en 3–4 pasos (configuración, build/tests, arranque en orden, puertos y aislamiento).
   - `data/history.js`: hitos de evolución (`created` y `edited`), o array vacío si no aplica.
4. **Mantener actualizado al evolucionar el repo:** cuando el proyecto sume endpoints, cambie payloads/errores, agregue tablas o reciba un fix arquitectónico, actualizá `data/` y agregá un hito en `data/history.js`.

## Verificación obligatoria antes de terminar

Antes de entregar cambios en `mapa-arquitectura/`, verificá:
1. Todos los `from`/`to` de `connections.js` y `flows.js` (`extraEdges`), todos los `nodes` de `flows.js` y `tour.js`, todas las claves de `block-files.js` y los `members`/`blockId` de `infra.js` existen en `blocks.js`.
2. Todos los `edges`/`hideEdges` de `tour.js` y `flows.js`, y todas las claves de `EDGE_CONTRACTS` y `FLOW_EDGE_CONTRACTS` existen en `connections.js` o en los `extraEdges` correspondientes.
3. No hay dos bloques compartiendo la misma celda `(col, row)`, y todas las celdas caen dentro de `1..gridCols` y `1..gridRows`.
4. Ningún archivo dentro de `mapa-arquitectura/` supera las **200 líneas** (consultá el comando rápido en [references/schema.md](./references/schema.md)).
