window.MapaArq = window.MapaArq || {};

/**
 * Mapa de colores entre secciones de la UI clonada y los bloques de data/blocks.js.
 * Calcula también qué secciones exactas de la UI participan en el camino activo.
 */
(function (ns) {
  function resolveUiRegions(cfg) {
    const raw = (cfg && Array.isArray(cfg.blockRegions) && cfg.blockRegions)
      || (Array.isArray(ns.UI_PREVIEW_REGIONS) ? ns.UI_PREVIEW_REGIONS : []);
    return raw.map((r) => {
      const blk = ns.getBlock ? ns.getBlock(r.blockId) : null;
      return {
        sel: r.sel,
        blockId: r.blockId,
        extraBlocks: Array.isArray(r.extraBlocks) ? r.extraBlocks : [],
        color: r.color || (blk && blk.color) || '#3b82f6',
        label: (blk && blk.title) || r.blockId,
        tag: r.tag || (blk && blk.title) || r.blockId
      };
    });
  }

  function resolveStepZones(zones) {
    return (Array.isArray(zones) ? zones : []).map((z) => {
      const blk = z.blockId && ns.getBlock ? ns.getBlock(z.blockId) : null;
      return { ...z, color: z.color || (blk && blk.color) || undefined };
    });
  }

  function computeFlowUiSelectors(cfg, flowId) {
    if (!cfg || !flowId) return [];
    const sels = new Set();
    const fs = cfg.flowStates && cfg.flowStates[flowId];
    if (fs) {
      (fs.uiSels || []).forEach((s) => sels.add(s));
      (fs.steps || []).forEach((st) => (st.zones || []).forEach((z) => { if (z.sel) sels.add(z.sel); }));
    }
    sels.add(`[data-flow="${flowId}"]`);
    return [...sels];
  }

  function findBlockUiHint(cfg, blockId) {
    const regs = resolveUiRegions(cfg);
    const hit = regs.find((r) => r.blockId === blockId || r.extraBlocks.includes(blockId));
    return hit ? { sel: hit.sel, label: hit.tag || hit.label } : null;
  }

  function renderUiLegend(legendEl, regions, onHoverBlock, onClickBlock) {
    if (!legendEl) return;
    const activeFlow = ns.getActiveFlow ? ns.getActiveFlow() : null;
    const seen = new Map();
    regions.forEach((r) => {
      if (!seen.has(r.blockId)) {
        seen.set(r.blockId, { id: r.blockId, color: r.color, label: r.label });
      }
    });

    const items = [...seen.values()];
    const visible = ns.state.uiShowRegions && items.length > 0;
    legendEl.classList.toggle('hidden', !visible);
    if (!visible) return;

    const flowChip = activeFlow
      ? `<span class="ui-legend-chip" style="--chip-c:#2563eb;border-color:#2563eb;color:#fff;background:#2563eb"><span class="ui-legend-dot" style="background:#fff"></span>Usado en: ${ns.escapeHtml(activeFlow.title)}</span>`
      : '<span class="ui-legend-title">Color = bloque:</span>';

    legendEl.innerHTML = flowChip + items.map((it) => `
      <button type="button" class="ui-legend-chip" data-legend-block="${ns.escapeHtml(it.id)}" style="--chip-c:${ns.escapeHtml(it.color)}" title="Ver bloque ${ns.escapeHtml(it.label)} en el mapa">
        <span class="ui-legend-dot"></span>${ns.escapeHtml(it.label)}
      </button>`).join('');

    legendEl.querySelectorAll('[data-legend-block]').forEach((btn) => {
      const id = btn.dataset.legendBlock;
      btn.addEventListener('mouseenter', () => onHoverBlock && onHoverBlock(id));
      btn.addEventListener('mouseleave', () => onHoverBlock && onHoverBlock(null));
      btn.addEventListener('click', () => onClickBlock && onClickBlock(id));
    });
  }

  Object.assign(ns, { resolveUiRegions, resolveStepZones, computeFlowUiSelectors, findBlockUiHint, renderUiLegend });
})(window.MapaArq);
