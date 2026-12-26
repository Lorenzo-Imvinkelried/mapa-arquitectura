window.MapaArq = window.MapaArq || {};

/**
 * Controlador genérico del simulador visual híbrido (Modal <-> Panel dividido).
 * Sincroniza acciones reales del clon UI con caminos, pasos, colores por bloque y sub-bloques.
 */
(function (ns) {
  const CH = 'mapa-arq-ui', hostEl = document.getElementById('ui-preview-host');
  let iframeEl = null, frameWrapEl = null, iframeReady = false, loadedScreenId = null;

  function getConfig() { const m = ns.META || {}; return (m.enableUiPreview !== false && ns.UI_PREVIEW) ? ns.UI_PREVIEW : null; }
  function getScreens(cfg) {
    return (Array.isArray(cfg.screens) && cfg.screens.length)
      ? cfg.screens
      : [{ id: 'main', label: cfg.title || 'Pantalla principal', url: cfg.url || '', html: ns.UI_PREVIEW_HTML || cfg.html || '' }];
  }
  function getActiveStepSpec(cfg) {
    const flowId = ns.state.selectedFlowId, fs = flowId && cfg.flowStates && cfg.flowStates[flowId];
    if (!fs) return { spec: cfg.idle || null, flowId: null, stepIdx: -1, total: 0 };
    const steps = Array.isArray(fs.steps) ? fs.steps : [], idx = ns.state.tourIndex;
    if (idx >= 0 && steps[idx]) return { spec: steps[idx], flowId, stepIdx: idx, total: steps.length, fs };
    return { spec: fs.overview || steps[steps.length - 1] || null, flowId, stepIdx: -1, total: steps.length, fs };
  }
  function scaleIframe() {
    const cfg = getConfig();
    if (!cfg || !iframeEl || !frameWrapEl || ns.state.uiPreviewMode === 'closed') return;
    const w = frameWrapEl.clientWidth, h = frameWrapEl.clientHeight;
    if (!w || !h) return;
    const scale = Math.min(1, w / (cfg.viewportWidth || 960));
    iframeEl.style.width = `${Math.round(w / scale)}px`;
    iframeEl.style.height = `${Math.round(h / scale)}px`;
    iframeEl.style.transform = `scale(${scale})`;
  }
  function postToIframe(payload) {
    if (iframeEl && iframeEl.contentWindow && iframeReady) iframeEl.contentWindow.postMessage({ channel: CH, ...payload }, '*');
  }
  function highlightUiBlock(blockId) { postToIframe({ type: 'highlight-block', blockId: blockId || null }); }
  function hoverUiSubcard(sel, label) {
    if (ns.state.uiPreviewMode === 'closed') return;
    const next = sel ? { sel, label: label || '', scroll: false } : (ns.state.uiFocusSel || null);
    postToIframe({ type: 'highlight-sel', ...(next || { sel: null }) });
  }
  function updateStatusBar(cfg, active) {
    const statusBar = document.getElementById('ui-status-bar');
    if (!statusBar) return;
    const spotNote = ns.state.uiFocusSel ? `Sub-bloque enfocado en UI: ${ns.state.uiFocusSel.label}` : '';
    const note = spotNote || (active.spec && active.spec.status) || cfg.idleHint || 'Tocá cualquier botón resaltado para recorrer su flujo.';
    statusBar.classList.toggle('idle', !active.flowId && !ns.state.uiFocusSel);
    const badge = active.flowId
      ? `<span class="ui-status-badge">${active.stepIdx >= 0 ? `Paso ${active.stepIdx + 1}/${active.total}` : 'En camino'}</span>`
      : (ns.state.uiFocusSel ? '<span class="ui-status-badge" style="background:#d97706">Sub-bloque</span>' : '');
    statusBar.innerHTML = `<span class="ui-status-text" title="${ns.escapeHtml(note)}">${badge}${ns.escapeHtml(note)}</span>${(active.flowId || ns.state.uiFocusSel) ? '<button type="button" id="ui-reset-btn" class="ui-chrome-btn">Reiniciar</button>' : ''}`;
    const resetBtn = document.getElementById('ui-reset-btn');
    if (resetBtn) resetBtn.addEventListener('click', () => { ns.state.uiCustomInput = ''; ns.state.uiActivePreset = null; ns.state.uiFocusSel = null; ns.selectFlow(null); });
  }
  function focusUiSubcard(sel, label) {
    const cfg = getConfig();
    if (!cfg || !sel) return;
    ns.state.uiFocusSel = { sel, label: label || '', scroll: true };
    if (ns.state.uiPreviewMode === 'split') {
      updateStatusBar(cfg, getActiveStepSpec(cfg));
      postToIframe({ type: 'highlight-sel', ...ns.state.uiFocusSel });
      return;
    }
    setUiPreviewMode('split', true);
    postToIframe({ type: 'highlight-sel', ...ns.state.uiFocusSel });
  }
  function syncIframeState() {
    const cfg = getConfig();
    if (!cfg || ns.state.uiPreviewMode === 'closed') return;
    const { spec, fs, flowId } = getActiveStepSpec(cfg);
    const preset = !flowId && ns.state.uiActivePreset && cfg.presets && cfg.presets[ns.state.uiActivePreset];
    const patches = [
      ...(preset && Array.isArray(preset.patches) ? preset.patches : []),
      ...(fs && Array.isArray(fs.basePatches) ? fs.basePatches : []),
      ...(spec && Array.isArray(spec.patches) ? spec.patches : [])
    ];
    postToIframe({
      type: 'apply', reset: true, highlightActions: ns.state.uiHighlightActions, showRegions: ns.state.uiShowRegions,
      flowActive: Boolean(flowId), flowSels: ns.computeFlowUiSelectors ? ns.computeFlowUiSelectors(cfg, flowId) : [],
      subSpot: ns.state.uiFocusSel || null, regions: ns.resolveUiRegions ? ns.resolveUiRegions(cfg) : [],
      zones: ns.resolveStepZones ? ns.resolveStepZones(spec && spec.zones) : ((spec && spec.zones) || []),
      patches, inputValue: ns.state.uiCustomInput || '', defaultInput: (spec && spec.defaultInput) || (fs && fs.defaultInput) || ''
    });
  }
  function ensureShell() {
    if (!hostEl || hostEl.dataset.mounted) return;
    hostEl.dataset.mounted = '1';
    hostEl.innerHTML = `
      <div class="ui-preview-shell">
        <div class="ui-chrome">
          <div class="ui-dots" aria-hidden="true"><span></span><span></span><span></span></div>
          <div id="ui-url-bar" class="ui-url"></div>
          <div class="ui-chrome-actions">
            <button type="button" id="ui-regions-btn" class="ui-chrome-btn" title="Colorear secciones según su bloque">Bloques</button>
            <button type="button" id="ui-hints-btn" class="ui-chrome-btn" title="Resaltar botones con flujo mapeado">Acciones</button>
            <button type="button" id="ui-mode-btn" class="ui-chrome-btn"></button>
            <button type="button" id="ui-close-btn" class="ui-chrome-btn" title="Cerrar interfaz (Esc)">✕</button>
          </div>
        </div>
        <div id="ui-legend-bar" class="ui-legend hidden"></div>
        <div id="ui-screens-bar" class="ui-screens hidden"></div>
        <div id="ui-status-bar" class="ui-status-bar idle"></div>
        <div id="ui-frame-wrap" class="ui-frame-wrap">
          <iframe id="ui-preview-iframe" class="ui-iframe" sandbox="allow-scripts allow-forms" title="Vista previa de interfaz"></iframe>
        </div>
      </div>`;
    iframeEl = document.getElementById('ui-preview-iframe'); frameWrapEl = document.getElementById('ui-frame-wrap');
    hostEl.addEventListener('click', (e) => { if (ns.state.uiPreviewMode === 'modal' && e.target === hostEl) closeUiPreview(); });
    document.getElementById('ui-close-btn').addEventListener('click', closeUiPreview);
    document.getElementById('ui-regions-btn').addEventListener('click', () => { ns.state.uiShowRegions = !ns.state.uiShowRegions; renderUiPreview(); });
    document.getElementById('ui-hints-btn').addEventListener('click', () => { ns.state.uiHighlightActions = !ns.state.uiHighlightActions; renderUiPreview(); });
    document.getElementById('ui-mode-btn').addEventListener('click', () => setUiPreviewMode(ns.state.uiPreviewMode === 'modal' ? 'split' : 'modal', true));
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => requestAnimationFrame(scaleIframe)).observe(frameWrapEl);
  }
  function loadScreen(cfg, screen) {
    if (!iframeEl || loadedScreenId === screen.id) return;
    loadedScreenId = screen.id; iframeReady = false;
    iframeEl.srcdoc = ns.buildUiPreviewSrcdoc(ns.UI_PREVIEW_CSS || cfg.css || '', screen.html);
  }
  function renderUiPreview() {
    const cfg = getConfig(), topBtn = document.getElementById('toggle-ui-preview');
    if (topBtn) topBtn.classList.toggle('hidden', !cfg);
    if (!cfg || !hostEl) return;
    const mode = ns.state.view === 'live' ? ns.state.uiPreviewMode : 'closed';
    document.body.classList.toggle('has-ui-split', mode === 'split');
    if (topBtn) topBtn.classList.toggle('active', mode !== 'closed');
    hostEl.classList.toggle('hidden', mode === 'closed');
    hostEl.classList.toggle('mode-modal', mode === 'modal');
    hostEl.classList.toggle('mode-split', mode === 'split');
    if (mode === 'closed') return;
    ensureShell();
    const screens = getScreens(cfg), active = getActiveStepSpec(cfg);
    const wantedId = (active.spec && active.spec.screen) || (active.fs && active.fs.screen) || ns.state.uiScreenId || screens[0].id;
    const screen = screens.find((s) => s.id === wantedId) || screens[0];
    ns.state.uiScreenId = screen.id; loadScreen(cfg, screen);
    document.getElementById('ui-url-bar').textContent = (active.spec && active.spec.url) || screen.url || cfg.url || cfg.title || 'Interfaz';
    document.getElementById('ui-regions-btn').classList.toggle('active', ns.state.uiShowRegions);
    document.getElementById('ui-hints-btn').classList.toggle('active', ns.state.uiHighlightActions);
    document.getElementById('ui-mode-btn').textContent = mode === 'modal' ? 'Dividir' : 'Ampliar';
    if (ns.renderUiLegend && ns.resolveUiRegions) {
      ns.renderUiLegend(document.getElementById('ui-legend-bar'), ns.resolveUiRegions(cfg),
        (id) => { highlightUiBlock(id); ns.state.uiHoverBlocks = id ? [id] : null; if (ns.updateUiLinkedCards) ns.updateUiLinkedCards(); },
        (id) => { ns.state.uiFocusSel = null; ns.state.uiPreviewMode = 'split'; ns.state.selectedEdgeId = null; ns.state.selectedId = id; ns.renderApp(); });
    }
    const screensBar = document.getElementById('ui-screens-bar');
    screensBar.classList.toggle('hidden', screens.length <= 1);
    if (screens.length > 1) {
      screensBar.innerHTML = screens.map((s) => `<button type="button" class="ui-screen-tab ${s.id === screen.id ? 'active' : ''}" data-ui-screen="${ns.escapeHtml(s.id)}">${ns.escapeHtml(s.label)}</button>`).join('');
      screensBar.querySelectorAll('[data-ui-screen]').forEach((b) => b.addEventListener('click', () => { ns.state.uiScreenId = b.dataset.uiScreen; renderUiPreview(); }));
    }
    updateStatusBar(cfg, active);
    requestAnimationFrame(() => { scaleIframe(); syncIframeState(); });
  }
  function setUiPreviewMode(mode, keepSel) {
    if (!getConfig()) return;
    ns.state.view = 'live'; ns.state.uiPreviewMode = mode;
    if (mode === 'split' && !keepSel) { ns.state.selectedId = null; ns.state.selectedEdgeId = null; }
    ns.renderApp();
    requestAnimationFrame(() => { scaleIframe(); if (ns.renderArrows) ns.renderArrows(); });
  }
  function openUiPreview(mode) { setUiPreviewMode(mode || 'modal', false); }
  function closeUiPreview() { ns.state.uiHoverBlocks = null; ns.state.uiFocusSel = null; setUiPreviewMode('closed', true); }
  function toggleUiPreview() { setUiPreviewMode(ns.state.uiPreviewMode === 'closed' ? 'modal' : 'closed', true); }

  window.addEventListener('message', (event) => {
    const msg = event.data, cfg = msg && msg.channel === CH ? getConfig() : null;
    if (!cfg) return;
    if (msg.type === 'ready') { iframeReady = true; scaleIframe(); syncIframeState(); }
    else if (msg.type === 'region-hover') { ns.state.uiHoverBlocks = Array.isArray(msg.blocks) ? msg.blocks : null; if (ns.updateUiLinkedCards) ns.updateUiLinkedCards(); }
    else if (msg.type === 'region-click' && msg.blockId) { ns.state.uiFocusSel = null; ns.state.uiPreviewMode = 'split'; ns.state.selectedEdgeId = null; ns.state.selectedId = msg.blockId; ns.renderApp(); }
    else if (msg.type === 'preset' && cfg.presets && cfg.presets[msg.preset]) {
      ns.state.uiActivePreset = msg.preset;
      postToIframe({ type: 'apply', reset: false, highlightActions: ns.state.uiHighlightActions, showRegions: ns.state.uiShowRegions, regions: ns.resolveUiRegions ? ns.resolveUiRegions(cfg) : [], patches: cfg.presets[msg.preset].patches || [] });
    } else if (msg.type === 'trigger' && msg.flowId && ns.getFlow(msg.flowId)) {
      ns.state.uiFocusSel = null; ns.state.uiCustomInput = msg.inputValue || ''; ns.state.uiPreviewMode = 'split'; ns.state.selectedId = null; ns.state.selectedEdgeId = null;
      ns.selectFlow(msg.flowId); if (ns.startTour) ns.startTour();
    }
  });

  Object.assign(ns, { getUiPreviewConfig: getConfig, openUiPreview, closeUiPreview, toggleUiPreview, setUiPreviewMode, highlightUiBlock, hoverUiSubcard, focusUiSubcard, renderUiPreview });
})(window.MapaArq);
