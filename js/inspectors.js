window.MapaArq = window.MapaArq || {};

/**
 * Inspectores enriquecidos:
 * 1) Panel de contrato al hacer clic en cualquier flecha (qué viaja, headers, respuesta y errores).
 * 2) Resumen de tablas, relaciones y estados en bloques de base de datos.
 * 3) Tira compacta "Entrada -> Salida" al seleccionar un camino.
 */
(function (ns) {
  function findVisibleEdge(edgeId) {
    const conns = ns.getVisibleConnections ? ns.getVisibleConnections() : (ns.CONNECTIONS || []);
    return conns.find((e) => e.id === edgeId) || (ns.CONNECTIONS || []).find((e) => e.id === edgeId) || null;
  }

  function renderFlowExampleHtml(flow) {
    if (!flow || !flow.example) return '';
    const inp = flow.example.in || '';
    const out = flow.example.out || '';
    if (!inp && !out) return '';
    return `
      <div class="flow-example">
        <span class="flow-ex-pill" title="${ns.escapeHtml(inp)}">
          <span class="flow-ex-tag">Entrada</span>
          <span class="flow-ex-code">${ns.escapeHtml(inp)}</span>
        </span>
        <span class="flow-ex-arrow" aria-hidden="true">→</span>
        <span class="flow-ex-pill out" title="${ns.escapeHtml(out)}">
          <span class="flow-ex-tag">Salida</span>
          <span class="flow-ex-code">${ns.escapeHtml(out)}</span>
        </span>
      </div>
    `;
  }

  function renderSchemaHtml(schema) {
    if (!schema) return '';
    const tablesHtml = (schema.tables || [])
      .map(
        (t) => `
          <div class="schema-table">
            <strong>${ns.escapeHtml(t.name)}</strong>
            <div class="schema-cols">${ns.escapeHtml(t.cols)}</div>
          </div>
        `
      )
      .join('');

    const relsHtml = (schema.relations || [])
      .map((r) => `<div class="schema-rel">↳ ${ns.escapeHtml(r)}</div>`)
      .join('');

    const statesHtml = (schema.states || [])
      .map(
        (s) => `
          <div class="schema-states">
            <span class="schema-rel">${ns.escapeHtml(s.label)}:</span>
            <span class="state-chip">${ns.escapeHtml(s.flow)}</span>
          </div>
        `
      )
      .join('');

    return `
      <div class="schema-box">
        <div class="schema-head">Estructura de datos y estados</div>
        ${tablesHtml}
        ${relsHtml}
        ${statesHtml}
      </div>
    `;
  }

  function renderEdgeDrawer(drawerEl) {
    const edge = findVisibleEdge(ns.state.selectedEdgeId);
    if (!edge) {
      drawerEl.classList.add('hidden');
      return;
    }

    const fromBlock = ns.getBlock(edge.from);
    const toBlock = ns.getBlock(edge.to);
    const flow = ns.getActiveFlow ? ns.getActiveFlow() : null;
    const contract = ns.getEdgeContract ? ns.getEdgeContract(edge.id, flow) : null;

    const protocol = (contract && contract.protocol) || 'Comunicación directa';
    const endpoint = contract && contract.endpoint;
    const headers = (contract && contract.headers) || [];
    const errors = (contract && contract.errors) || [];

    const codeSection = (title, value, tone) =>
      value
        ? `<div class="edge-section ${tone || ''}"><div class="edge-sec-title">${title}</div><pre class="edge-code">${ns.escapeHtml(value)}</pre></div>`
        : '';

    const headersHtml = headers.length
      ? `<div class="edge-section"><div class="edge-sec-title">Headers / contexto</div><div class="edge-pills">${headers.map((h) => `<span class="edge-pill">${ns.escapeHtml(h)}</span>`).join('')}</div></div>`
      : '';

    const errorsHtml = errors.length
      ? `<div class="edge-section err"><div class="edge-sec-title">Qué pasa si falla</div><ul class="edge-list">${errors.map((e) => `<li>${ns.escapeHtml(e)}</li>`).join('')}</ul></div>`
      : '';

    const codeOrigin = contract && (contract.sender || contract.receiver)
      ? `<div class="edge-section"><div class="edge-sec-title">En el código</div><pre class="edge-code">${ns.escapeHtml(contract.sender || '—')}  →  ${ns.escapeHtml(contract.receiver || '—')}</pre></div>`
      : '';

    const ctxNote = flow
      ? `<div class="edge-ctx-note">Camino activo: <strong>${ns.escapeHtml(flow.method ? `${flow.method} ${flow.entry}` : flow.title)}</strong></div>`
      : '';

    drawerEl.classList.remove('hidden');
    drawerEl.style.setProperty('--svc-color', 'var(--accent)');
    drawerEl.innerHTML = `
      <div class="drawer-head">
        <div>
          <span class="drawer-badge">${ns.escapeHtml(protocol)}</span>
          <h2 class="drawer-title">${ns.escapeHtml(edge.label)}</h2>
          <div class="edge-route-box">
            ${fromBlock ? `<button type="button" class="edge-jump" data-jump="${ns.escapeHtml(fromBlock.id)}">${ns.escapeHtml(fromBlock.title)}</button>` : ''}
            <span class="edge-route-arrow">→</span>
            ${toBlock ? `<button type="button" class="edge-jump" data-jump="${ns.escapeHtml(toBlock.id)}">${ns.escapeHtml(toBlock.title)}</button>` : ''}
          </div>
        </div>
        <button type="button" class="drawer-close" id="drawer-close" title="Cerrar (Esc)">✕</button>
      </div>
      ${ctxNote}
      ${codeSection('Operación / destino', endpoint)}
      ${headersHtml}
      ${codeSection('Qué viaja (Request / Entrada)', contract && contract.request)}
      ${codeSection('Qué vuelve (Response OK)', contract && contract.response, 'ok')}
      ${errorsHtml}
      ${codeOrigin}
    `;

    document.getElementById('drawer-close').addEventListener('click', (event) => {
      event.stopPropagation();
      ns.state.selectedEdgeId = null;
      ns.renderApp();
    });

    drawerEl.querySelectorAll('[data-jump]').forEach((btn) => {
      btn.addEventListener('click', (event) => {
        event.stopPropagation();
        ns.state.selectedEdgeId = null;
        ns.state.selectedId = btn.dataset.jump;
        ns.renderApp();
      });
    });
  }

  ns.renderFlowExampleHtml = renderFlowExampleHtml;
  ns.renderSchemaHtml = renderSchemaHtml;
  ns.renderEdgeDrawer = renderEdgeDrawer;
})(window.MapaArq);
