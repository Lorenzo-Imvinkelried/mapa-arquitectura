window.MapaArq = window.MapaArq || {};

/**
 * Nivel 2 visual: mapa interno que ocupa exactamente el mismo tamaño que el Mapa General.
 * Reutiliza la barra superior (#flow-bar) con "← Mapa general" + pestañas sin agregar cajas extra.
 */
(function (ns) {
  const zoomEl = document.getElementById('block-zoom');
  let activeLayout = null;

  function parseFileInfo(raw) {
    const text = String(raw || '').trim();
    const m = text.match(/^([^(]+?)\s*\(([^)]+)\)\s*$/);
    if (!m) return { fileName: text || 'archivo', symbols: [] };
    return { fileName: m[1].trim(), symbols: m[2].split(/\s*(?:,|→|\+)\s*/).map((s) => s.trim()).filter(Boolean) };
  }

  function cleanTitle(title) { return String(title || '').replace(/^\d+\.\s*/, ''); }

  function resolveSubUi(item, blockId) {
    const uiCfg = ns.getUiPreviewConfig ? ns.getUiPreviewConfig() : null;
    if (!uiCfg) return null;
    if (item.uiSel) return { sel: item.uiSel, label: item.uiLabel || cleanTitle(item.title) };
    return blockId && ns.findBlockUiHint ? ns.findBlockUiHint(uiCfg, blockId) : null;
  }

  function renderSubCardHtml(item, idx, isApp, total, blockId, pos) {
    const parsed = parseFileInfo(item.file);
    const syms = Array.isArray(item.symbols) ? item.symbols : parsed.symbols;
    const stepTag = isApp ? `#${idx + 1}` : 'Infra';
    const ideUrl = ns.buildIdeUrl ? ns.buildIdeUrl(parsed.fileName, item.line) : null;
    const shortName = parsed.fileName.split('/').pop() || parsed.fileName;
    const fileLabel = `${shortName}${item.line ? `:${item.line}` : ''}`;
    const ideLabel = ns.getIdeInfo ? ns.getIdeInfo().label : 'editor';
    const fileHtml = ideUrl
      ? `<a class="sb-file sb-file-link" href="${ns.escapeHtml(ideUrl)}" title="Abrir ${ns.escapeHtml(parsed.fileName)} en ${ns.escapeHtml(ideLabel)}">${ns.escapeHtml(fileLabel)}</a>`
      : `<span class="sb-file" title="${ns.escapeHtml(item.file || '')}">${ns.escapeHtml(fileLabel)}</span>`;
    const uiLink = isApp ? resolveSubUi(item, blockId) : null;
    const spotLabel = uiLink ? `${cleanTitle(item.title)} (${shortName})` : '';
    const hoverAttr = uiLink ? ` data-sb-hover-sel="${ns.escapeHtml(uiLink.sel)}" data-sb-hover-label="${ns.escapeHtml(spotLabel)}"` : '';
    if (pos) {
      const footTxt = syms.length ? syms.join(' · ') : (uiLink ? `UI: ${uiLink.label}` : parsed.fileName);
      return `
        <article class="sb-card sb-map-card${isApp ? '' : ' is-infra'}" data-sb-idx="${idx}" style="grid-column:${pos.col};grid-row:${pos.row}"${hoverAttr}>
          <div class="sb-top"><span class="sb-step">${ns.escapeHtml(stepTag)}</span>${fileHtml}</div>
          <div class="sb-title">${ns.escapeHtml(cleanTitle(item.title))}</div>
          <div class="sb-desc">${ns.escapeHtml(item.desc || '')}</div>
          <div class="sb-foot-line" title="${ns.escapeHtml(footTxt)}">${ns.escapeHtml(footTxt)}</div>
        </article>`;
    }
    const symsHtml = syms.length ? `<div class="sb-syms">${syms.map((s) => `<span class="sb-sym">${ns.escapeHtml(s)}</span>`).join('')}</div>` : '';
    const uiBtnHtml = uiLink ? `<div class="sb-foot"><button type="button" class="sb-ui-btn" data-sb-ui-sel="${ns.escapeHtml(uiLink.sel)}" data-sb-ui-label="${ns.escapeHtml(spotLabel)}">UI: ${ns.escapeHtml(uiLink.label)} →</button></div>` : '';
    return `
      <article class="sb-card" data-sb-idx="${idx}"${hoverAttr}>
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
    containerEl.querySelectorAll('[data-sb-ui-sel]').forEach((btn) => btn.classList.toggle('active', Boolean(activeSel && btn.dataset.sbUiSel === activeSel)));
  }

  function redrawSubMapArrows() {
    if (!zoomEl || !activeLayout || !ns.drawSubArrows) return;
    const focusIdx = ns.activeSubFocusIdx ? ns.activeSubFocusIdx() : ns.state.blockStepIndex;
    ns.drawSubArrows(zoomEl.querySelector('#bz-map-canvas'), zoomEl.querySelector('#bz-map-arrows'), activeLayout, focusIdx);
  }

  function updateBlockZoomStep() {
    if (ns.syncSubMapHighlight) ns.syncSubMapHighlight(zoomEl, activeLayout);
  }

  function wireSubCardUi(containerEl) {
    if (!containerEl) return;
    containerEl.querySelectorAll('[data-sb-ui-sel]').forEach((btn) => btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (ns.focusUiSubcard) ns.focusUiSubcard(btn.dataset.sbUiSel, btn.dataset.sbUiLabel);
      updateActiveSubBtns(containerEl);
    }));
    containerEl.querySelectorAll('.sb-card[data-sb-idx]').forEach((card) => {
      const idx = Number(card.dataset.sbIdx);
      card.addEventListener('mouseenter', () => {
        if (ns.state.blockStepIndex < 0) { ns.state.blockHoverIdx = idx; updateBlockZoomStep(); }
        if (card.dataset.sbHoverSel && ns.hoverUiSubcard) ns.hoverUiSubcard(card.dataset.sbHoverSel, card.dataset.sbHoverLabel);
      });
      card.addEventListener('mouseleave', () => {
        if (ns.state.blockHoverIdx >= 0) { ns.state.blockHoverIdx = -1; updateBlockZoomStep(); }
        if (card.dataset.sbHoverSel && ns.hoverUiSubcard) ns.hoverUiSubcard(null, '');
      });
      card.addEventListener('click', (e) => { if (!e.target.closest('a,button') && ns.setBlockStep) ns.setBlockStep(idx); });
    });
    updateActiveSubBtns(containerEl);
  }

  function renderBlockOpsHtml(blockId) {
    const n = ns.OPS && ns.OPS.blockNotes && ns.OPS.blockNotes[blockId];
    if (!n || (!(n.rules && n.rules.length) && !(n.debug && n.debug.length))) return '';
    const rules = (n.rules && n.rules.length) ? `<div class="bz-ops-box"><div class="bz-ops-title">Reglas que no podés romper</div><ul class="bz-ops-list">${n.rules.map((r) => `<li>${ns.escapeHtml(r)}</li>`).join('')}</ul></div>` : '';
    const dbg = (n.debug && n.debug.length) ? `<div class="bz-ops-box dbg"><div class="bz-ops-title">Si falla, mirá primero acá</div><ul class="bz-ops-list">${n.debug.map((d) => `<li><strong>${ns.escapeHtml(d.symptom)}</strong> → <code>${ns.escapeHtml(d.where)}</code>: ${ns.escapeHtml(d.fix)}</li>`).join('')}</ul></div>` : '';
    return `<div class="bz-ops-grid">${rules}${dbg}</div>`;
  }

  function renderZoomSchemaHtml(schema) {
    if (!schema) return '';
    const tables = (schema.tables || []).map((t) => `<div class="bz-table"><strong>${ns.escapeHtml(t.name)}</strong><div class="bz-table-cols">${String(t.cols || '').split('·').map((c) => c.trim()).filter(Boolean).map((c) => `<span class="bz-col-pill">${ns.escapeHtml(c)}</span>`).join('')}</div></div>`).join('');
    const rels = (schema.relations || []).map((r) => `<span class="bz-meta-pill">↳ ${ns.escapeHtml(r)}</span>`).join('');
    const states = (schema.states || []).map((s) => `<span class="bz-meta-pill">${ns.escapeHtml(s.label)}: ${ns.escapeHtml(s.flow)}</span>`).join('');
    return `<div><div class="bz-sec-head"><span>Tablas y relaciones en base de datos</span></div><div class="bz-schema-grid">${tables}</div>${(rels || states) ? `<div class="bz-meta-list">${rels}${states}</div>` : ''}</div>`;
  }

  function isZoomActive() {
    return Boolean(ns.state.view === 'live' && ns.state.selectedId && !ns.state.selectedEdgeId && ns.state.blockViewMode === 'zoom' && ns.getBlock(ns.state.selectedId));
  }

  function syncBlockMeta(block) {
    const allFiles = ns.getBlockFiles(block.id);
    if (!Array.isArray(ns.state.blockTrail) || ns.state.blockTrail[ns.state.blockTrail.length - 1] !== block.id) ns.state.blockTrail = [block.id];
    const hasOps = Boolean(allFiles.schema || (ns.OPS && ns.OPS.blockNotes && ns.OPS.blockNotes[block.id]));
    if (ns.state.drawerTab === 'ops' && !hasOps) ns.state.drawerTab = 'app';
    return { allFiles, hasOps };
  }

  function renderBlockFlowBar(flowBarEl) {
    if (!flowBarEl || !isZoomActive()) return false;
    const block = ns.getBlock(ns.state.selectedId);
    const { allFiles, hasOps } = syncBlockMeta(block);
    const activeTab = ns.state.drawerTab, isOps = activeTab === 'ops';
    const opsLbl = allFiles.schema ? 'Tablas y reglas' : 'Reglas';
    const uiCfg = ns.getUiPreviewConfig ? ns.getUiPreviewConfig() : null;

    flowBarEl.classList.remove('hidden', 'has-flow', 'has-impact');
    flowBarEl.classList.add('has-block');
    flowBarEl.style.setProperty('--svc-color', block.color || '#3b82f6');
    flowBarEl.innerHTML = `
      <div class="bz-head-left">
        ${ns.renderBreadcrumbHtml ? ns.renderBreadcrumbHtml(block.id) : '<button type="button" id="bz-back" class="bz-crumb-btn">← Mapa general</button>'}
        <span class="drawer-badge">${ns.escapeHtml(block.badge)}</span>
      </div>
      <div class="bz-head-right">
        <div class="bz-tabs">
          <button type="button" class="${activeTab === 'app' ? 'active' : ''}" data-bz-tab="app">Adentro (${allFiles.app.length})</button>
          <button type="button" class="${activeTab === 'infra' ? 'active' : ''}" data-bz-tab="infra">Infra (${allFiles.infra.length})</button>
          ${hasOps ? `<button type="button" class="${isOps ? 'active' : ''}" data-bz-tab="ops">${opsLbl}</button>` : ''}
        </div>
        ${uiCfg && uiCfg.blockId === block.id ? '<button type="button" id="bz-open-ui" class="bz-ui-btn">Interfaz →</button>' : ''}
        <button type="button" id="bz-impact" class="bz-mode-btn">Impacto</button>
        <button type="button" id="bz-to-drawer" class="bz-mode-btn">Panel</button>
      </div>`;

    document.getElementById('bz-back').addEventListener('click', () => { ns.state.selectedId = null; ns.state.blockTrail = []; ns.state.uiFocusSel = null; ns.renderApp(); });
    flowBarEl.querySelectorAll('[data-bz-crumb]').forEach((b) => b.addEventListener('click', () => { const i = Number(b.dataset.bzCrumb); ns.state.blockTrail = ns.state.blockTrail.slice(0, i + 1); ns.state.selectedId = ns.state.blockTrail[i]; ns.renderApp(); }));
    document.getElementById('bz-impact').addEventListener('click', () => ns.startImpact && ns.startImpact(block.id));
    document.getElementById('bz-to-drawer').addEventListener('click', () => { ns.state.blockViewMode = 'drawer'; ns.renderApp(); });
    const uiBtn = document.getElementById('bz-open-ui');
    if (uiBtn && ns.openUiPreview) uiBtn.addEventListener('click', () => ns.openUiPreview('modal'));
    flowBarEl.querySelectorAll('[data-bz-tab]').forEach((b) => b.addEventListener('click', () => { ns.state.drawerTab = b.dataset.bzTab; ns.renderApp(); }));
    return true;
  }

  function renderBlockZoom() {
    if (!zoomEl) return false;
    const active = isZoomActive();
    zoomEl.classList.toggle('hidden', !active);
    zoomEl.classList.toggle('bz-fullmap', active);
    if (!active) { zoomEl.dataset.renderKey = ''; activeLayout = null; if (ns.observeSubMap) ns.observeSubMap(null); return false; }

    const block = ns.getBlock(ns.state.selectedId);
    const { allFiles } = syncBlockMeta(block);
    const activeTab = ns.state.drawerTab, isOps = activeTab === 'ops';
    const key = `${block.id}|${activeTab}|${ns.state.ideScheme}|${ns.state.selectedFlowId || ''}`;
    if (zoomEl.dataset.renderKey === key) { updateActiveSubBtns(zoomEl); updateBlockZoomStep(); return true; }

    zoomEl.dataset.renderKey = key;
    ns.state.blockHoverIdx = -1;
    const files = activeTab === 'infra' ? allFiles.infra : allFiles.app;
    activeLayout = isOps ? null : (ns.buildSubMapLayout ? ns.buildSubMapLayout(block.id, activeTab, files) : { cols: 4, rows: 3, pos: files.map((_, i) => ({ col: i + 1, row: 1 })), links: [] });

    const rowCls = activeLayout && activeLayout.rows <= 2 ? ` rows-${activeLayout.rows}` : '';
    const gridVars = activeLayout ? `--sub-cols:${activeLayout.cols};--sub-rows:${activeLayout.rows};--main-cols:${activeLayout.mainCols || 4}` : '';
    zoomEl.style.setProperty('--svc-color', block.color || '#3b82f6');
    zoomEl.innerHTML = isOps
      ? `<div class="bz-ops-panel">${renderZoomSchemaHtml(allFiles.schema)}${renderBlockOpsHtml(block.id)}</div>`
      : `<div id="bz-map-canvas" class="bz-map-canvas"><div class="bz-map-grid${rowCls}" style="${gridVars}">${files.map((item, i) => renderSubCardHtml(item, i, activeTab === 'app', files.length, block.id, activeLayout.pos[i])).join('')}</div><svg id="bz-map-arrows" class="bz-map-arrows"></svg></div>`;

    wireSubCardUi(zoomEl);
    updateBlockZoomStep();
    if (ns.observeSubMap) ns.observeSubMap(zoomEl.querySelector('#bz-map-canvas'), redrawSubMapArrows);
    if (!isOps) requestAnimationFrame(redrawSubMapArrows);
    return true;
  }

  Object.assign(ns, { parseFileInfo, renderSubCardHtml, wireSubCardUi, updateBlockZoomStep, redrawSubMapArrows, isBlockZoomActive: isZoomActive, renderBlockFlowBar, renderBlockZoom });
})(window.MapaArq);
