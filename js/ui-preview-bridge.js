window.MapaArq = window.MapaArq || {};

/**
 * Genera el HTML autocontenido (srcdoc) para el iframe sandboxed.
 * Maneja disparadores data-flow (click/submit/Enter), presets, toggles y regiones por bloque.
 */
(function (ns) {
  const BRIDGE_CSS = [
    'body.mapa-hints [data-flow]{outline:1.5px dashed rgba(2,132,199,.68)!important;outline-offset:2px;cursor:pointer!important}',
    'body.mapa-hints [data-flow]:hover{outline:2px solid #0284c7!important;box-shadow:0 0 0 3px rgba(2,132,199,.18)!important}',
    'body.mapa-regions .mapa-region{box-shadow:inset 0 0 0 2px var(--mr-c,#0284c7)!important;border-radius:5px;transition:box-shadow .16s}',
    '.mapa-region.mapa-region-focus{box-shadow:inset 0 0 0 3px var(--mr-c,#0284c7),0 0 0 5px rgba(15,23,42,.12)!important;outline:2px solid var(--mr-c,#0284c7)!important;outline-offset:2px}',
    '.mapa-zone-active{outline:2.5px solid var(--mz-c,#0284c7)!important;outline-offset:3px;box-shadow:0 0 0 6px rgba(2,132,199,.18)!important;border-radius:4px!important}',
    '.mapa-zone-active.tone-ok{--mz-c:#16a34a;box-shadow:0 0 0 6px rgba(22,163,74,.18)!important}',
    '.mapa-zone-active.tone-ai{--mz-c:#7c3aed;box-shadow:0 0 0 6px rgba(124,58,237,.18)!important}',
    '#mapa-region-badges,#mapa-zone-badges{position:fixed;inset:0;pointer-events:none;z-index:99996}',
    '#mapa-zone-badges{z-index:99998}',
    '.mapa-rbadge{position:fixed;pointer-events:auto;cursor:pointer;display:inline-flex;align-items:center;gap:4px;font:700 10px/1.15 -apple-system,Segoe UI,sans-serif;padding:2px 7px;border-radius:999px;border:none;color:#fff;box-shadow:0 2px 8px rgba(15,23,42,.22);white-space:nowrap;opacity:.92;transition:transform .12s,opacity .12s}',
    '.mapa-rbadge:hover,.mapa-rbadge.focus{transform:scale(1.06);opacity:1}',
    '.mapa-rbadge.dim{opacity:.28}',
    '.mapa-zbadge{position:fixed;font:700 11px/1.2 -apple-system,Segoe UI,sans-serif;padding:3px 8px;border-radius:999px;background:#0284c7;color:#fff;box-shadow:0 3px 10px rgba(15,23,42,.22);white-space:nowrap}',
    '.mapa-zbadge.tone-ok{background:#16a34a}.mapa-zbadge.tone-ai{background:#7c3aed}',
    '#mapa-hover-tip{position:fixed;display:none;pointer-events:none;z-index:99999;font:600 11px/1.25 -apple-system,Segoe UI,sans-serif;padding:4px 8px;border-radius:6px;background:#0f172a;color:#fff;box-shadow:0 4px 14px rgba(15,23,42,.25);white-space:nowrap}'
  ].join('');

  const BRIDGE_JS = `(function(){
    var CH='mapa-arq-ui',root=document.getElementById('mapa-ui-root'),INITIAL=root?root.innerHTML:'';
    var rBadges=document.getElementById('mapa-region-badges'),zBadges=document.getElementById('mapa-zone-badges'),tip=document.getElementById('mapa-hover-tip');
    var activeZones=[],regions=[],focusBlock=null,lastHoverKey='';
    function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
    function interp(s,v,def,asHtml){var val=(v&&String(v).trim())||(def||'');return String(s).replace(/\\{\\{input\\}\\}/g,asHtml?esc(val):val);}
    function post(msg){window.parent.postMessage(Object.assign({channel:CH},msg),'*');}
    function readInput(scope,sel){var inp=sel?document.querySelector(sel):(scope&&scope.querySelector('input[type="text"],input:not([type]),textarea'));return inp?inp.value:'';}
    function triggerFlow(fid,val){if(fid)post({type:'trigger',flowId:fid,inputValue:val||''});}
    function applyPatches(list,v,def){
      (list||[]).forEach(function(p){
        if(!p||!p.sel)return;
        document.querySelectorAll(p.sel).forEach(function(el){
          if(p.text!==undefined)el.textContent=interp(p.text,v,def,false);
          if(p.html!==undefined)el.innerHTML=interp(p.html,v,def,true);
          if(p.value!==undefined)el.value=interp(p.value,v,def,false);
          if(p.removeClass)String(p.removeClass).split(/\\s+/).filter(Boolean).forEach(function(c){el.classList.remove(c);});
          if(p.addClass)String(p.addClass).split(/\\s+/).filter(Boolean).forEach(function(c){el.classList.add(c);});
          if(p.hide)el.style.display='none';
          if(p.show!==undefined)el.style.display=(typeof p.show==='string')?p.show:'';
          if(p.attr)Object.keys(p.attr).forEach(function(k){el.setAttribute(k,String(p.attr[k]));});
        });
      });
    }
    function placeAllBadges(){
      if(rBadges){
        rBadges.innerHTML='';
        if(document.body.classList.contains('mapa-regions')){
          regions.forEach(function(rg){
            var el=document.querySelector(rg.sel); if(!el)return;
            var r=el.getBoundingClientRect(); if(r.width<24||r.height<16)return;
            var b=document.createElement('button'); b.type='button';
            var match=focusBlock&&(rg.blockId===focusBlock||(rg.extraBlocks||[]).indexOf(focusBlock)>=0);
            b.className='mapa-rbadge'+(focusBlock?(match?' focus':' dim'):'');
            b.style.background=rg.color||'#0284c7';
            b.textContent='● '+(rg.tag||rg.label||rg.blockId);
            b.title='Bloque: '+(rg.label||rg.blockId)+' (clic para ver en el mapa)';
            b.style.top=Math.max(2,r.top-10)+'px';
            b.style.right=Math.max(6,window.innerWidth-r.right+4)+'px';
            b.addEventListener('mouseenter',function(){post({type:'region-hover',blocks:[rg.blockId].concat(rg.extraBlocks||[])});});
            b.addEventListener('mouseleave',function(){post({type:'region-hover',blocks:null});});
            b.addEventListener('click',function(ev){ev.stopPropagation();post({type:'region-click',blockId:rg.blockId});});
            rBadges.appendChild(b);
          });
        }
      }
      if(zBadges){
        zBadges.innerHTML='';
        activeZones.forEach(function(z){
          var el=document.querySelector(z.sel); if(!el||!z.label)return;
          var r=el.getBoundingClientRect(); if(!r.width&&!r.height)return;
          var b=document.createElement('div');
          b.className='mapa-zbadge'+(z.tone?' tone-'+z.tone:'');
          if(z.color)b.style.background=z.color;
          b.textContent=z.label;
          b.style.top=Math.max(6,r.top-24)+'px';
          b.style.left=Math.max(8,Math.min(window.innerWidth-220,r.left))+'px';
          zBadges.appendChild(b);
        });
      }
    }
    function applyRegionFocus(){
      document.querySelectorAll('.mapa-region').forEach(function(el){
        var ids=(el.getAttribute('data-mapa-blocks')||'').split(',').filter(Boolean);
        el.classList.toggle('mapa-region-focus',Boolean(focusBlock&&ids.indexOf(focusBlock)>=0));
      });
      placeAllBadges();
    }
    function applyRegions(list,show){
      regions=Array.isArray(list)?list:[];
      document.body.classList.toggle('mapa-regions',Boolean(show&&regions.length));
      document.querySelectorAll('.mapa-region').forEach(function(el){
        el.classList.remove('mapa-region','mapa-region-focus'); el.style.removeProperty('--mr-c'); el.removeAttribute('data-mapa-blocks');
      });
      regions.forEach(function(rg){
        var el=document.querySelector(rg.sel); if(!el)return;
        el.classList.add('mapa-region'); el.style.setProperty('--mr-c',rg.color||'#0284c7');
        el.setAttribute('data-mapa-blocks',[rg.blockId].concat(rg.extraBlocks||[]).join(','));
      });
      applyRegionFocus();
    }
    function applyState(m){
      if(m.reset!==false&&root)root.innerHTML=INITIAL;
      if(m.highlightActions!==undefined)document.body.classList.toggle('mapa-hints',!!m.highlightActions);
      applyPatches(m.patches,m.inputValue,m.defaultInput);
      applyRegions(m.regions,m.showRegions);
      document.querySelectorAll('.mapa-zone-active').forEach(function(el){el.classList.remove('mapa-zone-active','tone-ok','tone-ai');el.style.removeProperty('--mz-c');});
      activeZones=Array.isArray(m.zones)?m.zones:[];
      activeZones.forEach(function(z,idx){
        var el=document.querySelector(z.sel); if(!el)return;
        el.classList.add('mapa-zone-active');
        if(z.tone)el.classList.add('tone-'+z.tone);
        if(z.color)el.style.setProperty('--mz-c',z.color);
        if(idx===0&&el.scrollIntoView)el.scrollIntoView({block:'nearest',behavior:'smooth'});
      });
      placeAllBadges(); setTimeout(placeAllBadges,120);
    }
    document.addEventListener('click',function(e){
      var tog=e.target.closest('[data-ui-toggle]');
      if(tog){e.preventDefault();var t=document.querySelector(tog.getAttribute('data-ui-toggle'));if(t)t.classList.toggle('open');placeAllBadges();return;}
      var pre=e.target.closest('[data-ui-preset]');
      if(pre){e.preventDefault();post({type:'preset',preset:pre.getAttribute('data-ui-preset')});return;}
      var btn=e.target.closest('button[type="submit"],input[type="submit"]');
      if(btn){
        var fm=btn.closest('form[data-flow]'),fid=btn.getAttribute('data-flow')||(fm&&fm.getAttribute('data-flow'));
        if(fid){e.preventDefault();triggerFlow(fid,readInput(fm,btn.getAttribute('data-flow-input')));return;}
      }
      var trig=e.target.closest('[data-flow]');
      if(!trig||/^(FORM|INPUT|TEXTAREA|SELECT)$/.test(trig.tagName))return;
      e.preventDefault();
      triggerFlow(trig.getAttribute('data-flow'),readInput(trig.closest('form'),trig.getAttribute('data-flow-input')));
    });
    document.addEventListener('keydown',function(e){
      if(e.key!=='Enter')return;
      var inp=e.target.closest('input,textarea'); if(!inp)return;
      var fm=inp.closest('form[data-flow]'),fid=inp.getAttribute('data-flow-enter')||(fm&&fm.getAttribute('data-flow'));
      if(fid){e.preventDefault();triggerFlow(fid,inp.value||'');}
    });
    document.addEventListener('submit',function(e){e.preventDefault();var fm=e.target.closest('form[data-flow]');if(fm)triggerFlow(fm.getAttribute('data-flow'),readInput(fm));});
    document.addEventListener('mouseover',function(e){
      if(document.body.classList.contains('mapa-hints')&&tip){
        var el=e.target.closest('[data-flow]');
        if(el&&el.tagName!=='FORM'){
          var r=el.getBoundingClientRect();
          tip.textContent='▶ '+(el.getAttribute('data-ui-hint')||'Ver recorrido en mapa');
          tip.style.display='block'; tip.style.top=Math.max(6,r.top-28)+'px'; tip.style.left=Math.max(8,Math.min(window.innerWidth-210,r.left))+'px';
        }else{tip.style.display='none';}
      }
      if(document.body.classList.contains('mapa-regions')){
        var regEl=e.target.closest('.mapa-region'),key=regEl?(regEl.getAttribute('data-mapa-blocks')||''):'';
        if(key!==lastHoverKey){lastHoverKey=key;post({type:'region-hover',blocks:key?key.split(','):null});}
      }
    });
    document.addEventListener('mouseleave',function(){if(lastHoverKey){lastHoverKey='';post({type:'region-hover',blocks:null});}});
    window.addEventListener('scroll',placeAllBadges,true); window.addEventListener('resize',placeAllBadges);
    window.addEventListener('message',function(e){
      if(!e.data||e.data.channel!==CH)return;
      if(e.data.type==='apply')applyState(e.data);
      if(e.data.type==='highlight-block'){focusBlock=e.data.blockId||null;applyRegionFocus();}
    });
    post({type:'ready'});
  })();`;

  function buildUiPreviewSrcdoc(cssText, bodyHtml) {
    const safeCss = String(cssText || '').replace(/<\/style>/gi, '<\\/style>');
    return [
      '<!doctype html><html lang="es"><head><meta charset="utf-8">',
      '<meta name="viewport" content="width=device-width,initial-scale=1">',
      `<style>${safeCss}</style><style data-mapa-bridge>${BRIDGE_CSS}</style>`,
      '</head><body class="mapa-hints mapa-regions">',
      `<div id="mapa-ui-root">${bodyHtml || ''}</div>`,
      '<div id="mapa-region-badges"></div><div id="mapa-zone-badges"></div><div id="mapa-hover-tip"></div>',
      `<script>${BRIDGE_JS}<\/script></body></html>`
    ].join('');
  }

  ns.buildUiPreviewSrcdoc = buildUiPreviewSrcdoc;
})(window.MapaArq);
