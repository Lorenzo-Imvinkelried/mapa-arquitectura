window.MapaArq = window.MapaArq || {};

/**
 * CSS fiel estilo Swagger UI para la puerta de pruebas REST de ejemplo.
 */
window.MapaArq.UI_PREVIEW_CSS = `
* { box-sizing: border-box; }
body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #fafafa; color: #3b4151; font-size: 13.5px; }
.sw-top { background: #1b1b1b; color: #fff; padding: 12px 22px; display: flex; align-items: center; justify-content: space-between; }
.sw-brand { font-size: 17px; font-weight: 800; letter-spacing: -0.02em; display: flex; align-items: center; gap: 8px; }
.sw-badge { background: #89bf04; color: #1b1b1b; font-size: 11px; font-weight: 800; padding: 2px 7px; border-radius: 999px; }
.sw-wrap { max-width: 900px; margin: 0 auto; padding: 18px 22px 40px; display: grid; gap: 14px; }
.sw-sec { background: #fff; border: 1px solid #d9dee7; border-radius: 8px; padding: 12px 14px; display: grid; gap: 8px; }
.sw-sec-title { font-size: 14px; font-weight: 800; display: flex; align-items: center; justify-content: space-between; }
.sw-sec-sub { font-size: 11.5px; color: #64748b; font-weight: 600; font-family: ui-monospace, Consolas, monospace; }
.op { display: flex; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 6px; border: 1px solid #d9dee7; background: #f8fafc; }
.op-post { background: #ecfdf5; border-color: #86efac; }
.op-get { background: #eff6ff; border-color: #93c5fd; }
.op-patch { background: #fffbeb; border-color: #fcd34d; }
.op-m { font-family: ui-monospace, Consolas, monospace; font-size: 11px; font-weight: 800; padding: 4px 9px; border-radius: 4px; color: #fff; min-width: 58px; text-align: center; }
.m-post { background: #49cc90; }
.m-get { background: #61affe; }
.m-patch { background: #fca130; }
.op-path { font-family: ui-monospace, Consolas, monospace; font-size: 12.5px; font-weight: 700; color: #1e293b; }
.op-desc { font-size: 12px; color: #475569; flex: 1; }
.try-btn { border: 1px solid #cbd5e1; background: #fff; color: #0f172a; font-weight: 700; font-size: 11.5px; padding: 5px 10px; border-radius: 5px; cursor: pointer; }
.try-btn:hover { background: #0f172a; color: #fff; border-color: #0f172a; }
.sw-resp { background: #0f172a; color: #e2e8f0; border-radius: 8px; padding: 12px 14px; font-family: ui-monospace, Consolas, monospace; font-size: 12px; line-height: 1.5; }
.sw-resp-head { display: flex; justify-content: space-between; color: #94a3b8; font-size: 11px; margin-bottom: 6px; border-bottom: 1px solid #1e293b; padding-bottom: 5px; }
.sw-resp pre { margin: 0; white-space: pre-wrap; color: #86efac; }
.sw-resp.err pre { color: #fca5a5; }
`;
