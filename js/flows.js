window.MapaArq = window.MapaArq || {};

/**
 * Selector interactivo de caminos / entradas y barra de análisis de impacto.
 */
(function (ns) {
  const flowBarEl = document.getElementById('flow-bar');

  function methodClass(method) {
    const key = String(method || '').toLowerCase().trim().split(/[\s/]+/)[0];
    return ['get', 'post', 'patch', 'put', 'delete', 'batch', 'cli', 'crud'].includes(key) ? `m-${key}` : '';
  }

  function getActiveFlow() { return ns.getFlow ? ns.getFlow(ns.state.selectedFlowId) : null; }

  function getActiveTourSteps() {
    const flow = getActiveFlow();
    if (flow && Array.isArray(flow.steps) && flow.steps.length > 0) return flow.steps;
    return Array.isArray(ns.TOUR) ? ns.TOUR : [];
  }

  function getVisibleConnections() {
    const base = Array.isArray(ns.CONNECTIONS) ? ns.CONNECTIONS : [];
    const flow = getActiveFlow();
    if (!flow) return base;
    const extras = Array.isArray(flow.extraEdges) ? flow.extraEdges : [];
    const hidden = new Set(Array.isArray(flow.hideEdges) ? flow.hideEdges : []);
    const extraPairs = new Set();
    extras.forEach((e) => { extraPairs.add(`${e.from}->${e.to}`); extraPairs.add(`${e.to}->${e.from}`); });
    const overrides = flow.edgeLabels || {};
    const filtered = base
      .filter((e) => !hidden.has(e.id) && !extraPairs.has(`${e.from}->${e.to}`))
      .map((e) => (overrides[e.id] ? { ...e, label: overrides[e.id] } : e));
    return [...filtered, ...extras];
  }

  function getFlowEdgeIds(flow) {
    if (!flow) return new Set();
    const ids = new Set(Array.isArray(flow.edges) ? flow.edges : []);
    (flow.extraEdges || []).forEach((e) => ids.add(e.id));
    return ids;
  }

  function buildOptionsHtml(flows, selectedId, allLabel) {
    const groups = new Map();
    flows.forEach((f) => { const g = f.group || ''; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(f); });
    let html = `<option value="">${ns.escapeHtml(allLabel)}</option>`;
    groups.forEach((items, groupName) => {
      const opts = items.map((f) => {
        const prefix = [f.method, f.entry].filter(Boolean).join(' ');
        const text = prefix ? `${prefix} — ${f.title}` : f.title;
        return `<option value="${ns.escapeHtml(f.id)}"${f.id === selectedId ? ' selected' : ''}>${ns.escapeHtml(text)}</option>`;
      }).join('');
      html += groupName ? `<optgroup label="${ns.escapeHtml(groupName)}">${opts}</optgroup>` : opts;
    });
    return html;
  }

  function selectFlow(flowId) {
    if (ns.state.tourIndex >= 0 && ns.stopTour) ns.stopTour(true);
    ns.state.selectedFlowId = flowId || null;
    ns.state.impactBlockId = null;
    ns.state.uiFocusSel = null;
    ns.state.selectedId = null;
    ns.state.selectedEdgeId = null;
    ns.state.hoveredId = null;
    ns.renderApp();
  }

  function renderImpactBar() {
    const imp = ns.state.impactBlockId && ns.computeImpact ? ns.computeImpact(ns.state.impactBlockId) : null;
    const origin = imp && ns.getBlock(imp.originId);
    if (!imp || !origin) return false;
    flowBarEl.classList.remove('has-flow');
    flowBarEl.classList.add('has-impact');
    flowBarEl.innerHTML = `
      <div class="flow-meta">
        <span class="flow-method m-delete">IMPACTO</span>
        <span class="flow-entry">${ns.escapeHtml(origin.title)}</span>
        <span class="flow-summary">${imp.direct.size} directos · ${imp.indirect.size} indirectos · ${imp.flows.length} caminos pasan por este bloque</span>
      </div>
      <div class="flow-actions">
        <button type="button" id="imp-bar-prompt" class="flow-step-btn">Prompt IA</button>
        <button type="button" id="imp-bar-clear" class="flow-clear-btn">Salir (Esc)</button>
      </div>`;
    document.getElementById('imp-bar-prompt').addEventListener('click', () => {
      if (ns.openPromptModal) ns.openPromptModal({ blockIds: [...imp.allNodes], impactId: imp.originId });
    });
    document.getElementById('imp-bar-clear').addEventListener('click', () => ns.clearImpact && ns.clearImpact());
    return true;
  }

  function renderFlowBar() {
    if (!flowBarEl) return;
    if (ns.state.view === 'live' && ns.renderBlockFlowBar && ns.renderBlockFlowBar(flowBarEl)) return;
    flowBarEl.classList.remove('has-block');
    const meta = ns.META || {};
    const flows = Array.isArray(ns.FLOWS) ? ns.FLOWS : [];
    const enabled = meta.enableFlows !== false && flows.length > 0 && ns.state.view === 'live';
    flowBarEl.classList.toggle('hidden', !enabled);
    if (!enabled) return;
    if (renderImpactBar()) return;
    flowBarEl.classList.remove('has-impact');

    const flow = getActiveFlow();
    const optionsHtml = buildOptionsHtml(flows, ns.state.selectedFlowId, meta.flowsAllLabel || 'Vista general');
    flowBarEl.classList.toggle('has-flow', Boolean(flow));

    const metaHtml = flow
      ? `<div class="flow-meta">
          ${flow.method ? `<span class="flow-method ${methodClass(flow.method)}">${ns.escapeHtml(flow.method)}</span>` : ''}
          ${flow.entry ? `<span class="flow-entry">${ns.escapeHtml(flow.entry)}</span>` : ''}
          <span class="flow-summary" title="${ns.escapeHtml(flow.summary || '')}">${ns.escapeHtml(flow.summary || '')}</span>
        </div>`
      : `<div class="flow-meta"><span class="flow-summary">Elegí un camino, tocá un bloque para ver sub-bloques o apretá Ctrl+K para buscar.</span></div>`;

    const hasSteps = flow && Array.isArray(flow.steps) && flow.steps.length > 0;
    const tourActive = ns.state.tourIndex >= 0;
    const uiCfg = ns.getUiPreviewConfig ? ns.getUiPreviewConfig() : null;
    const uiSplitActive = ns.state.uiPreviewMode === 'split';
    const actionsHtml = flow
      ? `<div class="flow-actions">
          ${uiCfg ? `<button type="button" id="flow-ui-btn" class="flow-ui-btn ${uiSplitActive ? 'active' : ''}">${uiSplitActive ? 'Ocultar UI' : 'Ver en UI'}</button>` : ''}
          ${hasSteps ? `<button type="button" id="flow-step-btn" class="flow-step-btn ${tourActive ? 'active' : ''}">${tourActive ? 'Salir paso a paso' : `Paso a paso (${flow.steps.length})`}</button>` : ''}
          <button type="button" id="flow-prompt-btn" class="flow-clear-btn">Prompt IA</button>
          <button type="button" id="flow-clear-btn" class="flow-clear-btn" title="Volver (Esc)">Vista general</button>
        </div>`
      : '';

    flowBarEl.innerHTML = `
      <div class="flow-picker">
        <label for="flow-select">${ns.escapeHtml(meta.flowsLabel || 'Camino')}:</label>
        <select id="flow-select" class="flow-select">${optionsHtml}</select>
      </div>
      ${metaHtml}${actionsHtml}
      ${ns.renderFlowExampleHtml ? ns.renderFlowExampleHtml(flow) : ''}`;

    document.getElementById('flow-select').addEventListener('change', (e) => selectFlow(e.target.value));
    const uiBtn = document.getElementById('flow-ui-btn');
    if (uiBtn && ns.setUiPreviewMode) uiBtn.addEventListener('click', () => ns.setUiPreviewMode(ns.state.uiPreviewMode === 'split' ? 'closed' : 'split'));
    const stepBtn = document.getElementById('flow-step-btn');
    if (stepBtn) stepBtn.addEventListener('click', () => ns.toggleTour && ns.toggleTour());
    const promptBtn = document.getElementById('flow-prompt-btn');
    if (promptBtn && ns.openPromptModal && flow) promptBtn.addEventListener('click', () => ns.openPromptModal({ blockIds: flow.nodes || [], flowId: flow.id }));
    const clearBtn = document.getElementById('flow-clear-btn');
    if (clearBtn) clearBtn.addEventListener('click', () => selectFlow(null));
  }

  Object.assign(ns, { getActiveFlow, getActiveTourSteps, getVisibleConnections, getFlowEdgeIds, selectFlow, renderFlowBar });
})(window.MapaArq);
