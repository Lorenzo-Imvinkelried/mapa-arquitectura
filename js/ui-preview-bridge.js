window.MapaArq = window.MapaArq || {};

/**
 * Genera el HTML autocontenido (srcdoc) para el iframe sandboxed.
 * Soporta data-flow, presets, toggles, regiones por bloque, foco del camino activo y spotlight de sub-bloques.
 */
(function (ns) {
  const BRIDGE_CSS = [
    'body.mapa-hints [data-flow]{outline:1px dashed rgba(59,130,246,.7)!important;outline-offset:2px;cursor:pointer!important}',
    'body.mapa-hints [data-flow]:hover{outline:1.5px solid #2563eb!important}',
    'body.mapa-regions .mapa-region{box-shadow:inset 0 0 0 1.5px var(--mr-c,#3b82f6)!important;border-radius:3px;transition:box-shadow 160ms cubic-bezier(.16,1,.3,1),background-color 160ms}',
    'body.mapa-regions.mapa-has-flow .mapa-region.mapa-region-muted{box-shadow:inset 0 0 0 1px rgba(120,120,130,.32)!important;opacity:.72}',
    'body.mapa-regions.mapa-has-flow .mapa-region.mapa-region-flow{box-shadow:inset 0 0 0 2.5px #2563eb!important;background-color:rgba(37,99,235,.09)!important;opacity:1}',
    '.mapa-region.mapa-region-focus{box-shadow:inset 0 0 0 2.5px var(--mr-c,#2563eb)!important;outline:2px solid var(--mr-c,#2563eb)!important;outline-offset:2px;opacity:1!important}',
    '.mapa-zone-active{outline:2px solid var(--mz-c,#2563eb)!important;outline-offset:3px;border-radius:3px!important}',
    '.mapa-zone-active.tone-ok{--mz-c:#15803d}.mapa-zone-active.tone-ai{--mz-c:#171717}',
    '.mapa-sub-spot{outline:2.5px solid #f59e0b!important;outline-offset:3px;background-color:rgba(245,158,11,.14)!important;border-radius:3px!important}',
    '#mapa-region-badges,#mapa-zone-badges{position:fixed;inset:0;pointer-events:none;z-index:99996}#mapa-zone-badges{z-index:99998}',
    '.mapa-rbadge{position:fixed;pointer-events:auto;cursor:pointer;display:inline-flex;align-items:center;gap:4px;font:600 10px/1.15 ui-monospace,Consolas,monospace;padding:2px 6px;border-radius:3px;border:none;color:#fff;white-space:nowrap;opacity:.92;transition:transform 140ms cubic-bezier(.16,1,.3,1),opacity 140ms}',
    '.mapa-rbadge:hover,.mapa-rbadge.focus{transform:translateY(-1px);opacity:1}.mapa-rbadge.dim{opacity:.2}.mapa-rbadge.in-flow{background:#2563eb!important;opacity:1}',
    '.mapa-zbadge{position:fixed;font:600 10.5px/1.2 ui-monospace,Consolas,monospace;padding:2px 7px;border-radius:3px;background:#2563eb;color:#fff;white-space:nowrap}',
    '.mapa-zbadge.tone-ok{background:#15803d}.mapa-zbadge.tone-ai{background:#171717}.mapa-zbadge.sub-spot{background:#d97706;color:#fff}',
    '#mapa-hover-tip{position:fixed;display:none;pointer-events:none;z-index:99999;font:600 10.5px/1.25 ui-monospace,Consolas,monospace;padding:3px 7px;border-radius:3px;background:#171717;color:#fff;white-space:nowrap}'
  ].join('');

  const BRIDGE_JS = `(function(){
    var CH='mapa-arq-ui',root=document.getElementById('mapa-ui-root'),INITIAL=root?root.innerHTML:'';
    var rBadges=document.getElementById('mapa-region-badges'),zBadges=document.getElementById('mapa-zone-badges'),tip=document.getElementById('mapa-hover-tip');
    var activeZones=[],regions=[],focusBlock=null,flowActive=false,flowSels=[],subSpot=null,lastHoverKey='';
    function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
    function interp(s,v,def,asHtml){var val=(v&&String(v).trim())||(def||'');return String(s).replace(/\\{\\{input\\}\\}/g,asHtml?esc(val):val);}
    function post(msg){window.parent.postMessage(Object.assign({channel:CH},msg),'*');}
    function readInput(scope,sel){var inp=sel?document.querySelector(sel):(scope&&scope.querySelector('input[type="text"],input:not([type]),textarea'));return inp?inp.value:'';}
    function triggerFlow(fid,val){if(fid)post({type:'trigger',flowId:fid,inputValue:val||''});}
    function isRegionInFlow(el,rg){
      if(!flowActive)return false;
      if(flowSels.indexOf(rg.sel)>=0)return true;
      for(var i=0;i<flowSels.length;i++){try{var t=document.querySelector(flowSels[i]);if(t&&(el===t||el.contains(t)||t.contains(el)))return true;}catch(_){}}
      return false;
    }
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
            var inFl=isRegionInFlow(el,rg),b=document.createElement('button'); b.type='button';
            var match=focusBlock&&(rg.blockId===focusBlock||(rg.extraBlocks||[]).indexOf(focusBlock)>=0);
            b.className='mapa-rbadge'+(flowActive?(inFl?' in-flow':' dim'):(focusBlock?(match?' focus':' dim'):''));
            b.style.background=rg.color||'#3b82f6';
            b.textContent=(flowActive&&inFl?'CAMINO · ':'')+(rg.tag||rg.label||rg.blockId);
            b.title='Bloque: '+(rg.label||rg.blockId)+' (clic para ver en el mapa)';
            b.style.top=Math.max(2,r.top-10)+'px'; b.style.right=Math.max(6,window.innerWidth-r.right+4)+'px';
            b.addEventListener('mouseenter',function(){post({type:'region-hover',blocks:[rg.blockId].concat(rg.extraBlocks||[])});});
            b.addEventListener('mouseleave',function(){post({type:'region-hover',blocks:null});});
            b.addEventListener('click',function(ev){ev.stopPropagation();post({type:'region-click',blockId:rg.blockId});});
            rBadges.appendChild(b);
          });
        }
      }
      if(zBadges){
        zBadges.innerHTML='';
        var list=activeZones.slice();
        if(subSpot&&subSpot.sel)list.push({sel:subSpot.sel,label:subSpot.label||'Controlado por este sub-bloque',subSpot:true});
        list.forEach(function(z){
          var el=document.querySelector(z.sel); if(!el||!z.label)return;
          var r=el.getBoundingClientRect(); if(!r.width&&!r.height)return;
          var b=document.createElement('div');
          b.className='mapa-zbadge'+(z.subSpot?' sub-spot':(z.tone?' tone-'+z.tone:''));
          if(z.color&&!z.subSpot)b.style.background=z.color;
          b.textContent=z.label;
          b.style.top=Math.max(6,r.top-24)+'px'; b.style.left=Math.max(8,Math.min(window.innerWidth-240,r.left))+'px';
          zBadges.appendChild(b);
        });
      }
    }
    function applySubSpot(){
      document.querySelectorAll('.mapa-sub-spot').forEach(function(el){el.classList.remove('mapa-sub-spot');});
      if(subSpot&&subSpot.sel){try{document.querySelectorAll(subSpot.sel).forEach(function(el,idx){el.classList.add('mapa-sub-spot');if(idx===0&&subSpot.scroll&&el.scrollIntoView)el.scrollIntoView({block:'nearest',behavior:'smooth'});});}catch(_){}}
      placeAllBadges();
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
      document.body.classList.toggle('mapa-has-flow',Boolean(flowActive));
      document.querySelectorAll('.mapa-region').forEach(function(el){el.classList.remove('mapa-region','mapa-region-focus','mapa-region-flow','mapa-region-muted');el.style.removeProperty('--mr-c');el.removeAttribute('data-mapa-blocks');});
      regions.forEach(function(rg){
        var el=document.querySelector(rg.sel); if(!el)return;
        el.classList.add('mapa-region'); el.style.setProperty('--mr-c',rg.color||'#3b82f6');
        el.setAttribute('data-mapa-blocks',[rg.blockId].concat(rg.extraBlocks||[]).join(','));
        if(flowActive)el.classList.add(isRegionInFlow(el,rg)?'mapa-region-flow':'mapa-region-muted');
      });
      applyRegionFocus();
    }
    function applyState(m){
      if(m.reset!==false&&root)root.innerHTML=INITIAL;
      if(m.highlightActions!==undefined)document.body.classList.toggle('mapa-hints',!!m.highlightActions);
      flowActive=Boolean(m.flowActive); flowSels=Array.isArray(m.flowSels)?m.flowSels:[]; subSpot=m.subSpot||null;
      applyPatches(m.patches,m.inputValue,m.defaultInput); applyRegions(m.regions,m.showRegions);
      document.querySelectorAll('.mapa-zone-active').forEach(function(el){el.classList.remove('mapa-zone-active','tone-ok','tone-ai');el.style.removeProperty('--mz-c');});
      activeZones=Array.isArray(m.zones)?m.zones:[];
      activeZones.forEach(function(z,idx){
        var el=document.querySelector(z.sel); if(!el)return;
        el.classList.add('mapa-zone-active'); if(z.tone)el.classList.add('tone-'+z.tone); if(z.color)el.style.setProperty('--mz-c',z.color);
        if(idx===0&&el.scrollIntoView)el.scrollIntoView({block:'nearest',behavior:'smooth'});
      });
      applySubSpot(); setTimeout(placeAllBadges,120);
    }
    document.addEventListener('click',function(e){
      var tog=e.target.closest('[data-ui-toggle]'); if(tog){e.preventDefault();var t=document.querySelector(tog.getAttribute('data-ui-toggle'));if(t)t.classList.toggle('open');placeAllBadges();return;}
      var pre=e.target.closest('[data-ui-preset]'); if(pre){e.preventDefault();post({type:'preset',preset:pre.getAttribute('data-ui-preset')});return;}
      var btn=e.target.closest('button[type="submit"],input[type="submit"]');
      if(btn){var fm=btn.closest('form[data-flow]'),fid=btn.getAttribute('data-flow')||(fm&&fm.getAttribute('data-flow'));if(fid){e.preventDefault();triggerFlow(fid,readInput(fm,btn.getAttribute('data-flow-input')));return;}}
      var trig=e.target.closest('[data-flow]'); if(!trig||/^(FORM|INPUT|TEXTAREA|SELECT)$/.test(trig.tagName))return;
      e.preventDefault(); triggerFlow(trig.getAttribute('data-flow'),readInput(trig.closest('form'),trig.getAttribute('data-flow-input')));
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
        if(el&&el.tagName!=='FORM'){var r=el.getBoundingClientRect();tip.textContent='→ '+(el.getAttribute('data-ui-hint')||'Ver recorrido en mapa');tip.style.display='block';tip.style.top=Math.max(6,r.top-28)+'px';tip.style.left=Math.max(8,Math.min(window.innerWidth-210,r.left))+'px';}else{tip.style.display='none';}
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
      if(e.data.type==='highlight-sel'){subSpot=e.data.sel?{sel:e.data.sel,label:e.data.label||'',scroll:!!e.data.scroll}:null;applySubSpot();}
    });
    post({type:'ready'});
  })();`;

  function buildUiPreviewSrcdoc(cssText, bodyHtml) {
    const safeCss = String(cssText || '').replace(/<\/style>/gi, '<\\/style>');
    return [
      '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">',
      `<style>${safeCss}</style><style data-mapa-bridge>${BRIDGE_CSS}</style></head><body class="mapa-hints mapa-regions">`,
      `<div id="mapa-ui-root">${bodyHtml || ''}</div><div id="mapa-region-badges"></div><div id="mapa-zone-badges"></div><div id="mapa-hover-tip"></div>`,
      `<script>${BRIDGE_JS}<\/script></body></html>`
    ].join('');
  }

  ns.buildUiPreviewSrcdoc = buildUiPreviewSrcdoc;
})(window.MapaArq);
