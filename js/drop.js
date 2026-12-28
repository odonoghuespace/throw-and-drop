// Drop: a ball let go from rest at the same height on every world, side by side, at one shared scale.
// Each column's ground is that world's surface with its true curvature at this scale.
import { makeRadial, gravity } from './physics.js';
import { makeDropAir } from './air.js';
import { SHAPES } from './objects.js';
import { DROP_HEIGHTS } from './data.js';
import { FONT, NUM, TEXT, TEXT2, TEXT3, BG, clamp, sig, fmtLen, fmtTime, fmtSpeed, fmtKmh, niceStep, tickLabel, drawGround, columnHead, bandLayout, headHeight } from './util.js';

const OBJ = { fill: 'rgba(205,214,228,0.10)', stroke: 'rgba(222,229,240,0.8)', dark: BG, sand: 'rgba(196,164,104,0.30)', sandLine: 'rgba(226,203,156,0.85)' };

export class DropMode {
  constructor(env) { this.env = env; this.hi = DROP_HEIGHTS.findIndex(d => d.def); this.runs = []; this.endT = 0; }
  get D() { return DROP_HEIGHTS[this.hi]; }
  title() { return 'Dropping a ball on other worlds'; }
  sub() { return `Let go from ${this.D.short} up (${this.D.label}), all at the same moment · faded balls every ${fmtTime(this.ghost)} · ${this.env.air() ? 'Earth-like air' : 'no air'} · everything to scale`; }

  reset() {
    const H = this.D.h, air = this.env.air();
    this.air = air;
    this.runs = this.env.worlds().map(w => {
      const F = air ? makeDropAir(w, H) : makeRadial(w, H, 0);
      return { w, F, tLand: F.tLand, vImp: Math.abs(F.at(F.tLand).v) };
    });
    const tmin = Math.min(...this.runs.map(r => r.tLand));
    this.ghost = niceStep(tmin / 6);
    this.endT = Math.max(...this.runs.map(r => r.tLand));
  }

