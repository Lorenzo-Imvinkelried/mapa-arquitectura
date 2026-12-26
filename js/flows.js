window.MapaArq = window.MapaArq || {};

/**
 * Selector interactivo de caminos / entradas (endpoints API, eventos, jobs CLI).
 * Permite elegir una entrada puntual para iluminar solo su recorrido y recorrerlo paso a paso.
 */
(function (ns) {
  const flowBarEl = document.getElementById('flow-bar');

  function methodClass(method) {
    const key = String(method || '').toLowerCase().trim().split(/[\s/]+/)[0];
    return ['get', 'post', 'patch', 'put', 'delete', 'batch', 'cli', 'crud'].includes(key) ? `m-${key}` : '';
  }

  function getActiveFlow() {
    return ns.getFlow ? ns.getFlow(ns.state.selectedFlowId) : null;
  }

  function getActiveTourSteps() {
    const flow = getActiveFlow();
    if (flow && Array.isArray(flow.steps) && flow.steps.length > 0) {
      return flow.steps;
    }
    return Array.isArray(ns.TOUR) ? ns.TOUR : [];
  }

  function getVisibleConnections() {
    const base = Array.isArray(ns.CONNECTIONS) ? ns.CONNECTIONS : [];
    const flow = getActiveFlow();
    if (!flow) return base;

    const extras = Array.isArray(flow.extraEdges) ? flow.extraEdges : [];
    const hidden = new Set(Array.isArray(flow.hideEdges) ? flow.hideEdges : []);
    const extraPairs = new Set();
    extras.forEach((e) => {
      extraPairs.add(`${e.from}->${e.to}`);
      extraPairs.add(`${e.to}->${e.from}`);
    });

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
    flows.forEach((f) => {
      const g = f.group || '';
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g).push(f);
    });

    let html = `<option value="">${ns.escapeHtml(allLabel)}</option>`;
    groups.forEach((items, groupName) => {
      const opts = items
        .map((f) => {
          const prefix = [f.method, f.entry].filter(Boolean).join(' ');
          const text = prefix ? `${prefix} — ${f.title}` : f.title;
          const sel = f.id === selectedId ? ' selected' : '';
          return `<option value="${ns.escapeHtml(f.id)}"${sel}>${ns.escapeHtml(text)}</option>`;
        })
        .join('');
      html += groupName ? `<optgroup label="${ns.escapeHtml(groupName)}">${opts}</optgroup>` : opts;
    });
    return html;
  }

  function selectFlow(flowId) {
    const nextId = flowId || null;
    if (ns.state.tourIndex >= 0 && ns.stopTour) {
      ns.stopTour(true);
    }
    ns.state.selectedFlowId = nextId;
    ns.state.selectedId = null;
    ns.state.selectedEdgeId = null;
    ns.state.hoveredId = null;
    ns.renderApp();
  }

  function renderFlowBar() {
    if (!flowBarEl) return;
    const meta = ns.META || {};
    const flows = Array.isArray(ns.FLOWS) ? ns.FLOWS : [];
    const enabled = meta.enableFlows !== false && flows.length > 0 && ns.state.view === 'live';

    flowBarEl.classList.toggle('hidden', !enabled);
    if (!enabled) return;

    const flow = getActiveFlow();
    const labelText = meta.flowsLabel || 'Entrada / Camino';
    const allLabel = meta.flowsAllLabel || 'Vista general (todo el sistema)';
    const optionsHtml = buildOptionsHtml(flows, ns.state.selectedFlowId, allLabel);

    flowBarEl.classList.toggle('has-flow', Boolean(flow));

    const metaHtml = flow
      ? `
        <div class="flow-meta">
          ${flow.method ? `<span class="flow-method ${methodClass(flow.method)}">${ns.escapeHtml(flow.method)}</span>` : ''}
          ${flow.entry ? `<span class="flow-entry">${ns.escapeHtml(flow.entry)}</span>` : ''}
          <span class="flow-summary" title="${ns.escapeHtml(flow.summary || '')}">${ns.escapeHtml(flow.summary || '')}</span>
        </div>
      `
      : `
        <div class="flow-meta">
          <span class="flow-summary">Elegí un endpoint o proceso para ver exactamente qué bloques y flechas recorre.</span>
        </div>
      `;

    const hasSteps = flow && Array.isArray(flow.steps) && flow.steps.length > 0;
    const tourActive = ns.state.tourIndex >= 0;
    const uiCfg = ns.getUiPreviewConfig ? ns.getUiPreviewConfig() : null;
    const uiSplitActive = ns.state.uiPreviewMode === 'split';
    const actionsHtml = flow
      ? `
        <div class="flow-actions">
          ${uiCfg ? `<button type="button" id="flow-ui-btn" class="flow-ui-btn ${uiSplitActive ? 'active' : ''}" title="Ver reacción en la interfaz real">🖥 ${uiSplitActive ? 'Ocultar UI' : 'Ver en UI'}</button>` : ''}
          ${hasSteps ? `<button type="button" id="flow-step-btn" class="flow-step-btn ${tourActive ? 'active' : ''}">${tourActive ? '⏸ Salir paso a paso' : `▶ Paso a paso (${flow.steps.length})`}</button>` : ''}
          <button type="button" id="flow-clear-btn" class="flow-clear-btn" title="Volver a vista general (Esc)">Vista general</button>
        </div>
      `
      : '';

    flowBarEl.innerHTML = `
      <div class="flow-picker">
        <label for="flow-select">${ns.escapeHtml(labelText)}:</label>
        <select id="flow-select" class="flow-select">${optionsHtml}</select>
      </div>
      ${metaHtml}
      ${actionsHtml}
      ${ns.renderFlowExampleHtml ? ns.renderFlowExampleHtml(flow) : ''}
    `;

    document.getElementById('flow-select').addEventListener('change', (e) => {
      selectFlow(e.target.value);
    });

    const uiBtn = document.getElementById('flow-ui-btn');
    if (uiBtn && ns.setUiPreviewMode) {
      uiBtn.addEventListener('click', () => {
        ns.setUiPreviewMode(ns.state.uiPreviewMode === 'split' ? 'closed' : 'split');
      });
    }

    const stepBtn = document.getElementById('flow-step-btn');
    if (stepBtn) {
      stepBtn.addEventListener('click', () => {
        if (ns.toggleTour) ns.toggleTour();
      });
    }

    const clearBtn = document.getElementById('flow-clear-btn');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => selectFlow(null));
    }
  }

  ns.getActiveFlow = getActiveFlow;
  ns.getActiveTourSteps = getActiveTourSteps;
  ns.getVisibleConnections = getVisibleConnections;
  ns.getFlowEdgeIds = getFlowEdgeIds;
  ns.selectFlow = selectFlow;
  ns.renderFlowBar = renderFlowBar;
})(window.MapaArq);
