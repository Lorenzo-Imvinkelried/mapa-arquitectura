window.MapaArq = window.MapaArq || {};

/**
 * Tooltip técnico global con hover-intent (~360 ms).
 * Explica funciones, archivos, columnas BD, badges y términos usando data-tip o data/glossary.js.
 */
(function (ns) {
  const DELAY_MS = 360;
  const TARGET_SEL = '[data-tip],.sb-sym,.sb-file,.svc-badge,.drawer-badge,.bz-col-pill,.bz-table strong,.inf-tag,.flow-method,.edge-pill,.state-chip';
  let tipEl = null, timerId = null, activeEl = null, indexCache = null;

  function buildIndex() {
    const src = ns.GLOSSARY || {};
    const exact = new Map();
    const lower = new Map();
    Object.keys(src).forEach((k) => {
      exact.set(k, { key: k, val: src[k] });
      lower.set(k.toLowerCase(), { key: k, val: src[k] });
    });
    return { src, exact, lower };
  }

  function getIndex() {
    if (!indexCache || indexCache.src !== ns.GLOSSARY) indexCache = buildIndex();
    return indexCache;
  }

  function inferKind(el) {
    if (el.classList.contains('sb-sym')) return 'Función / símbolo';
    if (el.classList.contains('sb-file')) return 'Archivo';
    if (el.classList.contains('bz-col-pill')) return 'Columna BD';
    if (el.matches('.bz-table strong')) return 'Tabla BD';
    if (el.classList.contains('svc-badge') || el.classList.contains('drawer-badge')) return 'Tecnología';
    if (el.classList.contains('flow-method')) return 'Operación';
    if (el.classList.contains('inf-tag')) return 'Recurso';
    return 'Detalle';
  }

  function resolveEntry(el) {
    const direct = el.getAttribute('data-tip');
    if (direct) return { title: el.textContent.trim(), kind: el.getAttribute('data-tip-kind') || inferKind(el), text: direct };
    const idx = getIndex();
    const raw = (el.textContent || '').trim();
    if (!raw) return null;
    const hit = idx.exact.get(raw) || idx.lower.get(raw.toLowerCase());
    if (hit) {
      const v = hit.val;
      return typeof v === 'string'
        ? { title: hit.key, kind: inferKind(el), text: v }
        : { title: v.title || hit.key, kind: v.kind || inferKind(el), text: v.text || '' };
    }
    const parts = raw.split(/\s*(?:·|\+)\s*/).map((s) => s.trim()).filter(Boolean);
    for (const p of parts) {
      const sub = idx.exact.get(p) || idx.lower.get(p.toLowerCase());
      if (sub) {
        const v = sub.val;
        return typeof v === 'string'
          ? { title: sub.key, kind: inferKind(el), text: v }
          : { title: v.title || sub.key, kind: v.kind || inferKind(el), text: v.text || '' };
      }
    }
    return null;
  }

  function ensureTipEl() {
    if (tipEl) return tipEl;
    tipEl = document.createElement('div');
    tipEl.id = 'mapa-tooltip';
    tipEl.className = 'mapa-tooltip hidden';
    tipEl.setAttribute('role', 'tooltip');
    document.body.appendChild(tipEl);
    return tipEl;
  }

  function restoreNativeTitle(el) {
    if (el && el.dataset && el.dataset.origTitle !== undefined) {
      el.setAttribute('title', el.dataset.origTitle);
      delete el.dataset.origTitle;
    }
  }

  function hideTip() {
    if (timerId) { clearTimeout(timerId); timerId = null; }
    restoreNativeTitle(activeEl);
    activeEl = null;
    if (tipEl) { tipEl.classList.remove('open'); tipEl.classList.add('hidden'); }
  }

  function positionTip(el) {
    const r = el.getBoundingClientRect();
    const tw = tipEl.offsetWidth || 260;
    const th = tipEl.offsetHeight || 64;
    let left = r.left + r.width / 2 - tw / 2;
    left = Math.max(10, Math.min(window.innerWidth - tw - 10, left));
    let top = r.top - th - 8;
    if (top < 10) top = Math.min(window.innerHeight - th - 10, r.bottom + 8);
    tipEl.style.left = `${Math.round(left)}px`;
    tipEl.style.top = `${Math.round(top)}px`;
  }

  function showTip(el, entry) {
    if (!entry || !entry.text) return;
    const box = ensureTipEl();
    if (el.hasAttribute('title')) {
      el.dataset.origTitle = el.getAttribute('title');
      el.removeAttribute('title');
    }
    box.innerHTML = `
      <div class="tt-head">
        <span class="tt-term">${ns.escapeHtml(entry.title)}</span>
        <span class="tt-kind">${ns.escapeHtml(entry.kind)}</span>
      </div>
      <div class="tt-body">${ns.escapeHtml(entry.text)}</div>
    `;
    box.classList.remove('hidden');
    positionTip(el);
    requestAnimationFrame(() => box.classList.add('open'));
  }

  function scheduleTip(el, delay) {
    if (!el || el === activeEl) return;
    hideTip();
    const entry = resolveEntry(el);
    if (!entry) return;
    activeEl = el;
    timerId = setTimeout(() => { if (activeEl === el) showTip(el, entry); }, delay);
  }

  document.addEventListener('mouseover', (e) => {
    const el = e.target && e.target.closest ? e.target.closest(TARGET_SEL) : null;
    if (!el) { if (activeEl) hideTip(); return; }
    if (el !== activeEl) scheduleTip(el, DELAY_MS);
  });

  document.addEventListener('mouseout', (e) => {
    if (!activeEl) return;
    const next = e.relatedTarget && e.relatedTarget.closest ? e.relatedTarget.closest(TARGET_SEL) : null;
    if (next !== activeEl) hideTip();
  });

  document.addEventListener('focusin', (e) => {
    const el = e.target && e.target.closest ? e.target.closest(TARGET_SEL) : null;
    if (el) scheduleTip(el, 220);
  });

  document.addEventListener('focusout', hideTip);
  document.addEventListener('mousedown', hideTip);
  window.addEventListener('scroll', hideTip, true);
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideTip(); });

  ns.hideTooltip = hideTip;
})(window.MapaArq);
