window.MapaArq = window.MapaArq || {};

/**
 * Buscador global instantáneo (Ctrl+K): busca bloques, archivos, funciones, endpoints,
 * errores HTTP, tablas BD, síntomas de debugging y glosario.
 */
(function (ns) {
  const modalEl = document.getElementById('search-modal');
  let query = '';
  let activeIdx = 0;

  function buildItems() {
    const out = [];
    (ns.BLOCKS || []).forEach((b) => {
      out.push({ kind: 'Bloque', title: b.title, sub: `${b.badge} · ${b.summary}`, hay: `${b.id} ${b.title} ${b.badge} ${b.summary} ${b.foot}`, run: () => { ns.state.view = 'live'; ns.state.impactBlockId = null; ns.state.selectedEdgeId = null; ns.state.selectedId = b.id; ns.renderApp(); } });
      const bf = ns.getBlockFiles(b.id);
      [...bf.app, ...bf.infra].forEach((f) => {
        out.push({ kind: 'Archivo', title: f.file, sub: `${b.title} · ${f.title}`, hay: `${f.file} ${f.title} ${f.desc} ${b.title}`, run: () => { ns.state.view = 'live'; ns.state.impactBlockId = null; ns.state.selectedEdgeId = null; ns.state.selectedId = b.id; ns.renderApp(); } });
      });
      if (bf.schema && bf.schema.tables) {
        bf.schema.tables.forEach((t) => {
          out.push({ kind: 'Tabla BD', title: t.name, sub: `${b.title} · ${t.cols}`, hay: `${t.name} ${t.cols} ${b.title}`, run: () => { ns.state.view = 'live'; ns.state.impactBlockId = null; ns.state.selectedEdgeId = null; ns.state.selectedId = b.id; ns.renderApp(); } });
        });
      }
      const notes = ns.OPS && ns.OPS.blockNotes && ns.OPS.blockNotes[b.id];
      if (notes && Array.isArray(notes.debug)) {
        notes.debug.forEach((d) => {
          out.push({ kind: 'Debugging', title: d.symptom, sub: `${b.title} → ${d.where}: ${d.fix}`, hay: `${d.symptom} ${d.where} ${d.fix} ${b.title}`, run: () => { ns.state.view = 'live'; ns.state.impactBlockId = null; ns.state.selectedEdgeId = null; ns.state.selectedId = b.id; ns.renderApp(); } });
        });
      }
    });

    (ns.FLOWS || []).forEach((f) => {
      const label = [f.method, f.entry].filter(Boolean).join(' ') || f.title;
      out.push({ kind: 'Camino', title: `${label} — ${f.title}`, sub: f.summary || '', hay: `${f.id} ${f.method} ${f.entry} ${f.title} ${f.summary} ${f.example ? f.example.in + ' ' + f.example.out : ''}`, run: () => { ns.state.view = 'live'; ns.state.impactBlockId = null; if (ns.selectFlow) ns.selectFlow(f.id); } });
    });

    (ns.CONNECTIONS || []).forEach((e) => {
      const c = ns.getEdgeContract(e.id, null);
      if (!c) return;
      const errs = (c.errors || []).join(' ');
      out.push({ kind: 'Contrato', title: c.endpoint || e.label, sub: `${e.label}${errs ? ` · ${errs}` : ''}`, hay: `${e.label} ${c.endpoint || ''} ${c.request || ''} ${c.response || ''} ${errs} ${c.sender || ''} ${c.receiver || ''}`, run: () => { ns.state.view = 'live'; ns.state.impactBlockId = null; ns.state.selectedId = null; ns.state.selectedEdgeId = e.id; ns.renderApp(); } });
    });

    return out;
  }

  function filterItems(items, q) {
    const terms = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) return items.slice(0, 12);
    return items.filter((it) => {
      const hay = it.hay.toLowerCase();
      return terms.every((t) => hay.includes(t));
    }).slice(0, 18);
  }

  function renderResults(items) {
    const listEl = document.getElementById('cmd-results');
    if (!listEl) return;
    if (!items.length) {
      listEl.innerHTML = '<div class="cmd-empty">Sin coincidencias. Probá con un archivo, endpoint, tabla o código de error.</div>';
      return;
    }
    if (activeIdx >= items.length) activeIdx = 0;
    listEl.innerHTML = items.map((it, i) => `
      <button type="button" class="cmd-item ${i === activeIdx ? 'active' : ''}" data-cmd-idx="${i}">
        <div class="cmd-item-main">
          <span class="cmd-item-title">${ns.escapeHtml(it.title)}</span>
          <span class="cmd-item-sub">${ns.escapeHtml(it.sub)}</span>
        </div>
        <span class="cmd-kind">${ns.escapeHtml(it.kind)}</span>
      </button>
    `).join('');
    listEl.querySelectorAll('[data-cmd-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const hit = items[Number(btn.dataset.cmdIdx)];
        closeSearch();
        if (hit && hit.run) hit.run();
      });
    });
  }

  function openSearch() {
    if (!modalEl) return;
    query = '';
    activeIdx = 0;
    ns.state.searchOpen = true;
    modalEl.classList.remove('hidden');
    const all = buildItems();
    let current = filterItems(all, '');

    modalEl.innerHTML = `
      <div class="modal-card cmd-card">
        <div class="cmd-head">
          <input type="text" id="cmd-input" class="cmd-input" placeholder="Buscar archivo, función, endpoint, tabla BD o error (ej. 409, chunks_fts, ask)..." autocomplete="off" />
          <button type="button" class="drawer-close" id="cmd-close" title="Cerrar (Esc)">✕</button>
        </div>
        <div id="cmd-results" class="cmd-results"></div>
      </div>`;

    renderResults(current);
    const inp = document.getElementById('cmd-input');
    inp.focus();
    document.getElementById('cmd-close').addEventListener('click', closeSearch);
    inp.addEventListener('input', (e) => {
      query = e.target.value;
      activeIdx = 0;
      current = filterItems(all, query);
      renderResults(current);
    });
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' && current.length) { e.preventDefault(); activeIdx = (activeIdx + 1) % current.length; renderResults(current); }
      else if (e.key === 'ArrowUp' && current.length) { e.preventDefault(); activeIdx = (activeIdx - 1 + current.length) % current.length; renderResults(current); }
      else if (e.key === 'Enter' && current[activeIdx]) { e.preventDefault(); const hit = current[activeIdx]; closeSearch(); hit.run(); }
    });
  }

  function closeSearch() {
    ns.state.searchOpen = false;
    if (modalEl) modalEl.classList.add('hidden');
  }

  if (modalEl) modalEl.addEventListener('click', (e) => { if (e.target === modalEl) closeSearch(); });
  Object.assign(ns, { openSearch, closeSearch });
})(window.MapaArq);
