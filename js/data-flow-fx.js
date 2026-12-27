window.MapaArq = window.MapaArq || {};

/**
 * Capa visual para aprendices visuales:
 * 1) Paquetes animados viajando sobre las flechas SVG activas (entra en verde, sale en azul).
 * 2) Tira visual "ENTRA → QUÉ HACE (Archivo:línea ↗) → SALE" con salto directo al IDE.
 */
(function (ns) {
  const SVG_NS = 'http://www.w3.org/2000/svg';

  function addMovingPacket(parent, dStr, tone, beginSec) {
    const halo = document.createElementNS(SVG_NS, 'circle');
    halo.setAttribute('r', '7');
    halo.setAttribute('class', `flow-pkt-halo ${tone}`);
    const dot = document.createElementNS(SVG_NS, 'circle');
    dot.setAttribute('r', '3.8');
    dot.setAttribute('class', `flow-pkt ${tone}`);
    [halo, dot].forEach((el) => {
      const anim = document.createElementNS(SVG_NS, 'animateMotion');
      anim.setAttribute('dur', '1.45s');
      anim.setAttribute('repeatCount', 'indefinite');
      if (beginSec) anim.setAttribute('begin', `${beginSec}s`);
      anim.setAttribute('path', dStr);
      el.appendChild(anim);
      parent.appendChild(el);
    });
  }

  function syncSvgPackets(svgEl) {
    if (!svgEl || !svgEl.querySelectorAll) return;
    svgEl.querySelectorAll('.flow-pkt-layer').forEach((n) => n.remove());

    const active = [...svgEl.querySelectorAll('g.arrow-group')].filter((g) => (
      g.classList.contains('active-in') || g.classList.contains('active-out')
      || g.classList.contains('active-tour') || g.classList.contains('active-flow')
    ));
    if (!active.length) return;

    const layer = document.createElementNS(SVG_NS, 'g');
    layer.setAttribute('class', 'flow-pkt-layer');
    active.forEach((g) => {
      const path = g.querySelector('.arrow-path');
      const dStr = path && path.getAttribute('d');
      if (!dStr) return;
      const isFlowOnly = g.classList.contains('active-flow') && !g.classList.contains('active-tour');
      const tone = g.classList.contains('active-in') ? 'in' : (g.classList.contains('active-out') || isFlowOnly) ? 'out' : 'tour';
      addMovingPacket(layer, dStr, tone, 0);
      if (!isFlowOnly) addMovingPacket(layer, dStr, tone, 0.72);
    });
    svgEl.appendChild(layer);
  }

  function getBlockTrace(blockId, tab, idx) {
    const src = ns.BLOCK_TRACES && ns.BLOCK_TRACES[blockId] && ns.BLOCK_TRACES[blockId][tab];
    return Array.isArray(src) && src[idx] ? src[idx] : null;
  }

  function getFlowStepTrace(flowId, idx) {
    const src = ns.FLOW_STEP_TRACES && ns.FLOW_STEP_TRACES[flowId];
    return Array.isArray(src) && src[idx] ? src[idx] : null;
  }

  function renderXrayHtml(trace) {
    if (!trace) return '';
    const shortAt = trace.at ? String(trace.at).split('/').pop() : '';
    const ideUrl = trace.at && ns.buildIdeUrl ? ns.buildIdeUrl(trace.at, trace.line) : null;
    const ideLbl = ns.getIdeInfo ? ns.getIdeInfo().label : 'editor';
    const locLabel = shortAt ? `${shortAt}${trace.line ? `:${trace.line}` : ''}` : '';
    const locHtml = locLabel
      ? (ideUrl
        ? `<a class="xray-line-link" href="${ns.escapeHtml(ideUrl)}" title="Abrir línea exacta en ${ns.escapeHtml(ideLbl)}">${ns.escapeHtml(locLabel)} ↗</a>`
        : `<span class="xray-line-link">${ns.escapeHtml(locLabel)}</span>`)
      : '';
    return `
      <div class="xray-strip">
        <span class="xray-stage in"><span class="xray-tag">Entra</span><span class="xray-code">${ns.escapeHtml(trace.in || '')}</span></span>
        <span class="xray-arrow">→</span>
        <span class="xray-stage op"><span class="xray-tag">Hace</span><span class="xray-code">${ns.escapeHtml(trace.op || '')}</span>${locHtml}</span>
        <span class="xray-arrow">→</span>
        <span class="xray-stage out"><span class="xray-tag">Sale</span><span class="xray-code">${ns.escapeHtml(trace.out || '')}</span></span>
      </div>`;
  }

  Object.assign(ns, { syncSvgPackets, getBlockTrace, getFlowStepTrace, renderXrayHtml });
})(window.MapaArq);
