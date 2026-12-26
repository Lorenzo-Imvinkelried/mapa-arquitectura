window.MapaArq = window.MapaArq || {};

/**
 * Análisis de impacto ("¿Qué rompo si toco esto?"):
 * Calcula dependencias directas (1 salto), indirectas (2+ saltos), caminos y tests afectados.
 */
(function (ns) {
  function computeImpact(originId) {
    if (!originId || !ns.getBlock(originId)) return null;
    const conns = Array.isArray(ns.CONNECTIONS) ? ns.CONNECTIONS : [];
    const direct = new Set();
    const indirect = new Set();
    const edgeIds = new Set();

    // Vecinos directos que llaman a origin (e.to === origin) o reciben contratos críticos
    const queue = [];
    conns.forEach((e) => {
      if (e.to === originId && e.from !== originId) {
        direct.add(e.from);
        edgeIds.add(e.id);
        queue.push({ id: e.from, depth: 1 });
      }
    });
    // Si es un nodo entrada (sin callers), revisamos sus dependientes salientes
    if (direct.size === 0) {
      conns.forEach((e) => {
        if (e.from === originId && e.to !== originId) {
          direct.add(e.to);
          edgeIds.add(e.id);
          queue.push({ id: e.to, depth: 1 });
        }
      });
    }

    const visited = new Set([originId, ...direct]);
    while (queue.length > 0) {
      const cur = queue.shift();
      conns.forEach((e) => {
        if (e.to === cur.id && !visited.has(e.from)) {
          visited.add(e.from);
          indirect.add(e.from);
          edgeIds.add(e.id);
          queue.push({ id: e.from, depth: cur.depth + 1 });
        }
      });
    }

    const flows = (ns.FLOWS || []).filter((f) => Array.isArray(f.nodes) && f.nodes.includes(originId));
    const notes = ns.OPS && ns.OPS.blockNotes && ns.OPS.blockNotes[originId];
    const testCmd = (notes && notes.testCmd) || (ns.OPS && ns.OPS.quickstart && ns.OPS.quickstart.testCmd) || '';

    return {
      originId,
      direct,
      indirect,
      allNodes: new Set([originId, ...direct, ...indirect]),
      edges: edgeIds,
      flows,
      rules: (notes && notes.rules) || [],
      testCmd
    };
  }

  function startImpact(blockId) {
    if (!blockId || !ns.getBlock(blockId)) return;
    if (ns.state.tourIndex >= 0 && ns.stopTour) ns.stopTour(true);
    ns.state.view = 'live';
    ns.state.selectedFlowId = null;
    ns.state.selectedId = null;
    ns.state.selectedEdgeId = null;
    ns.state.impactBlockId = blockId;
    ns.renderApp();
  }

  function clearImpact() {
    ns.state.impactBlockId = null;
    ns.renderApp();
  }

  function renderImpactDrawer(drawerEl) {
    const info = computeImpact(ns.state.impactBlockId);
    const origin = info && ns.getBlock(info.originId);
    if (!info || !origin) return false;

    const listBlocks = (ids, tone) => {
      const arr = [...ids].map((id) => ns.getBlock(id)).filter(Boolean);
      if (!arr.length) return '<span class="conn-empty">Ninguno</span>';
      return arr.map((b) => `<button type="button" class="conn-btn" data-imp-open="${ns.escapeHtml(b.id)}"><strong>${ns.escapeHtml(b.title)}</strong><span>${tone}</span></button>`).join('');
    };

    const flowsHtml = info.flows.length
      ? info.flows.map((f) => `<button type="button" class="conn-btn" data-imp-flow="${ns.escapeHtml(f.id)}"><strong>${ns.escapeHtml(f.title)}</strong><span>${ns.escapeHtml(f.entry || '')}</span></button>`).join('')
      : '<span class="conn-empty">Sin caminos registrados</span>';

    const rulesHtml = info.rules.length
      ? `<div class="edge-section err"><div class="edge-sec-title">Invariantes que no podés romper</div><ul class="edge-list">${info.rules.map((r) => `<li>${ns.escapeHtml(r)}</li>`).join('')}</ul></div>`
      : '';

    const testHtml = info.testCmd
      ? `<div class="edge-section ok"><div class="edge-sec-title">Validación obligatoria antes de commitear</div><pre class="edge-code">${ns.escapeHtml(info.testCmd)}</pre></div>`
      : '';

    drawerEl.classList.remove('hidden');
    drawerEl.style.setProperty('--svc-color', 'var(--err)');
    drawerEl.innerHTML = `
      <div class="drawer-head">
        <div>
          <span class="drawer-badge">Análisis de impacto</span>
          <h2 class="drawer-title">Si cambiás ${ns.escapeHtml(origin.title)}</h2>
          <p class="drawer-summary">${info.direct.size} directos · ${info.indirect.size} indirectos · ${info.flows.length} caminos pasan por acá.</p>
        </div>
        <button type="button" class="drawer-close" id="imp-close" title="Salir (Esc)">✕</button>
      </div>
      <button type="button" id="imp-prompt-btn" class="ui-drawer-cta">Copiar contexto de impacto para IA</button>
      ${rulesHtml}
      ${testHtml}
      <div class="conn-group"><div class="conn-label" style="color:var(--err)">Impacto directo (${info.direct.size})</div><div class="conn-list">${listBlocks(info.direct, 'dependiente directo')}</div></div>
      <div class="conn-group"><div class="conn-label" style="color:var(--warn)">Impacto indirecto (${info.indirect.size})</div><div class="conn-list">${listBlocks(info.indirect, 'propagación')}</div></div>
      <div class="conn-group"><div class="conn-label out">Caminos afectados (${info.flows.length})</div><div class="conn-list">${flowsHtml}</div></div>
    `;

    document.getElementById('imp-close').addEventListener('click', clearImpact);
    document.getElementById('imp-prompt-btn').addEventListener('click', () => {
      if (ns.openPromptModal) ns.openPromptModal({ blockIds: [...info.allNodes], flowId: null, impactId: info.originId });
    });
    drawerEl.querySelectorAll('[data-imp-open]').forEach((b) => b.addEventListener('click', () => {
      ns.state.impactBlockId = null; ns.state.selectedId = b.dataset.impOpen; ns.renderApp();
    }));
    drawerEl.querySelectorAll('[data-imp-flow]').forEach((b) => b.addEventListener('click', () => {
      ns.state.impactBlockId = null; if (ns.selectFlow) ns.selectFlow(b.dataset.impFlow);
    }));
    return true;
  }

  Object.assign(ns, { computeImpact, startImpact, clearImpact, renderImpactDrawer });
})(window.MapaArq);
