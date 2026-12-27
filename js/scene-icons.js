window.MapaArq = window.MapaArq || {};

/**
 * Ilustraciones vectoriales técnicas (SVG puro, sin emojis) para el "Modo Escena".
 * Clasifica automáticamente bloques de Nivel 1 y sub-bloques de Nivel 2 en cualquier repo.
 */
(function (ns) {
  const ICONS = {
    pc: `<svg viewBox="0 0 64 48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <rect x="8" y="4" width="48" height="30" rx="3.5" class="si-fill"/>
      <path d="M8 11h48" opacity="0.45"/>
      <circle cx="13" cy="7.5" r="1.1" fill="currentColor" stroke="none"/>
      <circle cx="17" cy="7.5" r="1.1" fill="currentColor" stroke="none"/>
      <path d="M16 18h14M16 23h24M16 28h18" class="si-accent"/>
      <circle cx="48" cy="23" r="3" class="si-led"/>
      <path d="M26 34v6M38 34v6M20 40h24"/>
    </svg>`,
    server: `<svg viewBox="0 0 64 48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <rect x="10" y="5" width="44" height="12" rx="2.5" class="si-fill"/>
      <rect x="10" y="19" width="44" height="12" rx="2.5" class="si-fill"/>
      <rect x="10" y="33" width="44" height="11" rx="2.5" class="si-fill"/>
      <circle cx="16" cy="11" r="1.7" class="si-led"/>
      <circle cx="16" cy="25" r="1.7" class="si-led"/>
      <circle cx="16" cy="38.5" r="1.7" class="si-led"/>
      <path d="M24 11h16M24 25h16M24 38.5h12" opacity="0.65"/>
      <path d="M46 11h2M46 25h2M46 38.5h2" class="si-accent"/>
    </svg>`,
    db: `<svg viewBox="0 0 64 48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <ellipse cx="32" cy="11" rx="20" ry="6" class="si-fill"/>
      <path d="M12 11v26c0 3.3 9 6 20 6s20-2.7 20-6V11" class="si-fill"/>
      <path d="M12 20c0 3.3 9 6 20 6s20-2.7 20-6" opacity="0.65"/>
      <path d="M12 29c0 3.3 9 6 20 6s20-2.7 20-6" opacity="0.65"/>
      <circle cx="44" cy="15.5" r="1.7" class="si-led"/>
      <circle cx="44" cy="24.5" r="1.7" class="si-led"/>
    </svg>`,
    batch: `<svg viewBox="0 0 64 48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="27" cy="25" r="13" class="si-fill"/>
      <path d="M27 17v8l5 3" class="si-accent"/>
      <path d="M27 8v3M27 39v3M10 25h3M41 25h3"/>
      <circle cx="47" cy="14" r="7" class="si-fill"/>
      <circle cx="47" cy="14" r="2.2" class="si-led"/>
    </svg>`,
    flag: `<svg viewBox="0 0 64 48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <rect x="10" y="9" width="44" height="12" rx="6" class="si-fill"/>
      <circle cx="44" cy="15" r="4" class="si-led"/>
      <rect x="10" y="27" width="44" height="12" rx="6" class="si-fill"/>
      <circle cx="20" cy="33" r="4" class="si-accent"/>
    </svg>`,
    filter: `<svg viewBox="0 0 64 48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <path d="M12 8h40L36 25v13l-8 4V25L12 8z" class="si-fill"/>
      <path d="M20 13h24" class="si-accent"/>
      <circle cx="32" cy="19" r="2" class="si-led"/>
    </svg>`,
    router: `<svg viewBox="0 0 64 48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <rect x="10" y="22" width="44" height="16" rx="3" class="si-fill"/>
      <path d="M20 22V10M44 22V10M16 14c2.5-3 5.5-3 8 0M40 14c2.5-3 5.5-3 8 0" class="si-accent"/>
      <circle cx="18" cy="30" r="2" class="si-led"/>
      <circle cx="26" cy="30" r="2" class="si-led"/>
      <path d="M36 30h12"/>
    </svg>`,
    cpu: `<svg viewBox="0 0 64 48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <rect x="17" y="10" width="30" height="28" rx="3" class="si-fill"/>
      <rect x="24" y="17" width="16" height="14" rx="1.5" class="si-accent"/>
      <path d="M24 5v5M32 5v5M40 5v5M24 38v5M32 38v5M40 38v5M11 18h6M11 24h6M11 30h6M47 18h6M47 24h6M47 30h6"/>
      <circle cx="32" cy="24" r="2.2" class="si-led"/>
    </svg>`,
    client: `<svg viewBox="0 0 64 48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <rect x="8" y="13" width="18" height="22" rx="2.5" class="si-fill"/>
      <rect x="38" y="13" width="18" height="22" rx="2.5" class="si-fill"/>
      <path d="M26 20h12M35 17l3 3-3 3M38 28H26M29 25l-3 3 3 3" class="si-accent"/>
      <circle cx="17" cy="20" r="1.8" class="si-led"/>
      <circle cx="47" cy="20" r="1.8" class="si-led"/>
    </svg>`,
    shield: `<svg viewBox="0 0 64 48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <path d="M32 6l18 6v12c0 10-7.5 16-18 19-10.5-3-18-9-18-19V12l18-6z" class="si-fill"/>
      <path d="M32 16v9" class="si-accent"/>
      <circle cx="32" cy="31" r="2" class="si-led"/>
    </svg>`,
    repo: `<svg viewBox="0 0 64 48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <ellipse cx="26" cy="13" rx="14" ry="4.5" class="si-fill"/>
      <path d="M12 13v20c0 2.5 6.3 4.5 14 4.5s14-2 14-4.5V13" class="si-fill"/>
      <circle cx="45" cy="28" r="8" class="si-fill"/>
      <path d="M51 34l6 6" class="si-accent"/>
      <circle cx="45" cy="28" r="2" class="si-led"/>
    </svg>`,
    table: `<svg viewBox="0 0 64 48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <rect x="10" y="7" width="44" height="34" rx="3" class="si-fill"/>
      <path d="M10 16h44M10 25h44M10 33h44M24 16v25" opacity="0.6"/>
      <path d="M16 11.5h18" class="si-accent"/>
      <circle cx="47" cy="11.5" r="1.8" class="si-led"/>
    </svg>`,
    state: `<svg viewBox="0 0 64 48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="16" cy="24" r="6" class="si-fill"/>
      <circle cx="36" cy="14" r="6" class="si-fill"/>
      <circle cx="48" cy="33" r="6" class="si-fill"/>
      <path d="M21 21l9-5M22 26l20 6M41 18l4 9" class="si-accent"/>
      <circle cx="36" cy="14" r="2" class="si-led"/>
    </svg>`
  };

  function pickBlockIcon(block) {
    if (!block) return 'server';
    if (block.icon && ICONS[block.icon]) return block.icon;
    const text = `${block.id || ''} ${block.badge || ''} ${block.title || ''}`.toLowerCase();
    if (block.kind === 'db' || /\bdb\b|postgres|mysql|sqlite|mongo|redis|base /.test(text)) return 'db';
    if (block.kind === 'proxy' || /swagger|web|ui|front|browser|puerta|cliente web|gateway/.test(text)) return 'pc';
    if (/flag|statsig|config|toggle|secret/.test(text)) return 'flag';
    if (/batch|cron|job|worker|queue|expiraci|normalizaci/.test(text)) return 'batch';
    return 'server';
  }

  function pickSubIcon(item, blockId) {
    if (!item) return 'cpu';
    if (item.icon && ICONS[item.icon]) return item.icon;
    const text = `${item.title || ''} ${item.file || ''}`.toLowerCase();
    if (/trace|filter|middleware|cors|guard/.test(text)) return 'filter';
    if (/controlador|controller|router|route|endpoint|openapi|swagger/.test(text)) return 'router';
    if (/client\.|httpclient|restclient|fetch|mensajero/.test(text)) return 'client';
    if (/exception|error|handler/.test(text)) return 'shield';
    if (/repositorio|repository|dao|query/.test(text)) return 'repo';
    if (/estado|enum|status/.test(text)) return 'state';
    if (/\.sql|tabla|entidad|modelos\/|entity|schema|seed|migration/.test(text)) return 'table';
    if (/batch|runner|reader|processor|writer|job|step/.test(text)) return 'batch';
    if (/statsig|flag|properties|gradle/.test(text)) return 'flag';
    const blk = ns.getBlock && ns.getBlock(blockId);
    return blk && blk.kind === 'db' ? 'table' : 'cpu';
  }

  function getBlockSceneSvg(block) { return ICONS[pickBlockIcon(block)] || ICONS.server; }
  function getSubSceneSvg(item, blockId) { return ICONS[pickSubIcon(item, blockId)] || ICONS.cpu; }

  Object.assign(ns, { SCENE_ICONS: ICONS, getBlockSceneSvg, getSubSceneSvg });
})(window.MapaArq);
