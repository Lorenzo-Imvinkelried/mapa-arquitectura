window.MapaArq = window.MapaArq || {};

/**
 * Modal Simulador estilo Grafo en 2 tiempos por paso:
 * 1) Al apretar → aparece el dato COMPLETO estático para leerlo con calma.
 * 2) Al volver a apretar → se dispara lentamente (1.8s) por la arista (ida/vuelta); otro → acelera.
 */
(function (ns) {
  const modalEl = document.getElementById('sim-modal');
  const BASE_DUR = 1800;
  let scenario = null, stepIdx = 0, phase = 'arrived', flight = null, autoOn = false, autoWait = 0;

  function stopFlight() { if (flight && flight.raf) cancelAnimationFrame(flight.raf); flight = null; }
  function stopAuto() { autoOn = false; if (autoWait) { clearTimeout(autoWait); autoWait = 0; } }
  function hidePacketCard() { const c = document.getElementById('sim-pkt-card'); if (c) c.classList.add('hidden'); }

  function placeCard(x, y) {
    const stage = document.getElementById('sim-stage'), card = document.getElementById('sim-pkt-card');
    if (!stage || !card) return;
    const sr = stage.getBoundingClientRect(), scale = Math.min(sr.width / 1000, sr.height / 400);
    const px = (sr.width - 1000 * scale) / 2 + x * scale, py = (sr.height - 400 * scale) / 2 + y * scale;
    const hw = Math.min(176, (card.offsetWidth || 250) / 2 + 8), hh = Math.min(96, (card.offsetHeight || 64) / 2 + 8);
    card.style.left = `${Math.max(hw, Math.min(sr.width - hw, px)).toFixed(1)}px`;
    card.style.top = `${Math.max(hh, Math.min(sr.height - hh, py)).toFixed(1)}px`;
  }

  function showPacketCard(step, isStaged) {
    const card = document.getElementById('sim-pkt-card');
    if (!card || !step) return;
    const isRet = step.dir === 'res';
    const tag = step.isErr ? (isStaged ? 'Error · Leer' : 'Error · Viajando') : isRet ? (isStaged ? '↩ Respuesta · Leer' : '↩ Volviendo...') : (isStaged ? '→ Ida · Leer' : '→ Viajando...');
    card.className = `sim-pkt-card${step.isErr ? ' err' : (isRet ? ' ret' : '')}${isStaged ? ' staged' : ''}`;
    card.innerHTML = `<div class="sim-pkt-head"><span class="sim-pkt-tag">${tag}</span><span class="sim-pkt-ep">${ns.escapeHtml(step.packetTag || '')}</span></div><pre class="sim-pkt-body">${ns.escapeHtml(step.packet || step.inData || '')}</pre>`;
    const pathEl = step.edgeIdx >= 0 ? document.querySelector(`#sim-svg [data-sim-edge="${step.edgeIdx}"] .sim-edge-path`) : null;
    if (pathEl && pathEl.getTotalLength) { const len = pathEl.getTotalLength(), pt = pathEl.getPointAtLength(step.reverse ? len * 0.92 : len * 0.08); placeCard(pt.x, pt.y); }
    else if (scenario && scenario.nodes[step.nodeIdx]) placeCard(scenario.nodes[step.nodeIdx].x, scenario.nodes[step.nodeIdx].y - 58);
  }

  function renderGraphSvg() {
    const svg = document.getElementById('sim-svg');
    if (!svg || !scenario || !ns.buildSimSvgHtml) return;
    svg.innerHTML = ns.buildSimSvgHtml(scenario);
    svg.querySelectorAll('[data-sim-node]').forEach((g) => g.addEventListener('click', () => {
      const hit = scenario.steps.findIndex((s) => s.nodeIdx === Number(g.dataset.simNode));
      if (hit >= 0) { stopAuto(); enterStep(hit, 'staged'); }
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
    const dirCls = step.isErr ? 'err' : isRet ? 'res' : 'req', dirLbl = step.isErr ? 'Error' : isRet ? '↩ Respuesta' : '→ Ida';
    const fireTxt = phase === 'flying' ? 'Acelerar (→)' : phase === 'staged' ? 'Enviar dato (→)' : (isLast ? 'Reiniciar (→)' : 'Ver siguiente dato (→)');

    el.innerHTML = `
      <div class="sim-foot-top">
        <div><span class="sim-step-count">Paso ${stepIdx + 1}/${total}</span><span class="sim-dir-pill ${dirCls}">${dirLbl}</span><span class="sim-step-title">${ns.escapeHtml(step.title)}</span></div>
        <div class="sim-btns"><button type="button" id="sim-prev" ${stepIdx <= 0 ? 'disabled' : ''}>← Anterior</button><button type="button" id="sim-fire" class="sim-fire-btn">${fireTxt}</button><button type="button" id="sim-auto">${autoOn ? 'Pausar' : 'Auto'}</button><button type="button" id="sim-reset" title="Reiniciar (R)">Reiniciar</button></div>
      </div>
      <div class="sim-payload-grid">
        <div class="sim-box in"><div class="sim-box-head"><span class="sim-box-lbl">${isRet ? 'Respuesta que vuelve' : 'Dato que viaja (Ida)'}</span></div><pre>${ns.escapeHtml(step.inData || '—')}</pre></div><div class="sim-box-arrow">→</div>
        <div class="sim-box op"><div class="sim-box-head"><span class="sim-box-lbl">Qué integra / hace</span>${locHtml}</div><pre>${ns.escapeHtml(step.op || '—')}</pre></div><div class="sim-box-arrow">→</div>
        <div class="sim-box ${step.isErr ? 'err' : 'out'}"><div class="sim-box-head"><span class="sim-box-lbl">${step.isErr ? 'Error / compensación' : 'Estado resultante'}</span></div><pre>${ns.escapeHtml(step.outData || '—')}</pre></div>
      </div>`;

    document.getElementById('sim-prev').addEventListener('click', () => { stopAuto(); stepSim(-1); });
    document.getElementById('sim-fire').addEventListener('click', () => { stopAuto(); stepSim(1); });
    document.getElementById('sim-auto').addEventListener('click', toggleAuto);
    document.getElementById('sim-reset').addEventListener('click', () => { stopAuto(); enterStep(0, 'arrived'); });
  }

  function applyGraphStates() {
    const svg = document.getElementById('sim-svg');
    if (!svg || !scenario) return;
    const step = scenario.steps[stepIdx], isRet = step.dir === 'res', arrived = phase === 'arrived';
    const visNodes = new Set(scenario.steps.slice(0, stepIdx).map((s) => s.nodeIdx));
    const visEdges = new Set(scenario.steps.slice(0, stepIdx).map((s) => s.edgeIdx).filter((i) => i >= 0));
    const originNode = step.edgeIdx >= 0 ? (step.reverse ? scenario.edges[step.edgeIdx].to : scenario.edges[step.edgeIdx].from) : step.nodeIdx;

    svg.querySelectorAll('[data-sim-edge]').forEach((g) => {
      const i = Number(g.dataset.simEdge), isCur = i === step.edgeIdx, isStg = isCur && phase === 'staged', isFly = isCur && phase !== 'staged';
      const isErr = isCur && step.isErr, isBack = isFly && isRet && !isErr, isFwd = isFly && !isRet && !isErr, isVis = visEdges.has(i) && !isCur;
      g.classList.toggle('staged', isStg); g.classList.toggle('ret', isStg && isRet);
      g.classList.toggle('firing', isFwd); g.classList.toggle('returning', isBack);
      g.classList.toggle('err', isErr); g.classList.toggle('visited', isVis);
      const p = g.querySelector('.sim-edge-path');
      if (p) p.setAttribute('marker-end', `url(#${isErr ? 'sim-arr-err' : (isFwd || (isStg && !isRet)) ? 'sim-arr-act' : (isBack || isVis || isStg) ? 'sim-arr-ok' : 'sim-arr'})`);
    });

    svg.querySelectorAll('[data-sim-node]').forEach((g) => {
      const i = Number(g.dataset.simNode), isAct = arrived ? i === step.nodeIdx : (phase === 'staged' && i === originNode);
      g.classList.toggle('active', isAct && !step.isErr); g.classList.toggle('err', isAct && step.isErr); g.classList.toggle('visited', visNodes.has(i) && !isAct);
    });
  }

  function triggerRipple(nodeIdx, isErr, isRet) {
    const g = document.querySelector(`#sim-svg [data-sim-node="${nodeIdx}"] .sim-ripple`);
    if (!g) return;
    g.classList.remove('pop', 'err', 'ret'); void g.getBoundingClientRect();
    if (isErr) g.classList.add('err'); else if (isRet) g.classList.add('ret');
    g.classList.add('pop');
  }

  function launchCurrentStep() {
    const step = scenario && scenario.steps[stepIdx];
    const pathEl = step && step.edgeIdx >= 0 ? document.querySelector(`#sim-svg [data-sim-edge="${step.edgeIdx}"] .sim-edge-path`) : null;
    if (!step || !pathEl || !pathEl.getTotalLength) { enterStep(stepIdx, 'arrived'); return; }

    stopFlight(); phase = 'flying'; applyGraphStates(); showPacketCard(step, false); updatePayloadPanel(step);
    const len = pathEl.getTotalLength(), rev = Boolean(step.reverse);
    const finish = () => {
      stopFlight(); phase = 'arrived'; hidePacketCard(); applyGraphStates();
      triggerRipple(step.nodeIdx, step.isErr, step.dir === 'res'); updatePayloadPanel(step); scheduleAutoNext();
    };
    flight = { progress: 0, speed: 1, lastTime: performance.now(), raf: 0, finish };
    const tick = (now) => {
      if (!flight) return;
      const dt = Math.min(60, Math.max(0, now - flight.lastTime)); flight.lastTime = now;
      flight.progress = Math.min(1, flight.progress + (dt * flight.speed) / BASE_DUR);
      const t = flight.progress, ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const pt = pathEl.getPointAtLength((rev ? 1 - ease : ease) * len);
      placeCard(pt.x, pt.y);
      if (t < 1) flight.raf = requestAnimationFrame(tick); else finish();
    };
    flight.raf = requestAnimationFrame(tick);
  }

  function scheduleAutoNext() {
    if (!autoOn || !ns.state.simOpen || !scenario) return;
    if (phase === 'staged') { autoWait = setTimeout(() => { if (autoOn && ns.state.simOpen) launchCurrentStep(); }, 1500); return; }
    if (stepIdx >= scenario.steps.length - 1) { stopAuto(); updatePayloadPanel(scenario.steps[stepIdx]); return; }
    autoWait = setTimeout(() => { if (autoOn && ns.state.simOpen) enterStep(stepIdx + 1, 'staged'); }, 800);
  }

  function enterStep(nextIdx, nextPhase) {
    if (!scenario || !scenario.steps.length) return;
    stopFlight(); if (autoWait) { clearTimeout(autoWait); autoWait = 0; }
    stepIdx = Math.max(0, Math.min(scenario.steps.length - 1, nextIdx));
    const step = scenario.steps[stepIdx];
    phase = (nextPhase === 'staged' && step.edgeIdx >= 0) ? 'staged' : 'arrived';
    applyGraphStates();
    if (phase === 'staged' || stepIdx === 0) showPacketCard(step, true); else hidePacketCard();
    updatePayloadPanel(step); scheduleAutoNext();
  }

  function stepSim(delta) {
    if (!scenario) return;
    if (delta > 0) {
      if (phase === 'flying' && flight) { if (flight.speed < 4) { flight.speed = 6.5; return; } flight.finish(); return; }
      if (phase === 'staged') { launchCurrentStep(); return; }
      if (stepIdx >= scenario.steps.length - 1) { enterStep(0, 'arrived'); return; }
      enterStep(stepIdx + 1, 'staged');
    } else if (delta < 0) {
      if (phase === 'flying' || phase === 'staged') { enterStep(Math.max(0, stepIdx - 1), 'arrived'); return; }
      if (stepIdx > 0) enterStep(stepIdx - 1, 'arrived');
    }
  }

  function toggleAuto() {
    if (autoOn) { stopAuto(); updatePayloadPanel(scenario.steps[stepIdx]); return; }
    autoOn = true;
    if (phase === 'staged') launchCurrentStep();
    else if (stepIdx >= scenario.steps.length - 1) enterStep(0, 'arrived');
    else if (phase === 'arrived') enterStep(stepIdx + 1, 'staged');
    updatePayloadPanel(scenario.steps[stepIdx]);
  }

  function renderModalShell() {
    if (!modalEl || !scenario) return;
    const flowPicker = scenario.mode === 'flow' && Array.isArray(ns.FLOWS)
      ? `<select id="sim-flow-sel" class="sim-select">${ns.FLOWS.map((f) => `<option value="${ns.escapeHtml(f.id)}"${f.id === scenario.flowId ? ' selected' : ''}>${ns.escapeHtml(`${f.method ? `${f.method} ` : ''}${f.title}`)}</option>`).join('')}</select>` : '';
    modalEl.innerHTML = `<div class="sim-card"><div class="sim-head"><div class="sim-head-left"><span class="sim-badge">Grafo en vivo</span><h2>${ns.escapeHtml(scenario.title)}</h2>${flowPicker}</div><div class="sim-head-right"><span class="sim-keys"><kbd>→</kbd>/<kbd>Espacio</kbd> leer → disparar (otro → acelera) · <kbd>←</kbd> volver · <kbd>R</kbd> reiniciar</span><button type="button" id="sim-close" class="drawer-close" title="Cerrar (Esc)">✕</button></div></div><div id="sim-stage" class="sim-stage"><svg id="sim-svg" class="sim-svg" viewBox="0 0 1000 400" preserveAspectRatio="xMidYMid meet"></svg><div id="sim-pkt-card" class="sim-pkt-card hidden"></div></div><div id="sim-foot" class="sim-foot"></div></div>`;
    document.getElementById('sim-close').addEventListener('click', closeSimModal);
    const sel = document.getElementById('sim-flow-sel');
    if (sel) sel.addEventListener('change', (e) => { stopAuto(); stopFlight(); e.target.blur(); scenario = ns.buildFlowScenario(e.target.value); stepIdx = 0; renderModalShell(); });
    renderGraphSvg(); enterStep(0, 'arrived');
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
  Object.assign(ns, { openSimModal, closeSimModal, stepSim, resetSim: () => { stopAuto(); enterStep(0, 'arrived'); } });
})(window.MapaArq);
