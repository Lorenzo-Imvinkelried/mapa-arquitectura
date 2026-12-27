window.MapaArq = window.MapaArq || {};

/**
 * Motor genérico de mapa interno dentro de un bloque (Nivel 2):
 * calcula grilla, dibuja flechas SVG y actualiza el foco en vivo sin redibujar el DOM.
 */
(function (ns) {
  let resizeObs = null;
  let lastSize = { w: 0, h: 0 };

  function buildRoundedPath(points, radius = 9) {
    if (points.length < 2) return '';
    if (points.length === 2) return `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y}`;
    let d = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length - 1; i += 1) {
      const p = points[i - 1], c = points[i], n = points[i + 1];
      const d1 = Math.hypot(c.x - p.x, c.y - p.y), d2 = Math.hypot(n.x - c.x, n.y - c.y), r = Math.min(radius, d1 / 2, d2 / 2);
      d += r < 1 ? ` L ${c.x} ${c.y}` : ` L ${c.x - ((c.x - p.x) / d1) * r} ${c.y - ((c.y - p.y) / d1) * r} Q ${c.x} ${c.y} ${c.x + ((n.x - c.x) / d2) * r} ${c.y + ((n.y - c.y) / d2) * r}`;
    }
    return `${d} L ${points[points.length - 1].x} ${points[points.length - 1].y}`;
  }

  function relRect(el, cr) {
    const r = el.getBoundingClientRect();
    return { left: r.left - cr.left, right: r.right - cr.left, top: r.top - cr.top, bottom: r.bottom - cr.top, w: r.width, h: r.height, cx: r.left - cr.left + r.width / 2, cy: r.top - cr.top + r.height / 2 };
  }

  function inferRoute(p1, p2) {
    if (!p1 || !p2) return 'h';
    const dc = p2.col - p1.col, dr = p2.row - p1.row;
    if (dr === 0) return dc >= 0 ? 'h' : 'h-left';
    if (dc === 0) return dr >= 0 ? 'v' : 'v-up';
    if (dr > 0 && dc > 0) return dc > 1 ? 'right-then-down' : 'bottom-right-elbow';
    if (dr > 0 && dc < 0) return dc < -1 ? 'left-then-down' : 'bottom-left-elbow';
    return dc >= 0 ? 'h' : 'h-left';
  }

  function geom(route, r1, r2) {
    if (route === 'h') return { pts: [{ x: r1.right + 2, y: r1.cy }, { x: r2.left - 4, y: r2.cy }], lp: { x: (r1.right + r2.left) / 2, y: r1.cy }, maxW: Math.max(58, r2.left - r1.right + 14), horiz: true };
    if (route === 'h-left') return { pts: [{ x: r1.left - 2, y: r1.cy }, { x: r2.right + 4, y: r2.cy }], lp: { x: (r1.left + r2.right) / 2, y: r1.cy }, maxW: Math.max(58, r1.left - r2.right + 14), horiz: true };
    if (route === 'v') return { pts: [{ x: r1.cx, y: r1.bottom + 2 }, { x: r2.cx, y: r2.top - 4 }], lp: { x: r1.cx, y: (r1.bottom + r2.top) / 2 }, maxW: Math.max(96, Math.min(r1.w, r2.w) - 12), horiz: false };
    if (route === 'v-up') return { pts: [{ x: r1.cx, y: r1.top - 2 }, { x: r2.cx, y: r2.bottom + 4 }], lp: { x: r1.cx, y: (r1.top + r2.bottom) / 2 }, maxW: Math.max(96, Math.min(r1.w, r2.w) - 12), horiz: false };
    if (route === 'right-then-down') return { pts: [{ x: r1.right + 2, y: r1.cy }, { x: r2.cx, y: r1.cy }, { x: r2.cx, y: r2.top - 4 }], lp: { x: (r1.right + r2.cx) / 2, y: r1.cy }, maxW: 120, horiz: false };
    if (route === 'left-then-down') return { pts: [{ x: r1.left - 2, y: r1.cy }, { x: r2.cx, y: r1.cy }, { x: r2.cx, y: r2.top - 4 }], lp: { x: (r1.left + r2.cx) / 2, y: r1.cy }, maxW: 120, horiz: false };
    if (route === 'bottom-left-elbow' || route === 'bottom-right-elbow') {
      const ex = route === 'bottom-left-elbow' ? r1.left + r1.w * 0.24 : r1.right - r1.w * 0.24;
      const my = (r1.bottom + r2.top) / 2;
      return { pts: [{ x: ex, y: r1.bottom + 2 }, { x: ex, y: my }, { x: r2.cx, y: my }, { x: r2.cx, y: r2.top - 4 }], lp: { x: (ex + r2.cx) / 2, y: my }, maxW: 136, horiz: false };
    }
    return geom('h', r1, r2);
  }

  function centerOnMainGrid(cols, rows, pos, links) {
    const m = ns.META || {}, gc = Math.max(m.gridCols || 4, cols), gr = Math.max(m.gridRows || 3, rows);
    const oc = Math.floor((gc - cols) / 2), or = Math.floor((gr - rows) / 2);
    return { cols: gc, rows: gr, pos: pos.map((p) => ({ col: p.col + oc, row: p.row + or })), links };
  }

  function buildSubMapLayout(blockId, tab, items) {
    const n = items.length, cfg = ns.BLOCK_MAPS && ns.BLOCK_MAPS[blockId] && ns.BLOCK_MAPS[blockId][tab];
    if (cfg && Array.isArray(cfg.pos) && cfg.pos.length === n) {
      return centerOnMainGrid(cfg.cols || Math.max(...cfg.pos.map((p) => p.col)), cfg.rows || Math.max(...cfg.pos.map((p) => p.row)), cfg.pos, cfg.links || []);
    }
    const cols = n <= 1 ? 1 : (n <= 3 ? n : (n === 4 ? 2 : 3)), rows = Math.max(1, Math.ceil(n / cols));
    const pos = items.map((_, i) => ({ col: Math.floor(i / cols) % 2 === 1 ? (cols - (i % cols)) : ((i % cols) + 1), row: Math.floor(i / cols) + 1 }));
    const links = tab === 'app' ? items.slice(0, -1).map((_, i) => ({ from: i, to: i + 1, label: 'sigue →', route: 'auto' })) : [];
    return centerOnMainGrid(cols, rows, pos, links);
  }

  function getSubFocusNeighbors(layout, focusIdx) {
    const out = new Set();
    if (focusIdx < 0 || !layout) return out;
    layout.links.forEach((lk) => { if (lk.from === focusIdx) out.add(lk.to); if (lk.to === focusIdx) out.add(lk.from); });
    return out;
  }

  function activeSubFocusIdx() { return ns.state.blockStepIndex >= 0 ? ns.state.blockStepIndex : ns.state.blockHoverIdx; }

  function subDefsHtml() {
    const mk = (id, fill) => `<marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.2" markerHeight="6.2" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="${fill}"></path></marker>`;
    return `<defs>${mk('bz-arr-def', '#a3a3a3')}${mk('bz-arr-out', '#3b82f6')}${mk('bz-arr-in', '#22c55e')}</defs>`;
  }

  function styleSubArrowGroups(svgEl, focusIdx) {
    if (!svgEl) return;
    const hasFocus = focusIdx >= 0;
    [...svgEl.querySelectorAll('g.arrow-group[data-from]')].forEach((g) => {
      const isOut = hasFocus && Number(g.dataset.from) === focusIdx;
      const isIn = hasFocus && Number(g.dataset.to) === focusIdx;
      g.classList.toggle('active-out', isOut);
      g.classList.toggle('active-in', isIn);
      g.classList.toggle('dimmed', hasFocus && !isOut && !isIn);
      const path = g.querySelector('.arrow-path');
      if (path) path.setAttribute('marker-end', `url(#${isOut ? 'bz-arr-out' : isIn ? 'bz-arr-in' : 'bz-arr-def'})`);
      if (isOut || isIn) svgEl.appendChild(g);
    });
    if (ns.syncSvgPackets) ns.syncSvgPackets(svgEl);
  }

  function drawSubArrows(canvasEl, svgEl, layout, focusIdx) {
    if (!canvasEl || !svgEl || !layout) return;
    const cr = canvasEl.getBoundingClientRect();
    if (!cr.width || !cr.height) return;
    lastSize = { w: cr.width, h: cr.height };
    svgEl.setAttribute('width', String(cr.width));
    svgEl.setAttribute('height', String(cr.height));
    svgEl.innerHTML = subDefsHtml();

    const svgNs = 'http://www.w3.org/2000/svg';
    const cardMap = new Map();
    canvasEl.querySelectorAll('.sb-card[data-sb-idx]').forEach((el) => cardMap.set(Number(el.dataset.sbIdx), el));
    const placed = [], split = ns._splitTwoLines || ((s) => [s]), resolveBox = ns._resolveLabelBox;

    layout.links.forEach((lk) => {
      const e1 = cardMap.get(lk.from), e2 = cardMap.get(lk.to);
      if (!e1 || !e2) return;
      const r1 = relRect(e1, cr), r2 = relRect(e2, cr);
      const route = !lk.route || lk.route === 'auto' ? inferRoute(layout.pos[lk.from], layout.pos[lk.to]) : lk.route;
      const { pts, lp, maxW, horiz } = geom(route, r1, r2);

      const g = document.createElementNS(svgNs, 'g');
      g.setAttribute('class', 'arrow-group');
      g.dataset.from = String(lk.from);
      g.dataset.to = String(lk.to);
      const dStr = buildRoundedPath(pts, 9);

      const hit = document.createElementNS(svgNs, 'path');
      hit.setAttribute('d', dStr); hit.setAttribute('class', 'arrow-hit'); g.appendChild(hit);
      const path = document.createElementNS(svgNs, 'path');
      path.setAttribute('d', dStr); path.setAttribute('class', 'arrow-path');
      path.setAttribute('marker-end', 'url(#bz-arr-def)'); g.appendChild(path);

      if (lk.label) {
        const rect = document.createElementNS(svgNs, 'rect');
        rect.setAttribute('class', 'arrow-label-bg'); g.appendChild(rect);
        const text = document.createElementNS(svgNs, 'text');
        text.setAttribute('class', 'arrow-label-text');
        const lines = split(lk.label, maxW, horiz && lk.label.length > 12);
        const tspans = lines.map((ln) => { const ts = document.createElementNS(svgNs, 'tspan'); ts.textContent = ln; text.appendChild(ts); return ts; });
        g.appendChild(text); svgEl.appendChild(g);

        let mw = 0;
        tspans.forEach((ts) => { const w = ts.getComputedTextLength ? ts.getComputedTextLength() : ts.textContent.length * 5.6; if (w > mw) mw = w; });
        const lw = Math.max(48, Math.ceil(mw) + 12), lh = lines.length > 1 ? 28 : 20;
        const box = resolveBox ? resolveBox(lp.x, lp.y, lw, lh, placed, cr.width, cr.height) : { x: lp.x - lw / 2, y: lp.y - lh / 2, w: lw, h: lh };
        placed.push(box);
        rect.setAttribute('x', box.x); rect.setAttribute('y', box.y); rect.setAttribute('width', box.w); rect.setAttribute('height', box.h);
        const tx = box.x + box.w / 2;
        if (lines.length === 1) { tspans[0].setAttribute('x', tx); tspans[0].setAttribute('y', box.y + box.h / 2 + 0.5); }
        else { tspans[0].setAttribute('x', tx); tspans[0].setAttribute('y', box.y + 9.5); tspans[1].setAttribute('x', tx); tspans[1].setAttribute('y', box.y + 20); }
      } else {
        svgEl.appendChild(g);
      }

      g.addEventListener('click', (ev) => { ev.stopPropagation(); if (ns.setBlockStep) ns.setBlockStep(lk.to); });
    });

    styleSubArrowGroups(svgEl, focusIdx);
  }

  function renderBreadcrumbHtml(blockId) {
    const trail = Array.isArray(ns.state.blockTrail) && ns.state.blockTrail.length ? ns.state.blockTrail : [blockId];
    const items = trail.map((id, i) => {
      const b = ns.getBlock(id), isCur = i === trail.length - 1;
      return `<span class="bz-crumb-sep">›</span><button type="button" class="bz-crumb-btn${isCur ? ' current' : ''}" data-bz-crumb="${i}"${isCur ? ' disabled' : ''}>${ns.escapeHtml(b ? b.title : id)}</button>`;
    }).join('');
    return `<nav class="bz-crumb" aria-label="Ruta del mapa"><button type="button" id="bz-back" class="bz-crumb-btn" title="Volver al mapa general (Esc)">← Mapa general</button>${items}</nav>`;
  }

  function syncSubMapHighlight(zoomEl, layout) {
    if (!zoomEl || !layout) return;
    const focusIdx = activeSubFocusIdx();
    const linked = getSubFocusNeighbors(layout, focusIdx);
    zoomEl.querySelectorAll('.sb-card[data-sb-idx]').forEach((card) => {
      const i = Number(card.dataset.sbIdx), active = focusIdx >= 0 && i === focusIdx, isLinked = focusIdx >= 0 && !active && linked.has(i);
      card.classList.toggle('sb-active', active);
      card.classList.toggle('sb-linked', isLinked);
      card.classList.toggle('sb-dim', focusIdx >= 0 && !active && !isLinked);
    });
    const svg = zoomEl.querySelector('#bz-map-arrows');
    if (svg && svg.querySelector('g.arrow-group')) styleSubArrowGroups(svg, focusIdx);
    else drawSubArrows(zoomEl.querySelector('#bz-map-canvas'), svg, layout, focusIdx);
  }

  function observeSubMap(canvasEl, onResize) {
    if (resizeObs) resizeObs.disconnect();
    lastSize = { w: 0, h: 0 };
    if (!canvasEl || typeof ResizeObserver === 'undefined') return;
    resizeObs = new ResizeObserver(() => {
      const r = canvasEl.getBoundingClientRect();
      if (Math.abs(r.width - lastSize.w) > 1.5 || Math.abs(r.height - lastSize.h) > 1.5) requestAnimationFrame(onResize);
    });
    resizeObs.observe(canvasEl);
  }

  Object.assign(ns, { buildSubMapLayout, getSubFocusNeighbors, activeSubFocusIdx, drawSubArrows, renderBreadcrumbHtml, syncSubMapHighlight, observeSubMap });
})(window.MapaArq);
