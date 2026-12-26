window.MapaArq = window.MapaArq || {};

(function (ns) {
  const blocksById = new Map((ns.BLOCKS || []).map((b) => [b.id, b]));
  const flowsById = new Map((ns.FLOWS || []).map((f) => [f.id, f]));

  const state = {
    view: 'live',          // 'live' | 'infra'
    selectedId: null,
    selectedEdgeId: null,
    selectedFlowId: null,
    drawerTab: 'app',      // 'app' | 'infra'
    blockViewMode: 'zoom', // 'zoom' | 'drawer'
    hoveredId: null,
    tourIndex: -1,
    tourPlaying: false,
    historyOpen: false,
    uiPreviewMode: 'closed', // 'closed' | 'modal' | 'split'
    uiHighlightActions: true,
    uiShowRegions: true,
    uiHoverBlocks: null,
    uiCustomInput: '',
    uiScreenId: null,
    uiActivePreset: null
  };

  function getBlock(id) {
    return blocksById.get(id) || null;
  }

  function getFlow(id) {
    return flowsById.get(id) || null;
  }

  function getBlockFiles(id) {
    const entry = (ns.BLOCK_FILES && ns.BLOCK_FILES[id]) || {};
    return {
      app: Array.isArray(entry.app) ? entry.app : [],
      infra: Array.isArray(entry.infra) ? entry.infra : [],
      schema: entry.schema || null
    };
  }

  function getEdgeContract(edgeId, flow) {
    const base = (ns.EDGE_CONTRACTS && ns.EDGE_CONTRACTS[edgeId]) || null;
    const flowOverrides = flow && ns.FLOW_EDGE_CONTRACTS && ns.FLOW_EDGE_CONTRACTS[flow.id];
    const override = (flowOverrides && flowOverrides[edgeId]) || (flow && flow.edgeContracts && flow.edgeContracts[edgeId]) || null;
    if (!base && !override) return null;
    return { ...(base || {}), ...(override || {}) };
  }

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  ns.state = state;
  ns.getBlock = getBlock;
  ns.getFlow = getFlow;
  ns.getBlockFiles = getBlockFiles;
  ns.getEdgeContract = getEdgeContract;
  ns.escapeHtml = escapeHtml;
})(window.MapaArq);
