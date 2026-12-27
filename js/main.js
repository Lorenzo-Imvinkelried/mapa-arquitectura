window.MapaArq = window.MapaArq || {};

(function (ns) {
  const liveStageEl = document.getElementById('live-stage');
  const day1StageEl = document.getElementById('day1-stage');
  const infraStageEl = document.getElementById('infra-stage');
  const liveBtn = document.getElementById('view-live');
  const day1Btn = document.getElementById('view-day1');
  const infraBtn = document.getElementById('view-infra');
  const viewSwitchEl = document.getElementById('view-switch');
  const searchBtn = document.getElementById('open-search');
  const promptTopBtn = document.getElementById('open-prompt-top');
  const moreBtn = document.getElementById('toggle-more');
  const moreMenuEl = document.getElementById('more-menu');
  const tourBtn = document.getElementById('toggle-tour');
  const simBtn = document.getElementById('open-sim');
  const uiPreviewBtn = document.getElementById('toggle-ui-preview');
  const historyBtn = document.getElementById('toggle-history');
  const themeBtn = document.getElementById('toggle-theme');
  const ideBtn = document.getElementById('toggle-ide');
  const historyCloseBtn = document.getElementById('history-close');
  const historyModalEl = document.getElementById('history-modal');
  const diagramCanvasEl = document.getElementById('diagram-canvas');

  function closeMore() {
    if (!moreMenuEl) return;
    moreMenuEl.classList.add('hidden');
    if (moreBtn) moreBtn.setAttribute('aria-expanded', 'false');
  }

  function applyMeta() {
    const m = ns.META || {};
    document.title = m.pageTitle || m.projectTitle || 'Mapa de Arquitectura';
    document.getElementById('brand-title').textContent = m.projectTitle || 'Arquitectura';
    liveBtn.textContent = m.liveViewLabel || 'Mapa';
    if (day1Btn) day1Btn.textContent = m.day1ViewLabel || 'Día 1';
    infraBtn.textContent = m.infraViewLabel || 'Infra';
    if (tourBtn) tourBtn.querySelector('span').textContent = m.tourButtonLabel || 'Recorrido guiado';
    if (uiPreviewBtn) uiPreviewBtn.textContent = m.uiPreviewButtonLabel || 'Interfaz';
    if (historyBtn) historyBtn.querySelector('span').textContent = m.historyButtonLabel || 'Historial';
    document.getElementById('history-title').textContent = m.historyModalTitle || 'Historial';
    document.getElementById('history-subtitle').textContent = m.historyModalSubtitle || '';

    const hasDay1 = m.enableDay1 !== false && Boolean(ns.OPS && ns.OPS.quickstart);
    const hasInfra = m.enableInfraView !== false && Boolean(ns.INFRA_VIEW);
    const hasTour = m.enableTour !== false && Array.isArray(ns.TOUR) && ns.TOUR.length > 0;
    const hasHistory = m.enableHistory !== false && Array.isArray(ns.HISTORY) && ns.HISTORY.length > 0;

    if (day1Btn) day1Btn.classList.toggle('hidden', !hasDay1);
    infraBtn.classList.toggle('hidden', !hasInfra);
    viewSwitchEl.classList.toggle('hidden', !hasDay1 && !hasInfra);
    if (tourBtn) tourBtn.classList.toggle('hidden', !hasTour);
    if (historyBtn) historyBtn.classList.toggle('hidden', !hasHistory);
  }

  function renderApp() {
    const v = ns.state.view;
    liveBtn.classList.toggle('active', v === 'live');
    if (day1Btn) day1Btn.classList.toggle('active', v === 'day1');
    infraBtn.classList.toggle('active', v === 'infra');
    liveStageEl.classList.toggle('hidden', v !== 'live');
    if (day1StageEl) day1StageEl.classList.toggle('hidden', v !== 'day1');
    infraStageEl.classList.toggle('hidden', v !== 'infra');

    if (ns.renderFlowBar) ns.renderFlowBar();
    if (v === 'live') ns.renderLiveDiagram();
    else if (v === 'day1' && ns.renderDay1View) ns.renderDay1View();
    else if (v === 'infra') ns.renderInfraView();

    ns.renderDrawer();
    ns.renderTourBar();
    ns.renderHistory();
    if (ns.renderUiPreview) ns.renderUiPreview();
    if (ns.renderPromptModal) ns.renderPromptModal();
  }

  function switchView(next) {
    if (next !== 'live' && ns.state.tourIndex >= 0) ns.stopTour(true);
    ns.state.view = next;
    renderApp();
  }

  liveBtn.addEventListener('click', () => switchView('live'));
  if (day1Btn) day1Btn.addEventListener('click', () => switchView('day1'));
  infraBtn.addEventListener('click', () => switchView('infra'));
  if (searchBtn && ns.openSearch) searchBtn.addEventListener('click', ns.openSearch);
  if (promptTopBtn && ns.openPromptModal) {
    promptTopBtn.addEventListener('click', () => {
      const fl = ns.getActiveFlow && ns.getActiveFlow();
      const imp = ns.state.impactBlockId && ns.computeImpact ? ns.computeImpact(ns.state.impactBlockId) : null;
      const ids = imp ? [...imp.allNodes] : (fl ? (fl.nodes || []) : (ns.state.selectedId ? [ns.state.selectedId] : []));
      ns.openPromptModal({ blockIds: ids, flowId: fl ? fl.id : null, impactId: ns.state.impactBlockId });
    });
  }
  if (uiPreviewBtn && ns.toggleUiPreview) uiPreviewBtn.addEventListener('click', ns.toggleUiPreview);
  if (moreBtn && moreMenuEl) {
    moreBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = moreMenuEl.classList.toggle('hidden');
      moreBtn.setAttribute('aria-expanded', String(!open));
    });
    document.addEventListener('click', (e) => { if (!moreMenuEl.contains(e.target) && e.target !== moreBtn) closeMore(); });
  }
  if (tourBtn) tourBtn.addEventListener('click', () => { closeMore(); ns.state.view = 'live'; ns.toggleTour(); });
  if (historyBtn) historyBtn.addEventListener('click', () => { closeMore(); ns.state.historyOpen = !ns.state.historyOpen; ns.renderHistory(); });
  historyCloseBtn.addEventListener('click', () => { ns.state.historyOpen = false; ns.renderHistory(); });
  historyModalEl.addEventListener('click', (e) => { if (e.target === historyModalEl) { ns.state.historyOpen = false; ns.renderHistory(); } });

  diagramCanvasEl.addEventListener('click', () => {
    if (ns.state.selectedId || ns.state.selectedEdgeId) {
      ns.state.selectedId = null; ns.state.selectedEdgeId = null; renderApp();
    }
  });

  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (ns.state.searchOpen) ns.closeSearch(); else if (ns.openSearch) ns.openSearch();
      return;
    }
    if (ns.state.simOpen) {
      if (e.key === 'Escape') { e.preventDefault(); ns.closeSimModal && ns.closeSimModal(); return; }
      const tag = e.target && e.target.tagName;
      if (tag === 'SELECT' || tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); ns.stepSim && ns.stepSim(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); ns.stepSim && ns.stepSim(-1); }
      else if (e.key.toLowerCase() === 'r') { e.preventDefault(); ns.resetSim && ns.resetSim(); }
      return;
    }
    if (e.key === 'Escape') {
      closeMore();
      if (ns.state.searchOpen && ns.closeSearch) ns.closeSearch();
      else if (ns.state.promptOpen && ns.closePromptModal) ns.closePromptModal();
      else if (ns.state.historyOpen) { ns.state.historyOpen = false; ns.renderHistory(); }
      else if (ns.state.uiPreviewMode === 'modal' && ns.closeUiPreview) ns.closeUiPreview();
      else if (ns.state.impactBlockId && ns.clearImpact) ns.clearImpact();
      else if (ns.state.selectedId || ns.state.selectedEdgeId) {
        if (ns.state.selectedId && Array.isArray(ns.state.blockTrail) && ns.state.blockTrail.length > 1) {
          ns.state.blockTrail.pop();
          ns.state.selectedId = ns.state.blockTrail[ns.state.blockTrail.length - 1];
        } else {
          ns.state.selectedId = null; ns.state.selectedEdgeId = null; ns.state.blockTrail = [];
        }
        renderApp();
      }
      else if (ns.state.tourIndex >= 0) ns.stopTour();
      else if (ns.state.selectedFlowId && ns.selectFlow) ns.selectFlow(null);
      else if (ns.state.uiPreviewMode === 'split' && ns.closeUiPreview) ns.closeUiPreview();
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      const tag = e.target && e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || ns.state.searchOpen || ns.state.promptOpen || ns.state.historyOpen) return;
      const delta = e.key === 'ArrowRight' ? 1 : -1;
      if (ns.isBlockZoomActive && ns.isBlockZoomActive()) { e.preventDefault(); ns.stepBlockTour && ns.stepBlockTour(delta); }
      else if (ns.state.tourIndex >= 0) { e.preventDefault(); ns.stepTour(delta); }
    }
  });

  function applyTheme(theme) {
    const mode = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', mode);
    const lbl = document.getElementById('theme-val');
    if (lbl) lbl.textContent = mode === 'dark' ? 'Oscuro' : 'Claro';
    try { localStorage.setItem('mapa-arq-theme', mode); } catch (_) {}
  }
  function applyIde(ide, persist) {
    const info = ns.getIdeInfo ? ns.getIdeInfo(ide) : { id: 'antigravity-ide', label: 'Antigravity IDE' };
    ns.state.ideScheme = info.id;
    const lbl = document.getElementById('ide-val');
    if (lbl) lbl.textContent = info.label;
    if (persist) { try { localStorage.setItem('mapa-arq-ide-pref', info.id); } catch (_) {} }
  }

  let savedTheme = 'dark', savedIde = (ns.META && ns.META.ideScheme) || 'antigravity-ide';
  try { savedTheme = localStorage.getItem('mapa-arq-theme') || 'dark'; savedIde = localStorage.getItem('mapa-arq-ide-pref') || savedIde; } catch (_) {}
  applyTheme(savedTheme); applyIde(savedIde, false);
  if (simBtn && ns.openSimModal) simBtn.addEventListener('click', ns.openSimModal);
  if (themeBtn) themeBtn.addEventListener('click', () => applyTheme(document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light'));
  if (ideBtn) ideBtn.addEventListener('click', () => {
    const list = ns.IDE_LIST || [];
    const idx = list.findIndex((x) => x.id === ns.state.ideScheme);
    const next = list[(idx + 1) % list.length];
    if (next) { applyIde(next.id, true); renderApp(); }
  });

  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => { if (ns.state.view === 'live') requestAnimationFrame(ns.renderArrows); }).observe(diagramCanvasEl);
  window.addEventListener('resize', () => { if (ns.state.view === 'live') ns.renderArrows(); });

  ns.renderApp = renderApp;
  applyMeta();
  renderApp();
})(window.MapaArq);
