window.MapaArq = window.MapaArq || {};

/**
 * Mapa de colores entre secciones de la UI clonada y los bloques de data/blocks.js.
 * Mantiene colores sincronizados 1 a 1 con cada bloque y permite hover/clic bidireccional.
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
        color: r.color || (blk && blk.color) || '#0284c7',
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

  function renderUiLegend(legendEl, regions, onHoverBlock, onClickBlock) {
    if (!legendEl) return;
    const seen = new Map();
    regions.forEach((r) => {
      if (!seen.has(r.blockId)) {
        seen.set(r.blockId, { id: r.blockId, color: r.color, label: r.label, extra: r.extraBlocks });
      }
    });

    const items = [...seen.values()];
    const visible = ns.state.uiShowRegions && items.length > 0;
    legendEl.classList.toggle('hidden', !visible);
    if (!visible) return;

    legendEl.innerHTML =
      '<span class="ui-legend-title">Color = bloque:</span>' +
      items.map((it) => `
        <button type="button" class="ui-legend-chip" data-legend-block="${ns.escapeHtml(it.id)}" style="--chip-c:${ns.escapeHtml(it.color)}" title="Ver bloque ${ns.escapeHtml(it.label)} en el mapa">
          <span class="ui-legend-dot"></span>${ns.escapeHtml(it.label)}
        </button>
      `).join('');

    legendEl.querySelectorAll('[data-legend-block]').forEach((btn) => {
      const id = btn.dataset.legendBlock;
      btn.addEventListener('mouseenter', () => onHoverBlock && onHoverBlock(id));
      btn.addEventListener('mouseleave', () => onHoverBlock && onHoverBlock(null));
      btn.addEventListener('click', () => onClickBlock && onClickBlock(id));
    });
  }

  ns.resolveUiRegions = resolveUiRegions;
  ns.resolveStepZones = resolveStepZones;
  ns.renderUiLegend = renderUiLegend;
})(window.MapaArq);
