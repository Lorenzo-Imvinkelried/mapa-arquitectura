window.MapaArq = window.MapaArq || {};

/**
 * Vista "Día 1": lo esencial para arrancar en un repositorio desconocido en menos de 2 minutos.
 */
(function (ns) {
  const stageEl = document.getElementById('day1-stage');

  function renderCmdRow(label, cmd, idx) {
    if (!cmd) return '';
    return `
      <div class="d1-cmd-row">
        <div style="min-width:0">
          <span class="d1-cmd-label">${ns.escapeHtml(label)}</span>
          <code class="d1-cmd-code">${ns.escapeHtml(cmd)}</code>
        </div>
        <button type="button" data-d1-copy="${idx}">Copiar</button>
      </div>`;
  }

  function renderDay1View() {
    if (!stageEl) return;
    const ops = ns.OPS;
    if (!ops || !ops.quickstart) {
      stageEl.innerHTML = '<div class="d1-card"><div class="d1-head"><span>Día 1</span></div><p style="margin:0;font-size:0.8rem;color:var(--muted)">Agregá data/ops.js para activar la guía rápida de onboarding.</p></div>';
      return;
    }

    const qs = ops.quickstart;
    const cmds = [];
    const pushCmd = (label, cmd) => { if (cmd) { const i = cmds.length; cmds.push(cmd); return renderCmdRow(label, cmd, i); } return ''; };

    const cmdsHtml = [
      pushCmd('Levantar el proyecto', qs.runCmd),
      pushCmd('Correr verificación y tests', qs.testCmd),
      ...(qs.extraCmds || []).map((c) => pushCmd(c.label, c.cmd))
    ].join('');

    const envHtml = (qs.envVars || []).length
      ? `<ul class="d1-list">${qs.envVars.map((e) => `<li><code>${ns.escapeHtml(e.name)}</code> — ${ns.escapeHtml(e.desc)}</li>`).join('')}</ul>`
      : '<p style="margin:0;font-size:0.78rem;color:var(--muted)">Sin variables obligatorias.</p>';

    const invHtml = (ops.invariants || []).length
      ? `<ul class="d1-list">${ops.invariants.map((r) => `<li>${ns.escapeHtml(r)}</li>`).join('')}</ul>`
      : '';

    const critHtml = (qs.criticalFlows || []).map((cf) => {
      const f = ns.getFlow ? ns.getFlow(cf.flowId) : null;
      if (!f) return '';
      return `
        <button type="button" class="d1-flow-btn" data-d1-flow="${ns.escapeHtml(f.id)}">
          <div class="d1-flow-meta">
            <strong>${ns.escapeHtml(f.title)}</strong>
            <span>${ns.escapeHtml(cf.why || f.summary || '')}</span>
          </div>
          <span class="cmd-kind">Ver flujo →</span>
        </button>`;
    }).join('');

    const dbgItems = [];
    Object.entries(ops.blockNotes || {}).forEach(([bid, n]) => {
      const blk = ns.getBlock(bid);
      (n.debug || []).slice(0, 2).forEach((d) => dbgItems.push({ bid, blk, ...d }));
    });
    const dbgHtml = dbgItems.slice(0, 5).map((d) => `
      <button type="button" class="d1-flow-btn" data-d1-block="${ns.escapeHtml(d.bid)}">
        <div class="d1-flow-meta">
          <strong>${ns.escapeHtml(d.symptom)}</strong>
          <span>${ns.escapeHtml(d.where)} — ${ns.escapeHtml(d.fix)}</span>
        </div>
        <span class="cmd-kind">${ns.escapeHtml(d.blk ? d.blk.title : d.bid)}</span>
      </button>`).join('');

    stageEl.innerHTML = `
      <div class="d1-col">
        <section class="d1-card">
          <div class="d1-head"><span>1. Comandos clave (arranque y tests)</span><span>1 clic para copiar</span></div>
          ${cmdsHtml}
        </section>
        <section class="d1-card">
          <div class="d1-head"><span>2. Requisitos, flags y variables</span></div>
          ${envHtml}
        </section>
        ${invHtml ? `<section class="d1-card"><div class="d1-head"><span>3. Reglas de oro que no podés romper</span></div>${invHtml}</section>` : ''}
      </div>
      <div class="d1-col">
        <section class="d1-card">
          <div class="d1-head"><span>Flujos críticos para entender el negocio</span><span>clic → mapa</span></div>
          ${critHtml}
        </section>
        ${dbgHtml ? `<section class="d1-card"><div class="d1-head"><span>Si algo falla, dónde mirar primero</span><span>debugging</span></div>${dbgHtml}</section>` : ''}
      </div>`;

    stageEl.querySelectorAll('[data-d1-copy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const txt = cmds[Number(btn.dataset.d1Copy)];
        if (ns.copyText) ns.copyText(txt, btn);
      });
    });
    stageEl.querySelectorAll('[data-d1-flow]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ns.state.view = 'live';
        if (ns.selectFlow) ns.selectFlow(btn.dataset.d1Flow);
      });
    });
    stageEl.querySelectorAll('[data-d1-block]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ns.state.view = 'live';
        ns.state.selectedEdgeId = null;
        ns.state.selectedId = btn.dataset.d1Block;
        ns.renderApp();
      });
    });
  }

  ns.renderDay1View = renderDay1View;
})(window.MapaArq);
