window.MapaArq = window.MapaArq || {};

/**
 * Renderiza los bloques de Nivel 1 sobre la grilla fija definida en META.gridCols x META.gridRows.
 */
(function (ns) {
  const canvasEl = document.getElementById('diagram-canvas');
  const gridEl = document.getElementById('diagram-grid');
  const svgEl = document.getElementById('diagram-arrows');

  const cardEls = new Map();

  function getActiveHighlightSets() {
    const { tourIndex, selectedId, hoveredId } = ns.state;
    const steps = ns.getActiveTourSteps ? ns.getActiveTourSteps() : (ns.TOUR || []);

    if (tourIndex >= 0 && steps[tourIndex]) {
      const step = steps[tourIndex];
      return {
        mode: 'tour',
        nodes: new Set(step.nodes),
        edges: new Set(step.edges),
        focusId: null
      };
    }

    if (ns.state.impactBlockId && ns.computeImpact) {
      const imp = ns.computeImpact(ns.state.impactBlockId);
      if (imp) return { mode: 'impact', nodes: imp.allNodes, edges: imp.edges, focusId: null, impact: imp };
    }

    const flow = ns.getActiveFlow && ns.getActiveFlow();
    if (flow) {
      return {
        mode: 'flow',
        nodes: new Set(flow.nodes || []),
        edges: ns.getFlowEdgeIds(flow),
        focusId: null
      };
    }

    const conns = ns.getVisibleConnections ? ns.getVisibleConnections() : (ns.CONNECTIONS || []);
    if (ns.state.selectedEdgeId) {
      const edge = conns.find((e) => e.id === ns.state.selectedEdgeId);
      if (edge) {
        return { mode: 'edge', nodes: new Set([edge.from, edge.to]), edges: new Set([edge.id]), focusId: null };
      }
    }

    const focusId = selectedId || hoveredId;
    if (!focusId) {
      return { mode: 'none', nodes: null, edges: null, focusId: null };
    }

    const nodes = new Set([focusId]);
    const edges = new Set();
    conns.forEach((e) => {
      if (e.from === focusId || e.to === focusId) {
        edges.add(e.id);
        nodes.add(e.from);
        nodes.add(e.to);
      }
    });
    return { mode: 'focus', nodes, edges, focusId };
  }

  function renderCards() {
    gridEl.innerHTML = '';
    cardEls.clear();

    const meta = ns.META || {};
    gridEl.style.setProperty('--grid-cols', String(meta.gridCols || 4));
    gridEl.style.setProperty('--grid-rows', String(meta.gridRows || 3));

    const hl = getActiveHighlightSets();
    const uiCfg = ns.getUiPreviewConfig ? ns.getUiPreviewConfig() : null;

    (ns.BLOCKS || []).forEach((block) => {
      const files = ns.getBlockFiles(block.id);
      const count = files.app.length;
      const isUiBlock = Boolean(uiCfg && uiCfg.blockId === block.id);

      const el = document.createElement('button');
      el.type = 'button';
      el.className = `svc-card kind-${block.kind || 'app'}`;
      el.style.gridColumn = String(block.col);
      el.style.gridRow = String(block.row);
      el.style.setProperty('--svc-color', block.color || '#475569');

      if (ns.state.selectedId === block.id) el.classList.add('selected');
      if (hl.mode === 'tour' && hl.nodes.has(block.id)) el.classList.add('tour-active');
      if (hl.mode === 'flow' && hl.nodes.has(block.id)) el.classList.add('flow-active');
      if (hl.mode === 'impact' && hl.impact) {
        if (block.id === hl.impact.originId) el.classList.add('impact-origin');
        else if (hl.impact.direct.has(block.id)) el.classList.add('impact-direct');
        else if (hl.impact.indirect.has(block.id)) el.classList.add('impact-indirect');
      }
      if (hl.nodes && !hl.nodes.has(block.id)) el.classList.add('dimmed');

      let rightBadge = isUiBlock
        ? '<span class="ui-card-pill" data-open-ui="1" title="Abrir interfaz real interactiva">Ver UI →</span>'
        : `<span class="svc-files">${count} ${count === 1 ? 'pieza' : 'archivos'}</span>`;
      if (hl.mode === 'impact' && hl.impact) {
        if (block.id === hl.impact.originId) rightBadge = '<span class="impact-tag origin">ORIGEN</span>';
        else if (hl.impact.direct.has(block.id)) rightBadge = '<span class="impact-tag direct">DIRECTO</span>';
        else if (hl.impact.indirect.has(block.id)) rightBadge = '<span class="impact-tag indirect">INDIRECTO</span>';
      }

      el.innerHTML = `
        <div class="svc-top">
          <span class="svc-badge">${ns.escapeHtml(block.badge)}</span>
          ${rightBadge}
        </div>
        <div class="svc-title">${ns.escapeHtml(block.title)}</div>
        <div class="svc-summary">${ns.escapeHtml(block.summary)}</div>
        <div class="svc-foot">${ns.escapeHtml(block.foot)}</div>
      `;

      el.addEventListener('click', (event) => {
        event.stopPropagation();
        if (event.target.closest('[data-open-ui]') && ns.openUiPreview) {
          ns.openUiPreview('modal');
          return;
        }
        ns.state.impactBlockId = null;
        ns.state.selectedEdgeId = null;
        ns.state.selectedId = ns.state.selectedId === block.id ? null : block.id;
        ns.state.blockTrail = ns.state.selectedId ? [ns.state.selectedId] : [];
        ns.renderApp();
      });

      el.addEventListener('mouseenter', () => {
        if (ns.highlightUiBlock && ns.state.uiPreviewMode !== 'closed') ns.highlightUiBlock(block.id);
        if (!ns.state.selectedId && !ns.state.selectedEdgeId && !ns.state.selectedFlowId && ns.state.tourIndex < 0 && ns.state.hoveredId !== block.id) {
          ns.state.hoveredId = block.id;
          updateFocusStyles();
        }
      });

      el.addEventListener('mouseleave', () => {
        if (ns.highlightUiBlock && ns.state.uiPreviewMode !== 'closed') ns.highlightUiBlock(null);
        if (!ns.state.selectedId && !ns.state.selectedEdgeId && !ns.state.selectedFlowId && ns.state.tourIndex < 0 && ns.state.hoveredId === block.id) {
          ns.state.hoveredId = null;
          updateFocusStyles();
        }
      });

      gridEl.appendChild(el);
      cardEls.set(block.id, el);
    });
  }

  function renderArrows() {
    ns.drawArrows(canvasEl, svgEl, cardEls, getActiveHighlightSets());
  }

  function updateFocusStyles() {
    const hl = getActiveHighlightSets();
    cardEls.forEach((el, id) => {
      el.classList.toggle('selected', ns.state.selectedId === id);
      el.classList.toggle('tour-active', hl.mode === 'tour' && hl.nodes.has(id));
      el.classList.toggle('flow-active', hl.mode === 'flow' && hl.nodes.has(id));
      el.classList.toggle('dimmed', Boolean(hl.nodes && !hl.nodes.has(id)));
    });
    renderArrows();
  }

  function updateUiLinkedCards() {
    const linked = new Set(Array.isArray(ns.state.uiHoverBlocks) ? ns.state.uiHoverBlocks : []);
    cardEls.forEach((el, id) => { el.classList.toggle('ui-linked', linked.has(id)); });
  }

  function renderLiveDiagram() {
    const zoomOn = ns.renderBlockZoom ? ns.renderBlockZoom() : false;
    canvasEl.classList.toggle('hidden', zoomOn);
    if (zoomOn) return;
    renderCards();
    updateUiLinkedCards();
    requestAnimationFrame(renderArrows);
  }

  ns.renderLiveDiagram = renderLiveDiagram;
  ns.updateUiLinkedCards = updateUiLinkedCards;
  ns.renderArrows = renderArrows;
})(window.MapaArq);
