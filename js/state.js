window.MapaArq = window.MapaArq || {};

(function (ns) {
  const blocksById = new Map((ns.BLOCKS || []).map((b) => [b.id, b]));
  const flowsById = new Map((ns.FLOWS || []).map((f) => [f.id, f]));

  const state = {
    view: 'live',          // 'live' | 'day1' | 'infra'
    selectedId: null,
    selectedEdgeId: null,
    selectedFlowId: null,
    impactBlockId: null,
    drawerTab: 'app',      // 'app' | 'infra'
    blockViewMode: 'zoom', // 'zoom' | 'drawer'
    blockStepIndex: -1,
    blockStepKey: '',
    blockHoverIdx: -1,
    blockTrail: [],
    hoveredId: null,
    tourIndex: -1,
    tourPlaying: false,
    historyOpen: false,
    searchOpen: false,
    promptOpen: false,
    simOpen: false,
    ideScheme: 'antigravity-ide', // 'antigravity-ide' | 'antigravity' | 'vscode' | 'cursor' | 'windsurf'
    uiPreviewMode: 'closed',
    uiHighlightActions: true,
    uiShowRegions: true,
    uiHoverBlocks: null,
    uiCustomInput: '',
    uiScreenId: null,
    uiActivePreset: null
  };

  function getBlock(id) { return blocksById.get(id) || null; }
  function getFlow(id) { return flowsById.get(id) || null; }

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

  const IDE_LIST = [
    { id: 'antigravity-ide', label: 'Antigravity IDE' },
    { id: 'antigravity', label: 'Antigravity' },
    { id: 'vscode', label: 'VS Code' },
    { id: 'cursor', label: 'Cursor' },
    { id: 'windsurf', label: 'Windsurf' }
  ];

  function getIdeInfo(id) {
    return IDE_LIST.find((x) => x.id === (id || state.ideScheme)) || IDE_LIST[0];
  }

  function buildIdeUrl(fileName, line) {
    const root = ns.META && ns.META.repoPath ? String(ns.META.repoPath).replace(/\\/g, '/').replace(/\/+$/, '') : '';
    const clean = String(fileName || '').trim().replace(/\\/g, '/');
    if (!root || !clean || /[\s+·*]/.test(clean) || !clean.includes('.')) return null;
    const scheme = getIdeInfo().id;
    const suffix = line ? `:${Number(line)}` : '';
    return `${scheme}://file/${root}/${clean}${suffix}`;
  }

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  Object.assign(ns, { state, IDE_LIST, getIdeInfo, getBlock, getFlow, getBlockFiles, getEdgeContract, buildIdeUrl, escapeHtml });
})(window.MapaArq);
