window.MapaArq = window.MapaArq || {};

/**
 * Generador de contexto quirúrgico para IA ("Del mapa al prompt").
 * Compila archivos exactos, contratos que no romper, esquema BD, invariantes y tests.
 */
(function (ns) {
  const modalEl = document.getElementById('prompt-modal');
  let selectedBlocks = new Set();
  let activeFlowId = null;
  let activeImpactId = null;
  let taskText = '';

  function buildMarkdown() {
    const meta = ns.META || {};
    const ops = ns.OPS || {};
    const lines = [];
    lines.push(`# Contexto técnico — ${meta.projectTitle || 'Proyecto'}`);
    if (taskText.trim()) lines.push('', '## Tarea / Ticket', taskText.trim());

    const flow = activeFlowId && ns.getFlow(activeFlowId);
    if (flow) {
      lines.push('', `## Flujo objetivo: ${flow.method ? `${flow.method} ${flow.entry}` : flow.title}`);
      lines.push(`- Resumen: ${flow.summary || ''}`);
      if (flow.example) lines.push(`- Ejemplo esperado: \`${flow.example.in}\` -> \`${flow.example.out}\``);
    }

    const blocks = [...selectedBlocks].map((id) => ns.getBlock(id)).filter(Boolean);
    if (blocks.length) {
      lines.push('', '## Bloques y archivos clave a inspeccionar');
      blocks.forEach((b) => {
        const bf = ns.getBlockFiles(b.id);
        lines.push(`### ${b.title} (${b.badge})`);
        bf.app.forEach((f) => lines.push(`- \`${f.file}\`${f.line ? ` (L${f.line})` : ''}: ${f.desc}`));
        if (bf.schema && bf.schema.tables) {
          lines.push('- Tablas BD:');
          bf.schema.tables.forEach((t) => lines.push(`  - \`${t.name}\`: ${t.cols}`));
        }
      });
    }

    // Contratos de flechas involucradas
    const conns = ns.getVisibleConnections ? ns.getVisibleConnections() : (ns.CONNECTIONS || []);
    const relEdges = conns.filter((e) => selectedBlocks.has(e.from) || selectedBlocks.has(e.to));
    const contracts = relEdges.map((e) => ({ e, c: ns.getEdgeContract(e.id, flow) })).filter((x) => x.c && x.c.endpoint);
    if (contracts.length) {
      lines.push('', '## Contratos que NO romper');
      contracts.slice(0, 6).forEach(({ e, c }) => {
        lines.push(`- **${c.endpoint}** (${e.from} -> ${e.to}):`);
        if (c.request) lines.push(`  - Request: \`${c.request.replace(/\s+/g, ' ').slice(0, 140)}\``);
        if (c.response) lines.push(`  - Response: \`${c.response.replace(/\s+/g, ' ').slice(0, 140)}\``);
        if (c.errors && c.errors.length) lines.push(`  - Errores manejados: ${c.errors.join(' | ')}`);
      });
    }

    // Invariantes y trampas conocidas
    const rules = new Set(ops.invariants || []);
    blocks.forEach((b) => {
      const n = ops.blockNotes && ops.blockNotes[b.id];
      if (n && Array.isArray(n.rules)) n.rules.forEach((r) => rules.add(`[${b.title}] ${r}`));
    });
    if (rules.size) {
      lines.push('', '## Invariantes y trampas conocidas');
      [...rules].forEach((r) => lines.push(`- ${r}`));
    }

    // Tests y validación
    const testCmds = new Set();
    if (ops.quickstart && ops.quickstart.testCmd) testCmds.add(ops.quickstart.testCmd);
    blocks.forEach((b) => {
      const n = ops.blockNotes && ops.blockNotes[b.id];
      if (n && n.testCmd) testCmds.add(n.testCmd);
    });
    if (testCmds.size) {
      lines.push('', '## Verificación obligatoria al terminar');
      [...testCmds].forEach((cmd) => lines.push(`- \`${cmd}\``));
    }

    return lines.join('\n');
  }

  function copyText(text, btn) {
    const done = () => {
      if (!btn) return;
      const prev = btn.textContent;
      btn.textContent = 'Copiado al portapapeles';
      setTimeout(() => { btn.textContent = prev; }, 1600);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
    } else {
      fallbackCopy(text, done);
    }
  }

  function fallbackCopy(text, onDone) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); onDone(); } catch (_) {}
    document.body.removeChild(ta);
  }

  function renderPromptModal() {
    if (!modalEl) return;
    const open = ns.state.promptOpen;
    modalEl.classList.toggle('hidden', !open);
    if (!open) return;

    const md = buildMarkdown();
    const chipsHtml = (ns.BLOCKS || []).map((b) => `
      <button type="button" class="prompt-chip ${selectedBlocks.has(b.id) ? 'on' : ''}" data-p-blk="${ns.escapeHtml(b.id)}">${ns.escapeHtml(b.title)}</button>
    `).join('');

    modalEl.innerHTML = `
      <div class="modal-card prompt-card">
        <div class="modal-head">
          <div>
            <h2>Contexto quirúrgico para IA</h2>
            <p>Seleccioná los bloques involucrados, describí tu ticket y pegalo directo en tu agente.</p>
          </div>
          <button type="button" class="drawer-close" id="prompt-close" title="Cerrar (Esc)">✕</button>
        </div>
        <div class="prompt-controls">
          <input type="text" id="prompt-task" class="prompt-task-input" value="${ns.escapeHtml(taskText)}" placeholder="Ej: Agregar soporte para .csv al indexar sin romper BLAKE3..." />
          <div class="prompt-chips">${chipsHtml}</div>
        </div>
        <div class="modal-body"><pre id="prompt-preview" class="prompt-out">${ns.escapeHtml(md)}</pre></div>
        <div class="prompt-foot">
          <span style="font-size:0.73rem;color:var(--muted)">${selectedBlocks.size} bloque(s) incluidos · ${md.length} caracteres</span>
          <button type="button" id="prompt-copy" class="prompt-copy-btn">Copiar contexto Markdown</button>
        </div>
      </div>`;

    document.getElementById('prompt-close').addEventListener('click', closePromptModal);
    const taskInp = document.getElementById('prompt-task');
    taskInp.addEventListener('input', (e) => {
      taskText = e.target.value;
      const pre = document.getElementById('prompt-preview');
      if (pre) pre.textContent = buildMarkdown();
    });
    document.getElementById('prompt-copy').addEventListener('click', (e) => copyText(buildMarkdown(), e.currentTarget));
    modalEl.querySelectorAll('[data-p-blk]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.pBlk;
      if (selectedBlocks.has(id)) selectedBlocks.delete(id); else selectedBlocks.add(id);
      renderPromptModal();
    }));
  }

  function openPromptModal(opts) {
    const o = opts || {};
    activeFlowId = o.flowId || null;
    activeImpactId = o.impactId || null;
    const ids = Array.isArray(o.blockIds) && o.blockIds.length ? o.blockIds : (ns.state.selectedId ? [ns.state.selectedId] : []);
    selectedBlocks = new Set(ids);
    ns.state.promptOpen = true;
    renderPromptModal();
    const inp = document.getElementById('prompt-task');
    if (inp) inp.focus();
  }

  function closePromptModal() { ns.state.promptOpen = false; renderPromptModal(); }

  if (modalEl) modalEl.addEventListener('click', (e) => { if (e.target === modalEl) closePromptModal(); });
  Object.assign(ns, { openPromptModal, closePromptModal, renderPromptModal, copyText });
})(window.MapaArq);
