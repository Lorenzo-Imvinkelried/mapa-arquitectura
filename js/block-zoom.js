window.MapaArq = window.MapaArq || {};

/**
 * Nivel 2 visual: zoom interno en sub-bloques con archivo clickeable (IDE), símbolos,
 * vínculo directo a la parte exacta de la UI que controla, tablas BD e invariantes.
 */
(function (ns) {
  const zoomEl = document.getElementById('block-zoom');

  function parseFileInfo(raw) {
    const text = String(raw || '').trim();
    const m = text.match(/^([^(]+?)\s*\(([^)]+)\)\s*$/);
    if (!m) return { fileName: text || 'archivo', symbols: [] };
    const syms = m[2].split(/\s*(?:,|→|\+)\s*/).map((s) => s.trim()).filter(Boolean);
    return { fileName: m[1].trim(), symbols: syms };
  }

  function cleanTitle(title) { return String(title || '').replace(/^\d+\.\s*/, ''); }

  function resolveSubUi(item, blockId) {
    const uiCfg = ns.getUiPreviewConfig ? ns.getUiPreviewConfig() : null;
    if (!uiCfg) return null;
    if (item.uiSel) return { sel: item.uiSel, label: item.uiLabel || cleanTitle(item.title) };
    if (blockId && ns.findBlockUiHint) return ns.findBlockUiHint(uiCfg, blockId);
    return null;
  }

  function renderSubCardHtml(item, idx, isApp, total, blockId) {
    const parsed = parseFileInfo(item.file);
    const syms = Array.isArray(item.symbols) ? item.symbols : parsed.symbols;
    const hasNext = isApp && typeof total === 'number' && idx < total - 1;
    const stepTag = isApp ? `#${idx + 1}${hasNext ? ' →' : ''}` : 'Infra';
    const symsHtml = syms.length ? `<div class="sb-syms">${syms.map((s) => `<span class="sb-sym">${ns.escapeHtml(s)}</span>`).join('')}</div>` : '';
    const ideUrl = ns.buildIdeUrl ? ns.buildIdeUrl(parsed.fileName, item.line) : null;
    const fileLabel = `${parsed.fileName}${item.line ? `:${item.line}` : ''}`;
    const ideLabel = ns.getIdeInfo ? ns.getIdeInfo().label : 'editor';
    const fileHtml = ideUrl
      ? `<a class="sb-file sb-file-link" href="${ns.escapeHtml(ideUrl)}" title="Abrir en ${ns.escapeHtml(ideLabel)}">${ns.escapeHtml(fileLabel)}</a>`
      : `<span class="sb-file" title="${ns.escapeHtml(item.file || '')}">${ns.escapeHtml(fileLabel)}</span>`;
    const uiLink = isApp ? resolveSubUi(item, blockId) : null;
    const spotLabel = uiLink ? `${cleanTitle(item.title)} (${parsed.fileName})` : '';
    const uiBtnHtml = uiLink
      ? `<div class="sb-foot"><button type="button" class="sb-ui-btn" data-sb-ui-sel="${ns.escapeHtml(uiLink.sel)}" data-sb-ui-label="${ns.escapeHtml(spotLabel)}" title="Mostrar en la interfaz qué parte controla este sub-bloque">UI: ${ns.escapeHtml(uiLink.label)} →</button></div>`
      : '';
    return `
      <article class="sb-card"${uiLink ? ` data-sb-hover-sel="${ns.escapeHtml(uiLink.sel)}" data-sb-hover-label="${ns.escapeHtml(spotLabel)}"` : ''}>
        <div class="sb-top"><span class="sb-step">${ns.escapeHtml(stepTag)}</span>${fileHtml}</div>
        <div class="sb-title">${ns.escapeHtml(cleanTitle(item.title))}</div>
        ${symsHtml}
        <div class="sb-desc">${ns.escapeHtml(item.desc || '')}</div>
        ${uiBtnHtml}
      </article>`;
  }

  function updateActiveSubBtns(containerEl) {
    if (!containerEl) return;
    const activeSel = ns.state.uiFocusSel && ns.state.uiFocusSel.sel;
    containerEl.querySelectorAll('[data-sb-ui-sel]').forEach((btn) => {
      btn.classList.toggle('active', Boolean(activeSel && btn.dataset.sbUiSel === activeSel));
    });
  }

  function wireSubCardUi(containerEl) {
    if (!containerEl) return;
    containerEl.querySelectorAll('[data-sb-ui-sel]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (ns.focusUiSubcard) ns.focusUiSubcard(btn.dataset.sbUiSel, btn.dataset.sbUiLabel);
        updateActiveSubBtns(containerEl);
      });
    });
    containerEl.querySelectorAll('[data-sb-hover-sel]').forEach((card) => {
      card.addEventListener('mouseenter', () => {
        if (ns.hoverUiSubcard) ns.hoverUiSubcard(card.dataset.sbHoverSel, card.dataset.sbHoverLabel);
      });
      card.addEventListener('mouseleave', () => {
        if (ns.hoverUiSubcard) ns.hoverUiSubcard(null, '');
      });
    });
    updateActiveSubBtns(containerEl);
  }

  function renderBlockOpsHtml(blockId) {
    const n = ns.OPS && ns.OPS.blockNotes && ns.OPS.blockNotes[blockId];
    if (!n || (!(n.rules && n.rules.length) && !(n.debug && n.debug.length))) return '';
    const rulesBox = (n.rules && n.rules.length)
      ? `<div class="bz-ops-box"><div class="bz-ops-title">Reglas que no podés romper</div><ul class="bz-ops-list">${n.rules.map((r) => `<li>${ns.escapeHtml(r)}</li>`).join('')}</ul></div>` : '';
    const dbgBox = (n.debug && n.debug.length)
      ? `<div class="bz-ops-box dbg"><div class="bz-ops-title">Si falla, mirá primero acá</div><ul class="bz-ops-list">${n.debug.map((d) => `<li><strong>${ns.escapeHtml(d.symptom)}</strong> → <code>${ns.escapeHtml(d.where)}</code>: ${ns.escapeHtml(d.fix)}</li>`).join('')}</ul></div>` : '';
    return `<div class="bz-ops-grid">${rulesBox}${dbgBox}</div>`;
  }

  function renderZoomSchemaHtml(schema) {
    if (!schema) return '';
    const tables = (schema.tables || []).map((t) => {
      const cols = String(t.cols || '').split('·').map((c) => c.trim()).filter(Boolean);
      return `<div class="bz-table"><strong>${ns.escapeHtml(t.name)}</strong><div class="bz-table-cols">${cols.map((c) => `<span class="bz-col-pill">${ns.escapeHtml(c)}</span>`).join('')}</div></div>`;
    }).join('');
    const rels = (schema.relations || []).map((r) => `<span class="bz-meta-pill">↳ ${ns.escapeHtml(r)}</span>`).join('');
    const states = (schema.states || []).map((s) => `<span class="bz-meta-pill">${ns.escapeHtml(s.label)}: ${ns.escapeHtml(s.flow)}</span>`).join('');
    return `<div><div class="bz-sec-head"><span>Tablas y relaciones en base de datos</span></div><div class="bz-schema-grid">${tables}</div>${(rels || states) ? `<div class="bz-meta-list">${rels}${states}</div>` : ''}</div>`;
  }

  function renderNeighborsHtml(edges, dir) {
    if (!edges.length) return '<span class="bz-empty">Sin conexiones directas</span>';
    return edges.map((e) => {
      const other = ns.getBlock(dir === 'in' ? e.from : e.to);
      if (!other) return '';
      return `<button type="button" class="bz-neighbor" data-bz-jump="${ns.escapeHtml(other.id)}" style="--nb-c:${ns.escapeHtml(other.color || '#64748b')}"><strong>${ns.escapeHtml(other.title)}</strong><span>${dir === 'in' ? '→ ' : '↳ '}${ns.escapeHtml(e.label)}</span></button>`;
    }).join('');
  }

  function isZoomActive() {
    return Boolean(ns.state.view === 'live' && ns.state.selectedId && !ns.state.selectedEdgeId && ns.state.blockViewMode === 'zoom' && ns.getBlock(ns.state.selectedId));
  }

  function renderBlockZoom() {
    if (!zoomEl) return false;
    const active = isZoomActive();
    zoomEl.classList.toggle('hidden', !active);
    if (!active) { zoomEl.dataset.renderKey = ''; return false; }

    const block = ns.getBlock(ns.state.selectedId), meta = ns.META || {}, allFiles = ns.getBlockFiles(block.id);
    const activeTab = ns.state.drawerTab;
    const key = `${block.id}|${activeTab}|${ns.state.ideScheme}|${ns.state.selectedFlowId || ''}`;
    if (zoomEl.dataset.renderKey === key) {
      updateActiveSubBtns(zoomEl);
      return true;
    }
    const prevCore = zoomEl.querySelector('.bz-core');
    const prevScroll = prevCore && zoomEl.dataset.renderBlock === block.id ? prevCore.scrollTop : 0;
    zoomEl.dataset.renderKey = key;
    zoomEl.dataset.renderBlock = block.id;
    const files = activeTab === 'infra' ? allFiles.infra : allFiles.app;
    const conns = ns.getVisibleConnections ? ns.getVisibleConnections() : (ns.CONNECTIONS || []);
    const incoming = conns.filter((e) => e.to === block.id), outgoing = conns.filter((e) => e.from === block.id);
    const uiCfg = ns.getUiPreviewConfig ? ns.getUiPreviewConfig() : null;

    zoomEl.style.setProperty('--svc-color', block.color || '#3b82f6');
    zoomEl.innerHTML = `
      <div class="bz-head">
        <div class="bz-head-left">
          <button type="button" id="bz-back" class="bz-back-btn" title="Volver al mapa general (Esc)">← Mapa</button>
          <div class="bz-title-wrap">
            <div class="bz-title-row"><span class="drawer-badge">${ns.escapeHtml(block.badge)}</span><h2>${ns.escapeHtml(block.title)}</h2></div>
            <p class="bz-summary">${ns.escapeHtml(block.summary)}</p>
          </div>
        </div>
        <div class="bz-head-right">
          ${uiCfg && uiCfg.blockId === block.id ? '<button type="button" id="bz-open-ui" class="bz-ui-btn">Abrir interfaz real →</button>' : ''}
          <button type="button" id="bz-impact" class="bz-mode-btn">Ver impacto</button>
          <button type="button" id="bz-prompt" class="bz-mode-btn">Prompt IA</button>
          <div class="bz-tabs">
            <button type="button" class="${activeTab === 'app' ? 'active' : ''}" data-bz-tab="app">${ns.escapeHtml(meta.drawerAppTabLabel || 'Adentro')} (${allFiles.app.length})</button>
            <button type="button" class="${activeTab === 'infra' ? 'active' : ''}" data-bz-tab="infra">${ns.escapeHtml(meta.drawerInfraTabLabel || 'Infra')} (${allFiles.infra.length})</button>
          </div>
          <button type="button" id="bz-to-drawer" class="bz-mode-btn">Panel lateral</button>
        </div>
      </div>
      <div class="bz-board">
        <div class="bz-col in"><div class="bz-col-title">← Quién lo llama (${incoming.length})</div>${renderNeighborsHtml(incoming, 'in')}</div>
        <div class="bz-core">
          <div class="bz-sec-head"><span>Sub-bloques internos (${files.length}) · archivo y zona de UI</span><span>${ns.escapeHtml(block.foot || '')}</span></div>
          <div class="bz-subflow">${files.map((item, i) => renderSubCardHtml(item, i, activeTab === 'app', files.length, block.id)).join('')}</div>
          ${activeTab === 'app' ? renderZoomSchemaHtml(allFiles.schema) : ''}
          ${activeTab === 'app' ? renderBlockOpsHtml(block.id) : ''}
        </div>
        <div class="bz-col out"><div class="bz-col-title">A quién llama (${outgoing.length}) →</div>${renderNeighborsHtml(outgoing, 'out')}</div>
      </div>`;

    document.getElementById('bz-back').addEventListener('click', () => { ns.state.selectedId = null; ns.state.uiFocusSel = null; ns.renderApp(); });
    document.getElementById('bz-to-drawer').addEventListener('click', () => { ns.state.blockViewMode = 'drawer'; ns.renderApp(); });
    document.getElementById('bz-impact').addEventListener('click', () => ns.startImpact && ns.startImpact(block.id));
    document.getElementById('bz-prompt').addEventListener('click', () => ns.openPromptModal && ns.openPromptModal({ blockIds: [block.id] }));
    const uiBtn = document.getElementById('bz-open-ui');
    if (uiBtn && ns.openUiPreview) uiBtn.addEventListener('click', () => ns.openUiPreview('modal'));
    zoomEl.querySelectorAll('[data-bz-tab]').forEach((b) => b.addEventListener('click', () => { ns.state.drawerTab = b.dataset.bzTab; renderBlockZoom(); }));
    zoomEl.querySelectorAll('[data-bz-jump]').forEach((b) => b.addEventListener('click', () => { ns.state.selectedId = b.dataset.bzJump; ns.state.uiFocusSel = null; ns.renderApp(); }));
    wireSubCardUi(zoomEl);
    const newCore = zoomEl.querySelector('.bz-core');
    if (newCore && prevScroll) newCore.scrollTop = prevScroll;
    return true;
  }

  Object.assign(ns, { parseFileInfo, renderSubCardHtml, wireSubCardUi, isBlockZoomActive: isZoomActive, renderBlockZoom });
})(window.MapaArq);
