window.MapaArq = window.MapaArq || {};

/**
 * Nivel 2 visual: al tocar un bloque lo abre en sub-bloques claros con nombre de archivo,
 * símbolos/funciones clave, tablas BD (si aplica) y entradas/salidas clickeables.
 */
(function (ns) {
  const zoomEl = document.getElementById('block-zoom');

  function parseFileInfo(raw) {
    const text = String(raw || '').trim();
    const m = text.match(/^([^(]+?)\s*\(([^)]+)\)\s*$/);
    if (!m) return { fileName: text || 'archivo', symbols: [] };
    const syms = m[2]
      .split(/\s*(?:,|→|\+)\s*/)
      .map((s) => s.trim())
      .filter(Boolean);
    return { fileName: m[1].trim(), symbols: syms };
  }

  function cleanTitle(title) {
    return String(title || '').replace(/^\d+\.\s*/, '');
  }

  function renderSubCardHtml(item, idx, isApp, total) {
    const parsed = parseFileInfo(item.file);
    const syms = Array.isArray(item.symbols) ? item.symbols : parsed.symbols;
    const hasNext = isApp && typeof total === 'number' && idx < total - 1;
    const stepTag = isApp ? `#${idx + 1}${hasNext ? ' →' : ''}` : 'Infra';
    const symsHtml = syms.length
      ? `<div class="sb-syms">${syms.map((s) => `<span class="sb-sym">${ns.escapeHtml(s)}</span>`).join('')}</div>`
      : '';
    return `
      <article class="sb-card">
        <div class="sb-top">
          <span class="sb-step">${ns.escapeHtml(stepTag)}</span>
          <span class="sb-file" title="${ns.escapeHtml(item.file || '')}">📄 ${ns.escapeHtml(parsed.fileName)}</span>
        </div>
        <div class="sb-title">${ns.escapeHtml(cleanTitle(item.title))}</div>
        ${symsHtml}
        <div class="sb-desc">${ns.escapeHtml(item.desc || '')}</div>
      </article>
    `;
  }

  function renderZoomSchemaHtml(schema) {
    if (!schema) return '';
    const tables = (schema.tables || []).map((t) => {
      const cols = String(t.cols || '').split('·').map((c) => c.trim()).filter(Boolean);
      return `
        <div class="bz-table">
          <strong>🗄 ${ns.escapeHtml(t.name)}</strong>
          <div class="bz-table-cols">${cols.map((c) => `<span class="bz-col-pill">${ns.escapeHtml(c)}</span>`).join('')}</div>
        </div>`;
    }).join('');
    const rels = (schema.relations || []).map((r) => `<span class="bz-meta-pill">↳ ${ns.escapeHtml(r)}</span>`).join('');
    const states = (schema.states || []).map((s) => `<span class="bz-meta-pill">${ns.escapeHtml(s.label)}: ${ns.escapeHtml(s.flow)}</span>`).join('');
    return `
      <div>
        <div class="bz-sec-head"><span>Tablas y relaciones en base de datos</span></div>
        <div class="bz-schema-grid">${tables}</div>
        ${(rels || states) ? `<div class="bz-meta-list">${rels}${states}</div>` : ''}
      </div>`;
  }

  function renderNeighborsHtml(edges, dir) {
    if (!edges.length) return '<span class="bz-empty">Sin conexiones directas</span>';
    return edges.map((e) => {
      const other = ns.getBlock(dir === 'in' ? e.from : e.to);
      if (!other) return '';
      return `
        <button type="button" class="bz-neighbor" data-bz-jump="${ns.escapeHtml(other.id)}" style="--nb-c:${ns.escapeHtml(other.color || '#64748b')}">
          <strong>${ns.escapeHtml(other.title)}</strong>
          <span>${dir === 'in' ? '→ ' : '↳ '}${ns.escapeHtml(e.label)}</span>
        </button>`;
    }).join('');
  }

  function isZoomActive() {
    return Boolean(
      ns.state.view === 'live' &&
      ns.state.selectedId &&
      !ns.state.selectedEdgeId &&
      ns.state.blockViewMode === 'zoom' &&
      ns.getBlock(ns.state.selectedId)
    );
  }

  function renderBlockZoom() {
    if (!zoomEl) return false;
    const active = isZoomActive();
    zoomEl.classList.toggle('hidden', !active);
    if (!active) return false;

    const block = ns.getBlock(ns.state.selectedId);
    const meta = ns.META || {};
    const allFiles = ns.getBlockFiles(block.id);
    const activeTab = ns.state.drawerTab;
    const files = activeTab === 'infra' ? allFiles.infra : allFiles.app;

    const conns = ns.getVisibleConnections ? ns.getVisibleConnections() : (ns.CONNECTIONS || []);
    const incoming = conns.filter((e) => e.to === block.id);
    const outgoing = conns.filter((e) => e.from === block.id);
    const uiCfg = ns.getUiPreviewConfig ? ns.getUiPreviewConfig() : null;
    const appLabel = meta.drawerAppTabLabel || 'Cómo trabaja adentro';
    const infraLabel = meta.drawerInfraTabLabel || 'Empaquetado / Infra';

    zoomEl.style.setProperty('--svc-color', block.color || '#2563eb');
    zoomEl.innerHTML = `
      <div class="bz-head">
        <div class="bz-head-left">
          <button type="button" id="bz-back" class="bz-back-btn" title="Volver al mapa general (Esc)">← Mapa</button>
          <div class="bz-title-wrap">
            <div class="bz-title-row">
              <span class="drawer-badge">${ns.escapeHtml(block.badge)}</span>
              <h2>${ns.escapeHtml(block.title)}</h2>
            </div>
            <p class="bz-summary">${ns.escapeHtml(block.summary)}</p>
          </div>
        </div>
        <div class="bz-head-right">
          ${uiCfg && uiCfg.blockId === block.id ? '<button type="button" id="bz-open-ui" class="bz-ui-btn">🖥 Abrir interfaz real</button>' : ''}
          <div class="bz-tabs">
            <button type="button" class="${activeTab === 'app' ? 'active' : ''}" data-bz-tab="app">${ns.escapeHtml(appLabel)} (${allFiles.app.length})</button>
            <button type="button" class="${activeTab === 'infra' ? 'active' : ''}" data-bz-tab="infra">${ns.escapeHtml(infraLabel)} (${allFiles.infra.length})</button>
          </div>
          <button type="button" id="bz-to-drawer" class="bz-mode-btn" title="Ver este bloque como panel al costado del mapa">◫ Panel lateral</button>
        </div>
      </div>

      <div class="bz-board">
        <div class="bz-col in">
          <div class="bz-col-title">← Quién lo llama (${incoming.length})</div>
          ${renderNeighborsHtml(incoming, 'in')}
        </div>

        <div class="bz-core">
          <div class="bz-sec-head">
            <span>Sub-bloques internos (${files.length}) · archivo y responsabilidades</span>
            <span>${ns.escapeHtml(block.foot || '')}</span>
          </div>
          <div class="bz-subflow">
            ${files.map((item, i) => renderSubCardHtml(item, i, activeTab === 'app', files.length)).join('')}
          </div>
          ${activeTab === 'app' ? renderZoomSchemaHtml(allFiles.schema) : ''}
        </div>

        <div class="bz-col out">
          <div class="bz-col-title">A quién llama (${outgoing.length}) →</div>
          ${renderNeighborsHtml(outgoing, 'out')}
        </div>
      </div>
    `;

    document.getElementById('bz-back').addEventListener('click', () => { ns.state.selectedId = null; ns.renderApp(); });
    document.getElementById('bz-to-drawer').addEventListener('click', () => { ns.state.blockViewMode = 'drawer'; ns.renderApp(); });
    const uiBtn = document.getElementById('bz-open-ui');
    if (uiBtn && ns.openUiPreview) uiBtn.addEventListener('click', () => ns.openUiPreview('modal'));
    zoomEl.querySelectorAll('[data-bz-tab]').forEach((b) => b.addEventListener('click', () => { ns.state.drawerTab = b.dataset.bzTab; renderBlockZoom(); }));
    zoomEl.querySelectorAll('[data-bz-jump]').forEach((b) => b.addEventListener('click', () => { ns.state.selectedId = b.dataset.bzJump; ns.renderApp(); }));
    return true;
  }

  ns.parseFileInfo = parseFileInfo;
  ns.renderSubCardHtml = renderSubCardHtml;
  ns.isBlockZoomActive = isZoomActive;
  ns.renderBlockZoom = renderBlockZoom;
})(window.MapaArq);
