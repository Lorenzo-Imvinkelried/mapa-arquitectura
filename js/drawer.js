window.MapaArq = window.MapaArq || {};

/**
 * Nivel 2: panel lateral con los archivos internos del bloque seleccionado.
 */
(function (ns) {
  const drawerEl = document.getElementById('detail-drawer');

  function renderDrawer() {
    if (ns.state.impactBlockId && ns.renderImpactDrawer) {
      ns.renderImpactDrawer(drawerEl);
      return;
    }
    if (ns.state.selectedEdgeId && ns.renderEdgeDrawer) {
      ns.renderEdgeDrawer(drawerEl);
      return;
    }
    const block = ns.getBlock(ns.state.selectedId);
    if (!block || (ns.isBlockZoomActive && ns.isBlockZoomActive())) {
      drawerEl.classList.add('hidden');
      return;
    }

    const meta = ns.META || {};
    const allFiles = ns.getBlockFiles(block.id);
    const activeTab = ns.state.drawerTab;
    const files = activeTab === 'infra' ? allFiles.infra : allFiles.app;

    const conns = ns.getVisibleConnections ? ns.getVisibleConnections() : (ns.CONNECTIONS || []);
    const incoming = conns.filter((e) => e.to === block.id);
    const outgoing = conns.filter((e) => e.from === block.id);

    const filesHtml = files
      .map(
        (item, idx) => `
          <li>
            ${ns.renderSubCardHtml
              ? ns.renderSubCardHtml(item, idx, activeTab === 'app', files.length, block.id)
              : `<div class="file-step"><div class="file-step-title">${ns.escapeHtml(item.title)}</div><div class="file-step-path">${ns.escapeHtml(item.file)}</div><div class="file-step-desc">${ns.escapeHtml(item.desc)}</div></div>`}
            ${idx < files.length - 1 && activeTab === 'app' ? '<div class="file-step-arrow">↓</div>' : ''}
          </li>
        `
      )
      .join('');

    const renderConnections = (edges, dir) => {
      if (edges.length === 0) return '<span class="conn-empty">Ninguno</span>';
      return edges
        .map((e) => {
          const other = ns.getBlock(dir === 'in' ? e.from : e.to);
          if (!other) return '';
          return `
            <button type="button" class="conn-btn ${dir}" data-jump="${ns.escapeHtml(other.id)}">
              <strong>${ns.escapeHtml(other.title)}</strong>
              <span>${ns.escapeHtml(e.label)}</span>
            </button>
          `;
        })
        .join('');
    };

    const appLabel = meta.drawerAppTabLabel || 'Cómo trabaja adentro';
    const infraLabel = meta.drawerInfraTabLabel || 'Empaquetado / Infra';
    const uiCfg = ns.getUiPreviewConfig ? ns.getUiPreviewConfig() : null;
    const uiCtaHtml = uiCfg && uiCfg.blockId === block.id
      ? `<button type="button" id="drawer-open-ui" class="ui-drawer-cta">Abrir interfaz real →</button>`
      : '';

    drawerEl.classList.remove('hidden');
    drawerEl.style.setProperty('--svc-color', block.color || '#475569');
    drawerEl.innerHTML = `
      <div class="drawer-head">
        <div>
          <span class="drawer-badge">${ns.escapeHtml(block.badge)}</span>
          <h2 class="drawer-title">${ns.escapeHtml(block.title)}</h2>
          <p class="drawer-summary">${ns.escapeHtml(block.summary)}</p>
        </div>
        <div style="display:flex;gap:4px;flex-shrink:0">
          <button type="button" class="drawer-mode-btn" id="drawer-impact" title="Ver qué se afecta si cambiás este bloque">Impacto</button>
          <button type="button" class="drawer-mode-btn" id="drawer-to-zoom" title="Abrir sub-bloques en pantalla completa">Zoom</button>
          <button type="button" class="drawer-close" id="drawer-close" title="Cerrar (Esc)">✕</button>
        </div>
      </div>
      ${uiCtaHtml}

      <div class="drawer-tabs">
        <button type="button" class="${activeTab === 'app' ? 'active' : ''}" data-tab="app">
          ${ns.escapeHtml(appLabel)} (${allFiles.app.length})
        </button>
        <button type="button" class="${activeTab === 'infra' ? 'active' : ''}" data-tab="infra">
          ${ns.escapeHtml(infraLabel)} (${allFiles.infra.length})
        </button>
      </div>

      ${activeTab === 'app' && ns.renderSchemaHtml ? ns.renderSchemaHtml(allFiles.schema) : ''}
      <ul class="file-steps">${filesHtml}</ul>

      <div class="drawer-conns">
        <div class="conn-group">
          <div class="conn-label in">Quién lo llama</div>
          <div class="conn-list">${renderConnections(incoming, 'in')}</div>
        </div>
        <div class="conn-group">
          <div class="conn-label out">A quién llama</div>
          <div class="conn-list">${renderConnections(outgoing, 'out')}</div>
        </div>
      </div>
    `;

    document.getElementById('drawer-close').addEventListener('click', (event) => {
      event.stopPropagation();
      ns.state.selectedId = null;
      ns.renderApp();
    });

    const impBtn = document.getElementById('drawer-impact');
    if (impBtn && ns.startImpact) impBtn.addEventListener('click', (e) => { e.stopPropagation(); ns.startImpact(block.id); });

    const toZoomBtn = document.getElementById('drawer-to-zoom');
    if (toZoomBtn) {
      toZoomBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        ns.state.blockViewMode = 'zoom';
        ns.renderApp();
      });
    }

    const openUiBtn = document.getElementById('drawer-open-ui');
    if (openUiBtn) {
      openUiBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        if (ns.openUiPreview) ns.openUiPreview('modal');
      });
    }

    drawerEl.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', (event) => {
        event.stopPropagation();
        ns.state.drawerTab = btn.dataset.tab;
        renderDrawer();
      });
    });

    drawerEl.querySelectorAll('[data-jump]').forEach((btn) => {
      btn.addEventListener('click', (event) => {
        event.stopPropagation();
        ns.state.selectedId = btn.dataset.jump;
        ns.renderApp();
      });
    });
    if (ns.wireSubCardUi) ns.wireSubCardUi(drawerEl);
  }

  ns.renderDrawer = renderDrawer;
})(window.MapaArq);
