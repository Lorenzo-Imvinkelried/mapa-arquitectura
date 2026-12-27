window.MapaArq = window.MapaArq || {};

/**
 * Enrutador y dibujador de flechas SVG limpias sobre la grilla fija.
 * Incluye wrap automático a 2 líneas según espacio real y resolución de colisiones entre etiquetas.
 */
(function (ns) {
  function buildRoundedPath(points, radius = 10) {
    if (points.length < 2) return '';
    if (points.length === 2) return `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y}`;
    let d = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length - 1; i += 1) {
      const p = points[i - 1], c = points[i], n = points[i + 1];
      const d1 = Math.hypot(c.x - p.x, c.y - p.y), d2 = Math.hypot(n.x - c.x, n.y - c.y);
      const r = Math.min(radius, d1 / 2, d2 / 2);
      if (r < 1) { d += ` L ${c.x} ${c.y}`; continue; }
      d += ` L ${c.x - ((c.x - p.x) / d1) * r} ${c.y - ((c.y - p.y) / d1) * r} Q ${c.x} ${c.y} ${c.x + ((n.x - c.x) / d2) * r} ${c.y + ((n.y - c.y) / d2) * r}`;
    }
    const last = points[points.length - 1];
    return `${d} L ${last.x} ${last.y}`;
  }

  function relRect(el, cr) {
    const r = el.getBoundingClientRect();
    return {
      left: r.left - cr.left, right: r.right - cr.left, top: r.top - cr.top, bottom: r.bottom - cr.top,
      w: r.width, h: r.height, cx: r.left - cr.left + r.width / 2, cy: r.top - cr.top + r.height / 2
    };
  }

  function inferRoute(b1, b2) {
    if (!b1 || !b2) return 'h';
    const dc = b2.col - b1.col, dr = b2.row - b1.row;
    if (dr === 0) return dc >= 0 ? 'h' : 'h-left';
    if (dc === 0) return dr >= 0 ? 'v' : 'v-up';
    if (dr > 0 && dc > 0) return dc > 1 ? 'right-then-down' : 'bottom-right-elbow';
    if (dr > 0 && dc < 0) return dc < -1 ? 'left-then-down' : 'bottom-left-elbow';
    return 'h';
  }

  function computeGeometry(route, r1, r2) {
    if (route === 'h') {
      return { points: [{ x: r1.right + 2, y: r1.cy }, { x: r2.left - 4, y: r2.cy }], labelPos: { x: (r1.right + r2.left) / 2, y: r1.cy }, maxW: Math.max(66, r2.left - r1.right + 18), horiz: true };
    }
    if (route === 'h-left') {
      return { points: [{ x: r1.left - 2, y: r1.cy }, { x: r2.right + 4, y: r2.cy }], labelPos: { x: (r1.left + r2.right) / 2, y: r1.cy }, maxW: Math.max(66, r1.left - r2.right + 18), horiz: true };
    }
    if (route === 'v') {
      return { points: [{ x: r1.cx, y: r1.bottom + 2 }, { x: r2.cx, y: r2.top - 4 }], labelPos: { x: r1.cx, y: (r1.bottom + r2.top) / 2 }, maxW: Math.max(88, Math.min(r1.w, r2.w) - 10), horiz: false };
    }
    if (route === 'v-up') {
      return { points: [{ x: r1.cx, y: r1.top - 2 }, { x: r2.cx, y: r2.bottom + 4 }], labelPos: { x: r1.cx, y: (r1.top + r2.bottom) / 2 }, maxW: Math.max(88, Math.min(r1.w, r2.w) - 10), horiz: false };
    }
    if (route === 'right-then-down') {
      return { points: [{ x: r1.right + 2, y: r1.cy }, { x: r2.cx, y: r1.cy }, { x: r2.cx, y: r2.top - 4 }], labelPos: { x: (r1.right + r2.cx) / 2, y: r1.cy }, maxW: 130, horiz: false };
    }
    if (route === 'left-then-down') {
      return { points: [{ x: r1.left - 2, y: r1.cy }, { x: r2.cx, y: r1.cy }, { x: r2.cx, y: r2.top - 4 }], labelPos: { x: (r1.left + r2.cx) / 2, y: r1.cy }, maxW: 130, horiz: false };
    }
    if (route === 'bottom-left-elbow' || route === 'bottom-right-elbow') {
      const exitX = route === 'bottom-left-elbow' ? r1.left + r1.w * 0.2 : r1.right - r1.w * 0.2;
      const midY = (r1.bottom + r2.top) / 2;
      return {
        points: [{ x: exitX, y: r1.bottom + 2 }, { x: exitX, y: midY }, { x: r2.cx, y: midY }, { x: r2.cx, y: r2.top - 4 }],
        labelPos: { x: (exitX + r2.cx) / 2, y: midY }, maxW: 140, horiz: false
      };
    }
    return computeGeometry('h', r1, r2);
  }

  function splitTwoLines(label, maxW, forceWrap) {
    const s = String(label || '').trim();
    const estW = s.length * 5.7 + 14;
    if ((!forceWrap && estW <= maxW) || s.length <= 11 || !s.includes(' ')) return [s];
    const mid = Math.floor(s.length / 2);
    let best = -1, bestDist = Infinity;
    for (let i = 1; i < s.length - 1; i += 1) {
      if (s[i] === ' ') {
        const d = Math.abs(i - mid);
        if (d < bestDist) { bestDist = d; best = i; }
      }
    }
    return best > 0 ? [s.slice(0, best).trim(), s.slice(best + 1).trim()] : [s];
  }

  function boxesOverlap(a, b, pad = 4) {
    return !(a.x + a.w + pad <= b.x || b.x + b.w + pad <= a.x || a.y + a.h + pad <= b.y || b.y + b.h + pad <= a.y);
  }

  function resolveLabelBox(cx, cy, w, h, placed, cw, ch) {
    const clamp = (x, y) => ({
      x: Math.max(4, Math.min(cw - w - 4, x - w / 2)),
      y: Math.max(4, Math.min(ch - h - 4, y - h / 2)),
      w, h
    });
    const offsets = [[0, 0], [0, -16], [0, 16], [0, -30], [0, 30], [-18, 0], [18, 0], [0, -44], [0, 44]];
    for (const [dx, dy] of offsets) {
      const cand = clamp(cx + dx, cy + dy);
      if (!placed.some((p) => boxesOverlap(cand, p))) return cand;
    }
    return clamp(cx, cy);
  }

  function drawArrows(canvasEl, svgEl, cardEls, highlight) {
    const cr = canvasEl.getBoundingClientRect();
    if (!cr.width || !cr.height) return;
    svgEl.setAttribute('width', String(cr.width));
    svgEl.setAttribute('height', String(cr.height));
    svgEl.innerHTML = svgEl.querySelector('defs').outerHTML;

    const svgNs = 'http://www.w3.org/2000/svg';
    const conns = ns.getVisibleConnections ? ns.getVisibleConnections() : (ns.CONNECTIONS || []);
    const selEdge = ns.state && ns.state.selectedEdgeId;
    const sorted = [...conns].sort((a, b) => {
      const aAct = (a.id === selEdge ? 2 : 0) + (highlight.edges && highlight.edges.has(a.id) ? 1 : 0);
      const bAct = (b.id === selEdge ? 2 : 0) + (highlight.edges && highlight.edges.has(b.id) ? 1 : 0);
      return aAct - bAct;
    });

    const placed = [];
    sorted.forEach((edge) => {
      const fromEl = cardEls.get(edge.from), toEl = cardEls.get(edge.to);
      if (!fromEl || !toEl) return;

      const r1 = relRect(fromEl, cr), r2 = relRect(toEl, cr);
      const route = !edge.route || edge.route === 'auto' ? inferRoute(ns.getBlock(edge.from), ns.getBlock(edge.to)) : edge.route;
      const { points, labelPos, maxW, horiz } = computeGeometry(route, r1, r2);

      const isSel = edge.id === selEdge;
      const isTour = highlight.mode === 'tour' && highlight.edges.has(edge.id);
      const isFlow = (highlight.mode === 'flow' || highlight.mode === 'impact') && highlight.edges.has(edge.id);
      const isOut = highlight.mode === 'focus' && edge.from === highlight.focusId;
      const isIn = highlight.mode === 'focus' && edge.to === highlight.focusId;
      const isDimmed = Boolean(!isSel && highlight.edges && !highlight.edges.has(edge.id));

      const group = document.createElementNS(svgNs, 'g');
      group.setAttribute('class', 'arrow-group' + (isDimmed ? ' dimmed' : '') + (isSel ? ' selected-edge' : '')
        + (isTour ? ' active-tour' : '') + (isFlow ? ' active-flow' : '') + (isOut ? ' active-out' : '') + (isIn ? ' active-in' : ''));
      const dStr = buildRoundedPath(points, 10);

      const hit = document.createElementNS(svgNs, 'path');
      hit.setAttribute('d', dStr); hit.setAttribute('class', 'arrow-hit'); group.appendChild(hit);

      const path = document.createElementNS(svgNs, 'path');
      path.setAttribute('d', dStr); path.setAttribute('class', 'arrow-path');
      const marker = isSel ? '#arrow-edge' : isTour ? '#arrow-tour' : isFlow ? '#arrow-flow' : isOut ? '#arrow-out' : isIn ? '#arrow-in' : '#arrow-default';
      path.setAttribute('marker-end', `url(${marker})`);
      group.appendChild(path);

      const rect = document.createElementNS(svgNs, 'rect');
      rect.setAttribute('class', 'arrow-label-bg');
      group.appendChild(rect);

      const text = document.createElementNS(svgNs, 'text');
      text.setAttribute('class', 'arrow-label-text');
      const lines = splitTwoLines(edge.label, maxW, horiz && edge.label.length > 11);
      const tspans = lines.map((ln) => {
        const ts = document.createElementNS(svgNs, 'tspan');
        ts.textContent = ln;
        text.appendChild(ts);
        return ts;
      });
      group.appendChild(text);
      svgEl.appendChild(group);

      let measuredW = 0;
      tspans.forEach((ts) => {
        const w = ts.getComputedTextLength ? ts.getComputedTextLength() : ts.textContent.length * 5.7;
        if (w > measuredW) measuredW = w;
      });
      const labelW = Math.max(54, Math.ceil(measuredW) + 14);
      const labelH = lines.length > 1 ? 30 : 21;
      const box = resolveLabelBox(labelPos.x, labelPos.y, labelW, labelH, placed, cr.width, cr.height);
      placed.push(box);

      rect.setAttribute('x', box.x); rect.setAttribute('y', box.y);
      rect.setAttribute('width', box.w); rect.setAttribute('height', box.h);
      const tx = box.x + box.w / 2;
      if (lines.length === 1) {
        tspans[0].setAttribute('x', tx); tspans[0].setAttribute('y', box.y + box.h / 2 + 0.5);
      } else {
        tspans[0].setAttribute('x', tx); tspans[0].setAttribute('y', box.y + 10);
        tspans[1].setAttribute('x', tx); tspans[1].setAttribute('y', box.y + 21.5);
      }

      group.addEventListener('click', (ev) => {
        ev.stopPropagation();
        ns.state.impactBlockId = null;
        ns.state.selectedEdgeId = ns.state.selectedEdgeId === edge.id ? null : edge.id;
        ns.state.selectedId = null;
        ns.renderApp();
      });
    });
    if (ns.syncSvgPackets) ns.syncSvgPackets(svgEl);
  }

  ns.drawArrows = drawArrows;
  ns._splitTwoLines = splitTwoLines;
  ns._resolveLabelBox = resolveLabelBox;
})(window.MapaArq);
