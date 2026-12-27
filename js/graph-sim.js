window.MapaArq = window.MapaArq || {};

/**
 * Modal Simulador estilo Grafo con ida (request azul) y vuelta (respuesta verde):
 * viaje lento legible (1.8s) y si apretás → / Espacio una 2da vez durante el viaje se apura.
 */
(function (ns) {
  const modalEl = document.getElementById('sim-modal');
  const BASE_DUR = 1800;
  let scenario = null, stepIdx = 0, flight = null, autoOn = false, autoWait = 0;

  function stopFlight() { if (flight && flight.raf) cancelAnimationFrame(flight.raf); flight = null; }
  function stopAuto() { autoOn = false; if (autoWait) { clearTimeout(autoWait); autoWait = 0; } }

  function renderGraphSvg() {
    const svg = document.getElementById('sim-svg');
    if (!svg || !scenario || !ns.buildSimSvgHtml) return;
    svg.innerHTML = ns.buildSimSvgHtml(scenario);
    svg.querySelectorAll('[data-sim-node]').forEach((g) => g.addEventListener('click', () => {
      const hit = scenario.steps.findIndex((s) => s.nodeIdx === Number(g.dataset.simNode));
      if (hit >= 0) { stopAuto(); goToStep(hit, true); }
    }));
  }

  function updatePayloadPanel(step) {
    const el = document.getElementById('sim-foot');
    if (!el || !scenario || !step) return;
    const total = scenario.steps.length, isLast = stepIdx >= total - 1, isRet = step.dir === 'res';
    const shortAt = step.at ? String(step.at).split('/').pop() : '';
    const ideUrl = step.at && ns.buildIdeUrl ? ns.buildIdeUrl(step.at, step.line) : null;
    const locTxt = shortAt ? `${shortAt}${step.line ? `:${step.line}` : ''}` : '';
    const locHtml = locTxt ? (ideUrl ? `<a class="xray-line-link" href="${ns.escapeHtml(ideUrl)}">${ns.escapeHtml(locTxt)} ↗</a>` : `<span class="xray-line-link">${ns.escapeHtml(locTxt)}</span>`) : '';
    const dirCls = step.isErr ? 'err' : isRet ? 'res' : 'req';
    const dirLbl = step.isErr ? 'Error' : isRet ? '↩ Respuesta' : '→ Ida';
    const fireTxt = flight ? 'Acelerar (→)' : (isLast ? 'Reiniciar (→)' : 'Disparar paso (→)');

    el.innerHTML = `
      <div class="sim-foot-top">
        <div><span class="sim-step-count">Paso ${stepIdx + 1}/${total}</span><span class="sim-dir-pill ${dirCls}">${dirLbl}</span><span class="sim-step-title">${ns.escapeHtml(step.title)}</span></div>
        <div class="sim-btns">
          <button type="button" id="sim-prev" ${stepIdx <= 0 ? 'disabled' : ''}>← Anterior</button>
          <button type="button" id="sim-fire" class="sim-fire-btn">${fireTxt}</button>
          <button type="button" id="sim-auto">${autoOn ? 'Pausar' : 'Auto'}</button>
          <button type="button" id="sim-reset" title="Reiniciar (R)">Reiniciar</button>
        </div>
      </div>
      <div class="sim-payload-grid">
        <div class="sim-box in"><div class="sim-box-head"><span class="sim-box-lbl">${isRet ? 'Respuesta que vuelve' : 'Dato que viaja (Ida)'}</span></div><pre>${ns.escapeHtml(step.inData || '—')}</pre></div>
        <div class="sim-box-arrow">→</div>
        <div class="sim-box op"><div class="sim-box-head"><span class="sim-box-lbl">Qué integra / hace</span>${locHtml}</div><pre>${ns.escapeHtml(step.op || '—')}</pre></div>
        <div class="sim-box-arrow">→</div>
        <div class="sim-box ${step.isErr ? 'err' : 'out'}"><div class="sim-box-head"><span class="sim-box-lbl">${step.isErr ? 'Error / compensación' : 'Estado resultante'}</span></div><pre>${ns.escapeHtml(step.outData || '—')}</pre></div>
      </div>`;

    document.getElementById('sim-prev').addEventListener('click', () => { stopAuto(); stepSim(-1); });
    document.getElementById('sim-fire').addEventListener('click', () => { stopAuto(); stepSim(1); });
    document.getElementById('sim-auto').addEventListener('click', toggleAuto);
    document.getElementById('sim-reset').addEventListener('click', () => { stopAuto(); goToStep(0, false); });
  }

  function applyGraphStates(activeEdgeIdx, arrived) {
    const svg = document.getElementById('sim-svg');
    if (!svg || !scenario) return;
    const step = scenario.steps[stepIdx], isRet = step.dir === 'res';
    const visNodes = new Set(scenario.steps.slice(0, stepIdx).map((s) => s.nodeIdx));
    const visEdges = new Set(scenario.steps.slice(0, stepIdx).map((s) => s.edgeIdx).filter((i) => i >= 0));

    svg.querySelectorAll('[data-sim-edge]').forEach((g) => {
      const i = Number(g.dataset.simEdge), isCur = i === activeEdgeIdx;
      const isErr = isCur && step.isErr, isBack = isCur && isRet && !isErr, isFwd = isCur && !isRet && !isErr;
      const isVis = visEdges.has(i) && !isCur;
      g.classList.toggle('firing', isFwd);
      g.classList.toggle('returning', isBack);
      g.classList.toggle('err', isErr);
      g.classList.toggle('visited', isVis);
      const p = g.querySelector('.sim-edge-path');
      if (p) p.setAttribute('marker-end', `url(#${isErr ? 'sim-arr-err' : isFwd ? 'sim-arr-act' : (isBack || isVis) ? 'sim-arr-ok' : 'sim-arr'})`);
    });

    svg.querySelectorAll('[data-sim-node]').forEach((g) => {
      const i = Number(g.dataset.simNode), isAct = arrived && i === step.nodeIdx;
      g.classList.toggle('active', isAct && !step.isErr);
      g.classList.toggle('err', isAct && step.isErr);
      g.classList.toggle('visited', visNodes.has(i) && !isAct);
    });
  }

  function triggerRipple(nodeIdx, isErr, isRet) {
    const g = document.querySelector(`#sim-svg [data-sim-node="${nodeIdx}"] .sim-ripple`);
    if (!g) return;
    g.classList.remove('pop', 'err', 'ret');
    void g.getBoundingClientRect();
    if (isErr) g.classList.add('err'); else if (isRet) g.classList.add('ret');
    g.classList.add('pop');
  }

  function animatePacket(step, onArrive) {
    stopFlight();
    const pkt = document.getElementById('sim-packet');
    const pathEl = document.querySelector(`#sim-svg [data-sim-edge="${step.edgeIdx}"] .sim-edge-path`);
    if (!pkt || !pathEl || !pathEl.getTotalLength) { onArrive(); return; }

    const txt = String(step.packet || 'JSON').slice(0, 26), w = Math.max(66, Math.round(txt.length * 6.5 + 22));
    pkt.setAttribute('class', `sim-pkt${step.isErr ? ' err' : (step.dir === 'res' ? ' ret' : '')}`);
    pkt.innerHTML = `<rect class="sim-pkt-bg" x="${-w / 2}" y="-12" width="${w}" height="24"/><circle class="sim-pkt-dot" cx="${-w / 2 + 10}" cy="0" r="3.2"/><text class="sim-pkt-txt" x="5" y="0.5">${ns.escapeHtml(txt)}</text>`;

    const len = pathEl.getTotalLength(), rev = Boolean(step.reverse);
    const finish = () => { stopFlight(); pkt.classList.add('hidden'); onArrive(); };
    flight = { progress: 0, speed: 1, lastTime: performance.now(), raf: 0, finish };

    const tick = (now) => {
      if (!flight) return;
      const dt = Math.min(60, Math.max(0, now - flight.lastTime));
      flight.lastTime = now;
      flight.progress = Math.min(1, flight.progress + (dt * flight.speed) / BASE_DUR);
      const t = flight.progress, ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const pt = pathEl.getPointAtLength((rev ? 1 - ease : ease) * len);
      pkt.setAttribute('transform', `translate(${pt.x.toFixed(1)},${pt.y.toFixed(1)})`);
      if (t < 1) flight.raf = requestAnimationFrame(tick); else finish();
    };
    flight.raf = requestAnimationFrame(tick);
  }

  function scheduleAutoNext() {
    if (!autoOn || !ns.state.simOpen || !scenario) return;
    if (stepIdx >= scenario.steps.length - 1) { stopAuto(); updatePayloadPanel(scenario.steps[stepIdx]); return; }
    autoWait = setTimeout(() => { if (autoOn && ns.state.simOpen) goToStep(stepIdx + 1, true); }, 850);
  }

  function goToStep(nextIdx, animate) {
    if (!scenario || !scenario.steps.length) return;
    stopFlight();
    if (autoWait) { clearTimeout(autoWait); autoWait = 0; }
    stepIdx = Math.max(0, Math.min(scenario.steps.length - 1, nextIdx));
    const step = scenario.steps[stepIdx];
    if (animate && step.edgeIdx >= 0) {
      applyGraphStates(step.edgeIdx, false);
      animatePacket(step, () => {
        applyGraphStates(step.edgeIdx, true);
        triggerRipple(step.nodeIdx, step.isErr, step.dir === 'res');
        updatePayloadPanel(step);
        scheduleAutoNext();
      });
      updatePayloadPanel(step);
    } else {
      const pkt = document.getElementById('sim-packet');
      if (pkt) pkt.classList.add('hidden');
      applyGraphStates(step.edgeIdx, true);
      updatePayloadPanel(step);
      if (animate) triggerRipple(step.nodeIdx, step.isErr, step.dir === 'res');
      scheduleAutoNext();
    }
  }

  function stepSim(delta) {
    if (!scenario) return;
    if (delta > 0 && flight) {
      if (flight.speed < 4) { flight.speed = 6.5; return; }
      flight.finish();
    }
    if (delta > 0 && stepIdx >= scenario.steps.length - 1) { goToStep(0, false); return; }
    if (delta < 0 && stepIdx <= 0) return;
    goToStep(stepIdx + delta, delta > 0);
  }

  function toggleAuto() {
    if (autoOn) { stopAuto(); updatePayloadPanel(scenario.steps[stepIdx]); return; }
    autoOn = true;
    if (stepIdx >= scenario.steps.length - 1) goToStep(0, false);
    else if (!flight) goToStep(stepIdx + 1, true);
    updatePayloadPanel(scenario.steps[stepIdx]);
  }

  function renderModalShell() {
    if (!modalEl || !scenario) return;
    const flowPicker = scenario.mode === 'flow' && Array.isArray(ns.FLOWS)
      ? `<select id="sim-flow-sel" class="sim-select">${ns.FLOWS.map((f) => `<option value="${ns.escapeHtml(f.id)}"${f.id === scenario.flowId ? ' selected' : ''}>${ns.escapeHtml(`${f.method ? `${f.method} ` : ''}${f.title}`)}</option>`).join('')}</select>` : '';
    modalEl.innerHTML = `<div class="sim-card"><div class="sim-head"><div class="sim-head-left"><span class="sim-badge">Grafo en vivo</span><h2>${ns.escapeHtml(scenario.title)}</h2>${flowPicker}</div><div class="sim-head-right"><span class="sim-keys"><kbd>→</kbd>/<kbd>Espacio</kbd> disparar (2da vez acelera) · <kbd>←</kbd> volver · <kbd>R</kbd> reiniciar</span><button type="button" id="sim-close" class="drawer-close" title="Cerrar (Esc)">✕</button></div></div><div class="sim-stage"><svg id="sim-svg" class="sim-svg" viewBox="0 0 1000 400" preserveAspectRatio="xMidYMid meet"></svg></div><div id="sim-foot" class="sim-foot"></div></div>`;
    document.getElementById('sim-close').addEventListener('click', closeSimModal);
    const sel = document.getElementById('sim-flow-sel');
    if (sel) sel.addEventListener('change', (e) => { stopAuto(); stopFlight(); e.target.blur(); scenario = ns.buildFlowScenario(e.target.value); stepIdx = 0; renderModalShell(); });
    renderGraphSvg();
    goToStep(0, false);
  }

  function openSimModal() {
    if (!modalEl) return;
    stopAuto(); stopFlight();
    scenario = (ns.isBlockZoomActive && ns.isBlockZoomActive()) ? ns.buildBlockScenario(ns.state.selectedId, ns.state.drawerTab) : ns.buildFlowScenario(ns.state.selectedFlowId);
    if (!scenario) return;
    stepIdx = 0; ns.state.simOpen = true; modalEl.classList.remove('hidden'); renderModalShell();
  }

  function closeSimModal() { stopAuto(); stopFlight(); ns.state.simOpen = false; if (modalEl) modalEl.classList.add('hidden'); }

  if (modalEl) modalEl.addEventListener('click', (e) => { if (e.target === modalEl) closeSimModal(); });
  Object.assign(ns, { openSimModal, closeSimModal, stepSim, resetSim: () => { stopAuto(); goToStep(0, false); } });
})(window.MapaArq);
