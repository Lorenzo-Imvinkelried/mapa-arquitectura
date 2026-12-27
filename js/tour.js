window.MapaArq = window.MapaArq || {};

/**
 * Recorrido interactivo paso a paso (←/→ + Auto):
 * - En el mapa general: recorre los pasos del camino activo o TOUR.
 * - Dentro de un bloque (zoom): recorre solo los sub-bloques internos de ese bloque.
 */
(function (ns) {
  const tourBarEl = document.getElementById('tour-bar');
  const tourBtn = document.getElementById('toggle-tour');
  let timerId = null;

  function stopAuto() {
    if (timerId) { clearInterval(timerId); timerId = null; }
    ns.state.tourPlaying = false;
  }

  function getSteps() {
    return ns.getActiveTourSteps ? ns.getActiveTourSteps() : (ns.TOUR || []);
  }

  function getBlockZoomInfo() {
    if (!ns.isBlockZoomActive || !ns.isBlockZoomActive()) return null;
    if (ns.state.drawerTab === 'ops') return null;
    const blk = ns.getBlock(ns.state.selectedId);
    if (!blk) return null;
    const all = ns.getBlockFiles(blk.id);
    const list = ns.state.drawerTab === 'infra' ? all.infra : all.app;
    return { blk, list, key: `${blk.id}|${ns.state.drawerTab}` };
  }

  function startTour() {
    if (getSteps().length === 0) return;
    stopAuto();
    ns.state.view = 'live';
    ns.state.selectedId = null;
    ns.state.selectedEdgeId = null;
    ns.state.hoveredId = null;
    ns.state.tourIndex = 0;
    ns.renderApp();
  }

  function stopTour(silent) {
    stopAuto();
    ns.state.tourIndex = -1;
    if (!silent) ns.renderApp();
  }

  function toggleTour() {
    if (ns.state.tourIndex >= 0) stopTour(); else startTour();
  }

  function stepTour(delta) {
    const steps = getSteps();
    if (ns.state.tourIndex < 0 || steps.length === 0) return;
    ns.state.tourIndex = (ns.state.tourIndex + delta + steps.length) % steps.length;
    ns.renderApp();
  }

  function syncBlockStep(info) {
    ns.state.blockHoverIdx = -1;
    if (ns.state.uiPreviewMode === 'split' && ns.hoverUiSubcard) {
      const item = info && info.list[ns.state.blockStepIndex];
      const sel = item && item.uiSel;
      ns.hoverUiSubcard(sel || null, item ? (item.uiLabel || item.title) : '');
    }
    renderTourBar();
  }

  function stepBlockTour(delta) {
    const info = getBlockZoomInfo();
    if (!info || !info.list.length) return;
    const len = info.list.length;
    ns.state.blockStepIndex = ns.state.blockStepIndex < 0
      ? (delta < 0 ? len - 1 : 0)
      : (ns.state.blockStepIndex + delta + len) % len;
    syncBlockStep(info);
  }

  function setBlockStep(idx) {
    const info = getBlockZoomInfo();
    if (!info || !info.list.length) return;
    stopAuto();
    ns.state.blockStepIndex = idx < 0 ? -1 : Math.min(info.list.length - 1, idx);
    syncBlockStep(info);
  }

  function toggleAutoPlay(isBlockMode) {
    if (ns.state.tourPlaying) { stopAuto(); renderTourBar(); return; }
    ns.state.tourPlaying = true;
    renderTourBar();
    timerId = setInterval(() => {
      if (ns.state.view !== 'live') { stopAuto(); return; }
      if (isBlockMode) {
        if (!getBlockZoomInfo() || ns.state.blockStepIndex < 0) { stopAuto(); return; }
        stepBlockTour(1);
      } else {
        if (ns.state.tourIndex < 0) { stopAuto(); return; }
        stepTour(1);
      }
    }, 2600);
  }

  function renderBarControls(total, activeIdx, titles, onPrev, onNext, onAuto, onClose, onJump) {
    const dots = titles.map((t, i) => `<button type="button" class="tour-dot ${i === activeIdx ? 'active' : ''}" data-tour-step="${i}" title="${ns.escapeHtml(t)}"></button>`).join('');
    tourBarEl.querySelector('.tour-controls').innerHTML = `
      <div class="tour-dots">${dots}</div>
      <button type="button" id="tour-prev" title="Anterior (←)">←</button>
      <button type="button" id="tour-auto">${ns.state.tourPlaying ? 'Pausar' : 'Auto'}</button>
      <button type="button" id="tour-next" title="Siguiente (→)">→</button>
      <button type="button" id="tour-close" title="Cerrar recorrido">✕</button>`;
    document.getElementById('tour-prev').addEventListener('click', () => { stopAuto(); onPrev(); });
    document.getElementById('tour-next').addEventListener('click', () => { stopAuto(); onNext(); });
    document.getElementById('tour-auto').addEventListener('click', onAuto);
    document.getElementById('tour-close').addEventListener('click', onClose);
    tourBarEl.querySelectorAll('[data-tour-step]').forEach((dot) => {
      dot.addEventListener('click', () => { stopAuto(); onJump(Number(dot.dataset.tourStep)); });
    });
  }

  function renderBlockTourBar(info) {
    if (ns.state.blockStepKey !== info.key) {
      stopAuto();
      ns.state.blockStepKey = info.key;
      ns.state.blockStepIndex = info.list.length ? 0 : -1;
    }
    if (ns.state.blockStepIndex >= info.list.length) ns.state.blockStepIndex = info.list.length ? 0 : -1;
    if (ns.updateBlockZoomStep) ns.updateBlockZoomStep();

    const idx = ns.state.blockStepIndex;
    const item = idx >= 0 ? info.list[idx] : null;
    tourBtn.classList.toggle('active', ns.state.tourIndex >= 0);
    tourBarEl.classList.toggle('hidden', !item);
    if (!item) return;

    const clean = String(item.title || '').replace(/^\d+\.\s*/, '');
    const parsed = ns.parseFileInfo ? ns.parseFileInfo(item.file) : { fileName: item.file || '' };
    const shortFile = parsed.fileName.split('/').pop();
    const loc = shortFile ? ` (${shortFile}${item.line ? `:${item.line}` : ''})` : '';
    const titles = info.list.map((it, i) => `${i + 1}. ${String(it.title || '').replace(/^\d+\.\s*/, '')}`);
    const trace = ns.getBlockTrace ? ns.getBlockTrace(info.blk.id, ns.state.drawerTab, idx) : null;
    const detailHtml = trace && ns.renderXrayHtml ? ns.renderXrayHtml(trace) : `<span>${ns.escapeHtml(`${item.desc || ''}${loc}`)}</span>`;

    tourBarEl.innerHTML = `
      <div class="tour-info">
        <strong>${ns.escapeHtml(`${info.blk.title} · ${idx + 1}/${info.list.length} — ${clean}`)}</strong>
        ${detailHtml}
      </div>
      <div class="tour-controls"></div>`;
    renderBarControls(info.list.length, idx, titles, () => stepBlockTour(-1), () => stepBlockTour(1), () => toggleAutoPlay(true), () => setBlockStep(-1), (n) => setBlockStep(n));
  }

  function renderTourBar() {
    if (ns.isBlockZoomActive && ns.isBlockZoomActive() && ns.state.drawerTab === 'ops') {
      stopAuto(); tourBarEl.classList.add('hidden'); return;
    }
    const blockInfo = getBlockZoomInfo();
    if (blockInfo) { renderBlockTourBar(blockInfo); return; }
    if (ns.state.blockStepKey) {
      stopAuto(); ns.state.blockStepKey = ''; ns.state.blockStepIndex = -1;
      if (ns.hoverUiSubcard) ns.hoverUiSubcard(null, '');
    }

    const steps = getSteps();
    const active = ns.state.view === 'live' && ns.state.tourIndex >= 0 && Boolean(steps[ns.state.tourIndex]);
    tourBtn.classList.toggle('active', active);
    tourBarEl.classList.toggle('hidden', !active);
    if (!active) return;

    const current = steps[ns.state.tourIndex];
    const titles = steps.map((s, i) => s.title || `Paso ${i + 1}`);
    const flowTrace = ns.state.selectedFlowId && ns.getFlowStepTrace ? ns.getFlowStepTrace(ns.state.selectedFlowId, ns.state.tourIndex) : null;
    const xrayHtml = flowTrace && ns.renderXrayHtml ? ns.renderXrayHtml(flowTrace) : '';
    tourBarEl.innerHTML = `
      <div class="tour-info">
        <strong>${ns.escapeHtml(current.title)}</strong>
        <span>${ns.escapeHtml(current.text)}</span>
        ${xrayHtml}
      </div>
      <div class="tour-controls"></div>`;
    renderBarControls(steps.length, ns.state.tourIndex, titles, () => stepTour(-1), () => stepTour(1), () => toggleAutoPlay(false), () => stopTour(), (n) => { ns.state.tourIndex = n; ns.renderApp(); });
  }

  Object.assign(ns, { startTour, toggleTour, stopTour, stepTour, stepBlockTour, setBlockStep, renderTourBar });
})(window.MapaArq);
