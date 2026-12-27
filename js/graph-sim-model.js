window.MapaArq = window.MapaArq || {};

/**
 * Constructor de escenarios para el Simulador estilo Grafo (genérico para cualquier repo).
 * Genera recorridos completos de IDA (request) y VUELTA (respuesta) en orden real de pila DFS.
 */
(function (ns) {
  const W = 1000, H = 400;

  function placeOnCanvas(coords) {
    const cols = [...new Set(coords.map((c) => c.col))].sort((a, b) => a - b);
    const rows = [...new Set(coords.map((c) => c.row))].sort((a, b) => a - b);
    const padX = cols.length <= 2 ? 230 : 120, padY = rows.length === 1 ? H / 2 : 98;
    const spanX = cols.length > 1 ? (W - padX * 2) / (cols.length - 1) : 0;
    const spanY = rows.length > 1 ? (H - padY * 2) / (rows.length - 1) : 0;
    return coords.map((c) => ({
      x: Math.round(cols.length === 1 ? W / 2 : padX + cols.indexOf(c.col) * spanX),
      y: Math.round(rows.length === 1 ? H / 2 : padY + rows.indexOf(c.row) * spanY)
    }));
  }

  function cleanLbl(s) { return String(s || '').replace(/^\d+[a-z]?\s*·\s*/i, '').trim(); }
  function orderKey(lbl, i) {
    const m = String(lbl || '').match(/^(\d+)([a-z])?\s*·/i);
    return m ? Number(m[1]) * 10 + (m[2] ? m[2].toLowerCase().charCodeAt(0) - 96 : 0) : 500 + i;
  }

  function buildDfsRoundTrip(edges, rootIdx, onReq, onRes) {
    const used = new Set(), stack = new Set();
    function walk(u) {
      stack.add(u);
      edges.forEach((e, ei) => {
        if (e.from !== u || used.has(ei)) return;
        used.add(ei); onReq(e, ei);
        if (!stack.has(e.to)) walk(e.to);
        onRes(e, ei);
      });
      stack.delete(u);
    }
    walk(rootIdx);
    edges.forEach((e, ei) => { if (!used.has(ei)) { used.add(ei); onReq(e, ei); onRes(e, ei); } });
  }

  function fillReturnOps(resMeta, steps, nodes, rootIdx, endMsg) {
    resMeta.forEach(({ st, idx, from, to }) => {
      if (st.op) return;
      const nxt = steps.slice(idx + 1).find((s) => s.dir === 'req');
      st.op = from === rootIdx ? endMsg : (nxt ? `${nodes[from].label} recibe esto de ${nodes[to].label} y enseguida pasa a: ${nxt.op}` : `${nodes[from].label} recibe el dato de ${nodes[to].label} y lo devuelve`);
    });
  }

  function buildFlowScenario(flowId) {
    const flows = Array.isArray(ns.FLOWS) ? ns.FLOWS : [];
    const flow = flows.find((f) => f.id === flowId) || flows[0];
    if (!flow) return null;

    const blocks = (flow.nodes || []).map((id) => ns.getBlock(id)).filter(Boolean);
    const pts = placeOnCanvas(blocks.map((b) => ({ col: b.col || 1, row: b.row || 1 })));
    const idxById = new Map();
    const nodes = blocks.map((b, i) => {
      idxById.set(b.id, i);
      return { id: b.id, label: b.title, sub: b.badge || '', color: b.color || '#3b82f6', svg: ns.getBlockSceneSvg ? ns.getBlockSceneSvg(b) : '', x: pts[i].x, y: pts[i].y };
    });

    const allById = new Map([...(ns.CONNECTIONS || []), ...(flow.extraEdges || [])].map((e) => [e.id, e]));
    const edgeIds = [...new Set([...(flow.edges || []), ...(flow.extraEdges || []).map((e) => e.id)])];
    const ov = flow.edgeLabels || {};
    const edges = edgeIds.map((eid, i) => {
      const e = allById.get(eid);
      if (!e || !idxById.has(e.from) || !idxById.has(e.to)) return null;
      const lbl = ov[eid] || e.label || '';
      return { id: eid, from: idxById.get(e.from), to: idxById.get(e.to), label: lbl, order: orderKey(lbl, i) };
    }).filter(Boolean).sort((a, b) => a.order - b.order);

    const isErrFlow = /rollback|error|409|503/i.test(`${flow.id} ${flow.entry || ''}`);
    const fTraces = (ns.FLOW_STEP_TRACES && ns.FLOW_STEP_TRACES[flow.id]) || [];
    const rootIdx = edges.length ? edges[0].from : 0;
    const findTr = (eid, ei) => fTraces.find((_, ti) => flow.steps && flow.steps[ti] && (flow.steps[ti].edges || []).includes(eid)) || fTraces[Math.min(ei, fTraces.length - 1)] || null;

    const steps = [{
      nodeIdx: rootIdx, edgeIdx: -1, dir: 'req', reverse: false, isErr: false, at: '', line: 0,
      title: `Inicio en ${nodes[rootIdx] ? nodes[rootIdx].label : 'origen'}`,
      packetTag: cleanLbl(flow.entry || flow.title),
      packet: (flow.example && flow.example.in) || flow.entry || flow.title,
      inData: (flow.example && flow.example.in) || flow.entry || flow.title,
      op: 'Listo: apretá → para ver el dato estático y → otra vez para dispararlo',
      outData: (flow.example && flow.example.out) || flow.summary || ''
    }];

    const resMeta = [];
    buildDfsRoundTrip(edges, rootIdx, (e, ei) => {
      const c = ns.getEdgeContract ? ns.getEdgeContract(e.id, flow) : null, tr = findTr(e.id, ei);
      const err = isErrFlow && /falla|409|503|libera|revierte/i.test(e.label), inVal = (c && c.request) || (tr && tr.in) || e.label;
      steps.push({
        nodeIdx: e.to, edgeIdx: ei, dir: 'req', reverse: false, isErr: err, at: (tr && tr.at) || '', line: (tr && tr.line) || 0,
        title: `${nodes[e.from].label} → ${nodes[e.to].label} (${cleanLbl(e.label)})`, packetTag: cleanLbl((c && c.endpoint) || e.label),
        packet: inVal, inData: inVal, op: (tr && tr.op) || (c && c.endpoint) || (blocks[e.to] && blocks[e.to].summary) || '', outData: (c && c.response) || (tr && tr.out) || ''
      });
    }, (e, ei) => {
      const c = ns.getEdgeContract ? ns.getEdgeContract(e.id, flow) : null, tr = findTr(e.id, ei);
      const err = isErrFlow && /falla|409|503|libera|revierte/i.test(e.label), resp = (c && c.response) || (tr && tr.out) || 'OK';
      const st = {
        nodeIdx: e.from, edgeIdx: ei, dir: 'res', reverse: true, isErr: err, at: (tr && tr.at) || '', line: (tr && tr.line) || 0,
        title: `${nodes[e.to].label} devuelve a ${nodes[e.from].label}`, packetTag: `${nodes[e.to].label} → ${nodes[e.from].label}`,
        packet: resp, inData: resp, op: (tr && tr.retOp) || '', outData: e.from === rootIdx && flow.example ? flow.example.out : resp
      };
      steps.push(st); resMeta.push({ st, idx: steps.length - 1, from: e.from, to: e.to });
    });
    fillReturnOps(resMeta, steps, nodes, rootIdx, `Llega la respuesta final a ${nodes[rootIdx].label} y se la muestra al usuario`);

    return { mode: 'flow', flowId: flow.id, title: flow.title, nodes, edges, steps };
  }

  function buildBlockScenario(blockId, tab) {
    const blk = ns.getBlock(blockId);
    if (!blk) return null;
    const all = ns.getBlockFiles(blockId), activeTab = tab === 'infra' ? 'infra' : 'app';
    const items = activeTab === 'infra' ? all.infra : all.app;
    if (!items.length) return null;

    const layout = ns.buildSubMapLayout ? ns.buildSubMapLayout(blockId, activeTab, items) : { cols: items.length, rows: 1, pos: items.map((_, i) => ({ col: i + 1, row: 1 })), links: [] };
    const pts = placeOnCanvas(layout.pos);
    const nodes = items.map((it, i) => {
      const p = ns.parseFileInfo ? ns.parseFileInfo(it.file) : { fileName: it.file || '' };
      return { id: `${blockId}-${i}`, label: cleanLbl(it.title), sub: `${(p.fileName.split('/').pop() || p.fileName)}${it.line ? `:${it.line}` : ''}`, color: blk.color || '#3b82f6', svg: ns.getSubSceneSvg ? ns.getSubSceneSvg(it, blockId) : '', x: pts[i].x, y: pts[i].y };
    });

    const edges = (layout.links || []).map((lk, i) => ({ id: `sub-${i}`, from: lk.from, to: lk.to, label: lk.label || '' }));
    const traces = (ns.BLOCK_TRACES && ns.BLOCK_TRACES[blockId] && ns.BLOCK_TRACES[blockId][activeTab]) || [];
    const metaOf = (i) => {
      const it = items[i], tr = traces[i] || null, p = ns.parseFileInfo ? ns.parseFileInfo(it.file) : { fileName: it.file || '' };
      return { it, tr, at: (tr && tr.at) || p.fileName, line: (tr && tr.line) || it.line || 0, isErr: /exception|error|409|503/i.test(`${it.title} ${it.file}`) };
    };
    const m0 = metaOf(0);
    const in0 = (m0.tr && m0.tr.in) || `Entrada a ${nodes[0].label}`;
    const steps = [{
      nodeIdx: 0, edgeIdx: -1, dir: 'req', reverse: false, isErr: false, at: m0.at, line: m0.line,
      title: `Entrada en ${nodes[0].label}`, packetTag: nodes[0].label, packet: in0,
      inData: in0, op: (m0.tr && m0.tr.op) || m0.it.desc || '', outData: (m0.tr && m0.tr.out) || m0.it.desc || ''
    }];

    const resMeta = [];
    buildDfsRoundTrip(edges, 0, (e, ei) => {
      const m = metaOf(e.to), inVal = (m.tr && m.tr.in) || e.label;
      steps.push({
        nodeIdx: e.to, edgeIdx: ei, dir: 'req', reverse: false, isErr: m.isErr, at: m.at, line: m.line,
        title: `${nodes[e.from].label} → ${nodes[e.to].label}`, packetTag: cleanLbl(e.label) || nodes[e.to].label, packet: inVal,
        inData: inVal, op: (m.tr && m.tr.op) || m.it.desc || '', outData: (m.tr && m.tr.out) || m.it.desc || ''
      });
    }, (e, ei) => {
      const m = metaOf(e.to), resp = (m.tr && m.tr.out) || `Resultado de ${nodes[e.to].label}`;
      const st = {
        nodeIdx: e.from, edgeIdx: ei, dir: 'res', reverse: true, isErr: m.isErr, at: m.at, line: m.line,
        title: `${nodes[e.to].label} devuelve a ${nodes[e.from].label}`, packetTag: `${nodes[e.to].label} → ${nodes[e.from].label}`, packet: resp,
        inData: resp, op: (m.tr && m.tr.retOp) || '', outData: resp
      };
      steps.push(st); resMeta.push({ st, idx: steps.length - 1, from: e.from, to: e.to });
    });

    fillReturnOps(resMeta, steps, nodes, 0, `Termina el recorrido adentro de ${blk.title} y devuelve esta respuesta hacia afuera`);

    return { mode: 'block', blockId, title: `Interno: ${blk.title}`, nodes, edges, steps };
  }

  function edgeCurve(n1, n2, allEdges, idx) {
    const dx = n2.x - n1.x, dy = n2.y - n1.y, dist = Math.hypot(dx, dy) || 1, ux = dx / dist, uy = dy / dist;
    const sx = n1.x + ux * 35, sy = n1.y + uy * 35, ex = n2.x - ux * 39, ey = n2.y - uy * 39;
    const hasRev = allEdges.some((e, i) => i !== idx && e.from === allEdges[idx].to && e.to === allEdges[idx].from);
    const bend = hasRev ? 34 : (Math.abs(dy) > 30 && Math.abs(dx) > 30 ? 22 : 0);
    const mx = (sx + ex) / 2 - uy * bend, my = (sy + ey) / 2 + ux * bend;
    return { d: `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`, lx: (sx + 2 * mx + ex) / 4, ly: (sy + 2 * my + ey) / 4 };
  }

  function buildSimSvgHtml(scenario) {
    const mk = (id, fill) => `<marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="${fill}"></path></marker>`;
    const defs = `<defs>${mk('sim-arr', '#71717a')}${mk('sim-arr-ok', '#22c55e')}${mk('sim-arr-act', '#3b82f6')}${mk('sim-arr-err', '#f87171')}</defs>`;
    const edgesHtml = scenario.edges.map((e, i) => {
      const { d, lx, ly } = edgeCurve(scenario.nodes[e.from], scenario.nodes[e.to], scenario.edges, i);
      const lbl = e.label ? (e.label.length > 22 ? `${e.label.slice(0, 21)}…` : e.label) : '';
      const lw = Math.max(54, Math.round(lbl.length * 6.2 + 12));
      return `<g class="sim-edge" data-sim-edge="${i}"><path class="sim-edge-path" d="${d}" marker-end="url(#sim-arr)"/>${lbl ? `<rect class="sim-edge-lbl-bg" x="${(lx - lw / 2).toFixed(1)}" y="${(ly - 10).toFixed(1)}" width="${lw}" height="20"/><text class="sim-edge-lbl" x="${lx.toFixed(1)}" y="${(ly + 0.5).toFixed(1)}">${ns.escapeHtml(lbl)}</text>` : ''}</g>`;
    }).join('');
    const nodesHtml = scenario.nodes.map((n, i) => {
      const icon = n.svg ? n.svg.replace('<svg ', '<svg x="-19" y="-15" width="38" height="30" ') : '';
      return `<g class="sim-node" data-sim-node="${i}" transform="translate(${n.x},${n.y})" style="--node-c:${ns.escapeHtml(n.color)}"><circle class="sim-ripple" r="32"/><circle class="sim-node-ring" r="32"/><g class="sim-node-icon">${icon}</g><circle class="sim-node-done" cx="23" cy="-23" r="5"/><text class="sim-node-title" y="48">${ns.escapeHtml(n.label)}</text><text class="sim-node-sub" y="61">${ns.escapeHtml(n.sub)}</text></g>`;
    }).join('');
    return `${defs}<g>${edgesHtml}</g><g>${nodesHtml}</g>`;
  }

  Object.assign(ns, { buildFlowScenario, buildBlockScenario, buildSimSvgHtml });
})(window.MapaArq);
