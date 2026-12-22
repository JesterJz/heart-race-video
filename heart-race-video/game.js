// Luật chơi, tách khỏi mạng để dễ kiểm thử.
export const MAX_TAPS_PER_SEC = 16; // nhiều ngón tay cùng bấm vẫn được, auto-click bị chặn
export const COUNTDOWN_MS = 2700;
const BURST = 16, WINDOW = 1500, FULL_SPEED_CPS = 7; // 7 tim/giây/người = tốc độ tối đa

export class Game {
  constructor(settings) { this.settings = settings; this.players = new Map(); this.reset(); }
  reset() { this.phase = 'lobby'; this.total = 0; this.target = 0; this.crew = 0; this.recent = []; this.since = 0; }
  join(id, now) { this.players.set(id, { tokens: BURST, at: now }); }
  leave(id) { this.players.delete(id); }
  start(now) {
    if (this.phase !== 'lobby') return false;
    this.crew = Math.max(1, this.players.size);
    this.target = this.settings.target > 0 ? this.settings.target : this.crew * this.settings.perPerson;
    this.phase = 'countdown'; this.since = now; return true;
  }
  tick(now) {
    if (this.phase === 'countdown' && now - this.since >= COUNTDOWN_MS) { this.phase = 'race'; this.since = now; return true; }
    return false;
  }
  tap(id, n, now) {
    const p = this.players.get(id);
    if (!p || this.phase !== 'race' || !Number.isFinite(n) || n < 1) return 0;
    p.tokens = Math.min(BURST, p.tokens + (now - p.at) / 1000 * MAX_TAPS_PER_SEC); p.at = now;
    const ok = Math.min(Math.floor(n), Math.floor(p.tokens), this.target - this.total);
    if (ok <= 0) return 0;
    p.tokens -= ok; this.total += ok; this.recent.push([now, ok]);
    if (this.total >= this.target) this.boost(now);
    return ok;
  }
  boost(now) { if (this.phase !== 'race' && this.phase !== 'countdown') return false; this.total = this.target; this.phase = 'journey'; this.since = now; return true; }
  finish(now) { if (this.phase !== 'journey') return false; this.phase = 'finale'; this.since = now; return true; }
  cps(now) {
    while (this.recent.length && now - this.recent[0][0] > WINDOW) this.recent.shift();
    return this.recent.reduce((s, r) => s + r[1], 0) / (WINDOW / 1000);
  }
  state(now) {
    const cps = this.phase === 'race' ? this.cps(now) : 0;
    return { t: 'state', phase: this.phase, elapsed: now - this.since, players: this.players.size, total: this.total, target: this.target,
      cps: Math.round(cps), speed: Math.min(1, cps / (Math.max(1, this.crew) * FULL_SPEED_CPS)) };
  }
}
