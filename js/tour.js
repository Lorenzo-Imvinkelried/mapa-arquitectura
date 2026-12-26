window.MapaArq = window.MapaArq || {};

/**
 * Recorrido interactivo "Recorrer una compra" (pasos 1..7 + modo automático).
 */
(function (ns) {
  const tourBarEl = document.getElementById('tour-bar');
  const tourBtn = document.getElementById('toggle-tour');
  let timerId = null;

  function stopAuto() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
    ns.state.tourPlaying = false;
  }

  function getSteps() {
    return ns.getActiveTourSteps ? ns.getActiveTourSteps() : (ns.TOUR || []);
  }

  function startTour() {
    if (getSteps().length === 0) return;
    ns.state.view = 'live';
    ns.state.selectedId = null;
    ns.state.selectedEdgeId = null;
    ns.state.hoveredId = null;
    ns.state.tourIndex = 0;
    ns.renderApp();
  }

  function stopTour(silent) {
    stopAuto();
    ns.state.tourIndex = -1;
    if (!silent) ns.renderApp();
  }

  function toggleTour() {
    if (ns.state.tourIndex >= 0) {
      stopTour();
    } else {
      startTour();
    }
  }

  function stepTour(delta) {
    const steps = getSteps();
    if (ns.state.tourIndex < 0 || steps.length === 0) return;
    ns.state.tourIndex = (ns.state.tourIndex + delta + steps.length) % steps.length;
    ns.renderApp();
  }

  function toggleAutoPlay() {
    if (ns.state.tourPlaying) {
      stopAuto();
      renderTourBar();
      return;
    }
    ns.state.tourPlaying = true;
    renderTourBar();
    timerId = setInterval(() => {
      if (ns.state.tourIndex < 0 || ns.state.view !== 'live') {
        stopAuto();
        return;
      }
      stepTour(1);
    }, 2600);
  }

  function renderTourBar() {
    const steps = getSteps();
    const active = ns.state.view === 'live' && ns.state.tourIndex >= 0 && Boolean(steps[ns.state.tourIndex]);
    tourBtn.classList.toggle('active', active);
    tourBarEl.classList.toggle('hidden', !active);
    if (!active) return;

    const current = steps[ns.state.tourIndex];
    const dots = steps.map(
      (_, i) => `<button type="button" class="tour-dot ${i === ns.state.tourIndex ? 'active' : ''}" data-tour-step="${i}" title="Paso ${i + 1}"></button>`
    ).join('');

    tourBarEl.innerHTML = `
      <div class="tour-info">
        <strong>${ns.escapeHtml(current.title)}</strong>
        <span>${ns.escapeHtml(current.text)}</span>
      </div>
      <div class="tour-controls">
        <div class="tour-dots">${dots}</div>
        <button type="button" id="tour-prev">←</button>
        <button type="button" id="tour-auto">${ns.state.tourPlaying ? '⏸ Pausar' : '▶ Auto'}</button>
        <button type="button" id="tour-next">→</button>
        <button type="button" id="tour-close" title="Cerrar recorrido">✕</button>
      </div>
    `;

    document.getElementById('tour-prev').addEventListener('click', () => {
      stopAuto();
      stepTour(-1);
    });
    document.getElementById('tour-next').addEventListener('click', () => {
      stopAuto();
      stepTour(1);
    });
    document.getElementById('tour-auto').addEventListener('click', toggleAutoPlay);
    document.getElementById('tour-close').addEventListener('click', stopTour);

    tourBarEl.querySelectorAll('[data-tour-step]').forEach((dot) => {
      dot.addEventListener('click', () => {
        stopAuto();
        ns.state.tourIndex = Number(dot.dataset.tourStep);
        ns.renderApp();
      });
    });
  }

  ns.startTour = startTour;
  ns.toggleTour = toggleTour;
  ns.stopTour = stopTour;
  ns.stepTour = stepTour;
  ns.renderTourBar = renderTourBar;
})(window.MapaArq);
