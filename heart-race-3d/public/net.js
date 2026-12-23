// Kết nối tự nối lại khi rớt mạng
export function connect(hello, on) {
  let ws, wait = 400, stop = false, timer;
  const open = () => {
    clearTimeout(timer); ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
    ws.onopen = () => { wait = 400; ws.send(JSON.stringify(hello())); on.open?.(); };
    ws.onmessage = (e) => { const m = JSON.parse(e.data); on[m.t]?.(m); };
    ws.onclose = () => { on.close?.(); if (!stop) { timer = setTimeout(open, wait); wait = Math.min(wait * 1.6, 4000); } };
  };
  open();
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !stop && ws.readyState === 3) open(); });
  return { send: (o) => ws.readyState === 1 && (ws.send(JSON.stringify(o)), true), close: () => { stop = true; clearTimeout(timer); ws.close(); } };
}
export const HEART = 'M50 90C20 66 4 48 4 28 4 13 15 4 27 4c10 0 18 6 23 15C55 10 63 4 73 4c12 0 23 9 23 24 0 20-16 38-46 62z';