  draw(ctx, t) {
    const P = this.env.plot, n = this.runs.length, icons = this.env.icons, Wd = P.r - P.l;
    const sh = SHAPES[this.D.shape], H = this.D.h, narrow = Wd < 640;
    const { bands, per } = bandLayout(n, Wd - (narrow ? 48 : 170));
    const bandH = (P.b - P.t) / bands, colGuess = (Wd - (narrow ? 48 : 170)) / per;
    const fs = clamp(colGuess * 0.11, 11, 15), headH = headHeight(colGuess, 1) + 18, readH = 3 * fs + 40;
    const s = (bandH - headH - readH) / H;
    const refW = narrow ? 48 : clamp(sh.w * s * 1.08 + 64, 120, Wd * 0.24), x0 = P.l + refW, colW = (P.r - x0) / per;
    this.cols = { x0, colW, per, bandH, top: P.t };
    const step = niceStep(54 / s);
    for (let band = 0; band < bands; band++) {
      const top = P.t + band * bandH, topY = top + headH, gy = topY + H * s, Y = y => gy - y * s;
      for (let j = 0; j < per; j++) {
        const r = this.runs[band * per + j]; if (!r) break;
        const g = sig(gravity(r.w), 3);
        columnHead(ctx, r.w, icons[r.w.key], x0 + j * colW, colW, top + 2, [[colW < 92 ? `${g} m/s²` : `g = ${g} m/s²`]]);
      }
      // height grid, labels at the left, release line
      ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = 1; ctx.beginPath();
      for (let y = step; y < H * 0.999; y += step) { const sy = Math.round(Y(y)) + 0.5; ctx.moveTo(P.l + 46, sy); ctx.lineTo(P.r, sy); }
      ctx.stroke();
      ctx.font = `11px ${NUM}`; ctx.fillStyle = TEXT3; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      for (let y = 0; y < H * 0.999; y += step) if (Y(y) - Y(H) > 14) ctx.fillText(tickLabel(y, step), P.l + 42, Y(y));
      ctx.fillStyle = TEXT; ctx.font = `600 12px ${NUM}`; ctx.fillText(this.D.short, P.l + 42, Y(H));
      ctx.setLineDash([6, 5]); ctx.strokeStyle = 'rgba(242,183,5,0.55)'; ctx.beginPath();
      ctx.moveTo(P.l + 46, Math.round(Y(H)) + 0.5); ctx.lineTo(P.r, Math.round(Y(H)) + 0.5); ctx.stroke(); ctx.setLineDash([]);
      // the object it is dropped from, at the same scale (wide screens)
      if (!narrow) {
        ctx.save(); ctx.beginPath(); ctx.rect(P.l + 48, top, refW - 54, gy - top + 1); ctx.clip();
        ctx.translate(P.l + 48 + (refW - 54) / 2 - sh.w * s / 2, gy); ctx.scale(s, -s); sh.draw(ctx, 1 / s, OBJ);
        ctx.restore();
        ctx.strokeStyle = 'rgba(220,228,238,0.5)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(P.l + 48, gy + 0.5); ctx.lineTo(x0 - 6, gy + 0.5); ctx.stroke();
        ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
        const cxRef = P.l + 48 + (refW - 54) / 2;
        ctx.font = `13px ${FONT}`; ctx.fillStyle = TEXT2; ctx.fillText(sh.name, cxRef, gy + 20);
        ctx.font = `11px ${NUM}`; ctx.fillStyle = TEXT3; ctx.fillText(sh.dims, cxRef, gy + 35);
      }
      // one column per world
      for (let j = 0; j < per; j++) {
        const r = this.runs[band * per + j]; if (!r) break;
        const w = r.w, l = x0 + j * colW, cx = l + colW / 2;
        const rect = { l: l + 3, r: l + colW - 3, t: topY - 16, b: top + bandH };
        ctx.save(); ctx.beginPath(); ctx.rect(rect.l, rect.t, rect.r - rect.l, rect.b - rect.t); ctx.clip();
        drawGround(ctx, w, icons[w.key], cx, gy, w.R * s, { ...rect, b: w.R * s > 3 * (rect.b - rect.t) ? gy + 20 : rect.b });
        ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.setLineDash([2, 4]); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(cx, Y(H)); ctx.lineTo(cx, gy); ctx.stroke(); ctx.setLineDash([]);
        const tt = Math.min(t, r.tLand), yNow = Y(r.F.at(tt).y);
        let last = Infinity;
        ctx.fillStyle = w.colour;
        for (let k = 1; k * this.ghost < tt - 1e-9; k++) {
          const y = Y(r.F.at(k * this.ghost).y);
          if (Math.abs(y - last) < 9 || Math.abs(y - yNow) < 9) continue;
          last = y; ctx.globalAlpha = 0.32; ctx.beginPath(); ctx.arc(cx, y - 5.5, 4.5, 0, 2 * Math.PI); ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.beginPath(); ctx.arc(cx, yNow - 5.5, 5.5, 0, 2 * Math.PI); ctx.fillStyle = w.colour; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = BG; ctx.stroke();
        ctx.restore();
        // readouts under the ground
        const landed = t >= r.tLand, ry = gy + 22;
        ctx.fillStyle = 'rgba(5,7,11,0.72)'; ctx.fillRect(l + 4, ry, colW - 8, 3 * fs + 14);
        ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
        ctx.font = `${landed ? 600 : 400} ${fs + 1}px ${NUM}`; ctx.fillStyle = landed ? TEXT : TEXT2;
        ctx.fillText(fmtTime(landed ? r.tLand : t), cx, ry + fs + 3);
        ctx.font = `${fs - 1}px ${NUM}`; ctx.fillStyle = landed ? TEXT2 : TEXT3;
        const v = landed ? r.vImp : Math.abs(r.F.at(t).v);
        ctx.fillText(landed && colW >= 112 ? `hits at ${fmtSpeed(v)}` : fmtSpeed(v), cx, ry + 2 * fs + 7);
        if (landed) { ctx.fillStyle = TEXT3; ctx.fillText(fmtKmh(v), cx, ry + 3 * fs + 9); }
      }
    }
  }

  hover(mx, my) {
    const c = this.cols; if (!c) return null;
    const j = Math.floor((mx - c.x0) / c.colW), band = Math.floor((my - c.top) / c.bandH);
    if (j < 0 || j >= c.per || band < 0) return null;
    const r = this.runs[band * c.per + j]; if (!r) return null;
    const w = r.w;
    return `<b>${w.name}</b> <span class="g">g = ${sig(gravity(w), 3)} m/s²</span><br>` +
      `Falls ${fmtLen(this.D.h)} in ${fmtTime(r.tLand)}<br>Hits the ground at ${fmtSpeed(r.vImp)} (${fmtKmh(r.vImp)})` +
      (r.F.vt ? `<br><span class="g">In this air it can never fall faster than ${fmtSpeed(r.F.vt)}</span>` : '') +
      (w.surface === 'gas' ? '<br><span class="g">No solid surface: the ground here is the 1-bar level</span>' : '');
  }
  setHover() {}

  table() {
    return {
      head: ['World', 'Gravity (m/s²)', 'Fall time', 'Hits the ground at', '', ...(this.air ? ['Terminal speed'] : [])],
      rows: this.runs.map(r => [r.w.name, sig(gravity(r.w), 3), fmtTime(r.tLand), fmtSpeed(r.vImp), fmtKmh(r.vImp), ...(this.air ? [fmtSpeed(r.F.vt)] : [])]),
      note: `Dropped from rest, ${fmtLen(this.D.h)} up (${this.D.label}). ${this.env.airNote()}${this.air ? ' Terminal speed: the fastest the ball can fall there, where drag equals its weight.' : ''}`,
    };
  }
}
