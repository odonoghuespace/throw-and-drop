// Throw: one ball per world, thrown left to right from the ground, over familiar objects, all on one equal-scale chart.
// Height is above the ground under the ball; distance is along the (curved) ground, so small worlds are unrolled flat.
import { makeThrow, gravity, escapeSpeed } from './physics.js';
import { makeThrowAir } from './air.js';
import { SHAPES } from './objects.js';
import { THROW_OBJECTS } from './data.js';
import { FONT, NUM, TEXT, TEXT2, TEXT3, BG, clamp, sig, fmtLen, fmtTime, fmtKmh, niceStep, tickLabel, drawDisc, haloText } from './util.js';

const OBJ = { fill: 'rgba(205,214,228,0.09)', stroke: 'rgba(222,229,240,0.75)', dark: BG, sand: 'rgba(196,164,104,0.30)', sandLine: 'rgba(226,203,156,0.85)' };
const N = 900;            // samples per path

export class ThrowMode {
  constructor(env) {
    this.env = env; this.kmh = 72; this.v = 20; this.deg = 45; this.order = 'together';
    this.cam = { s: 50, xl: -1.6, ox: 0, oy: 0, auto: true, init: true };
    this.hoverKey = null; this.runs = []; this.endT = 0;
  }
  title() { return 'How far can you throw a ball?'; }
  sub() {
    return `Thrown at ${this.kmh} km/h (${sig(this.kmh * 0.62137119, 3)} mph), ${this.deg}° up, ` +
      `${this.order === 'together' ? 'all at once' : 'one after another'} · ${this.env.air() ? 'Earth-like air' : 'no air'} · everything to scale`;
  }

  reset() {
    const ws = this.env.worlds(), air = this.env.air();
    this.runs = ws.map(w => ({ w, T: air ? makeThrowAir(w, this.v, this.deg) : makeThrow(w, this.v, this.deg) }));
    const bound = this.runs.filter(r => !r.T.escapes && isFinite(r.T.tof));
    this.boundX = bound.length ? Math.max(...bound.map(r => r.T.range)) : 0;
    this.boundY = bound.length ? Math.max(...bound.map(r => r.T.apo)) : 0;
    const far = Math.max(this.boundX, 30), v = Math.max(this.v, 0.1);
    for (const r of this.runs) {
      const T = r.T, esc = T.escapes || !isFinite(T.tof);
      r.esc = esc;
      r.tEnd = esc ? Math.min(Math.max(8, 30 * far / v), 1e8) : T.tof;
      r.dur = esc ? Math.min(r.tEnd, Math.max(5, 1.5 * far / v)) : T.tof;
      if (T.path) { ({ x: r.px, y: r.py, t: r.pt } = T.path(N)); continue; }   // with air: points evenly spaced along the path
      r.px = new Float64Array(N + 1); r.py = new Float64Array(N + 1); r.pt = new Float64Array(N + 1);
      for (let i = 0; i <= N; i++) {
        const t = r.tEnd * (esc ? (i / N) ** 2 : i / N), p = T.at(t);
        r.px[i] = p.x; r.py[i] = p.y; r.pt[i] = t;
      }
    }
    let t0 = 0;
    for (const r of this.runs) {
      r.start = this.order === 'together' ? 0 : t0;
      if (this.order !== 'together') t0 = r.start + r.dur + 0.8;
    }
    const ends = this.runs.filter(r => this.order !== 'together' || !r.esc || !bound.length).map(r => r.start + r.dur);
    this.endT = ends.length ? Math.max(...ends) : 0;
    this.cam.auto = true; this.cam.init = true; this.env.autoButton(false);
  }

  update(t) {
    for (const r of this.runs) {
      r.tt = t - r.start; r.on = r.tt > 0;
      if (!r.on) continue;
      const T = r.T, tc = r.esc ? r.tt : Math.min(r.tt, T.tof);
      r.cur = T.at(tc);
      r.landed = !r.esc && r.tt >= T.tof;
      r.ex = r.landed ? T.range : r.cur.x;
      r.ey = r.landed || tc >= T.tApo ? T.apo : r.cur.y;
      if (r.esc) r.ey = Math.max(r.ey || 0, r.cur.y);
    }
  }

  camera(dtR, L, Rr, top, gy) {
    const c = this.cam;
    if (!c.auto) return;
    let ex = 0, ey = 0;
    for (const r of this.runs) if (r.on) {
      const capX = r.esc && this.boundX > 0 ? 1.3 * this.boundX : Infinity, capY = r.esc && this.boundX > 0 ? 1.3 * this.boundY : Infinity;
      ex = Math.max(ex, Math.min(r.ex, capX)); ey = Math.max(ey, Math.min(r.ey, capY));
    }
    const wantX = Math.max(10, ex * 1.05 + 0.5), wantY = Math.max(3.2, ey * 1.14 + 0.2);
    const xl = -Math.max(1.6, 0.06 * wantX);
    const s = Math.min((Rr - L) / (wantX - xl), (gy - top) / wantY);
    if (c.init) { c.s = s; c.xl = xl; c.init = false; }
    else {
      const k = 1 - Math.exp(-dtR / 0.3);
      c.s = Math.exp(Math.log(c.s) + (Math.log(s) - Math.log(c.s)) * k);
      c.xl += (xl - c.xl) * k;
      // the easing must not fall behind the balls: zoom out at once if one would leave the chart
      c.s = Math.min(c.s, (Rr - L - 10) / Math.max(1e-9, ex - c.xl), (gy - top - 10) / Math.max(1e-9, ey));
    }
    c.ox = L - c.xl * c.s; c.oy = gy;
  }

  draw(ctx, t, dtR) {
    // room under the ground for the ticks and as many rows of landing labels as they need
    ctx.font = `12px ${NUM}`;
    const need = this.runs.filter(r => !r.esc).reduce((a, r) => a + 28 + ctx.measureText(`${r.w.name}  ${fmtLen(r.T.range)}`).width, 0);
    const nRows = clamp(Math.ceil(need / (0.9 * (this.env.plot.r - this.env.plot.l))), 2, 6), LABEL_H = 32 + 20 * nRows;
    const P = this.env.plot, L = P.l + 58, Rr = P.r - 16, top = P.t + 6, gy = P.b - LABEL_H;
    this.box = { L, Rr, top, gy, P };
    this.update(t);
    this.camera(dtR, L, Rr, top, gy);
    const { s, ox, oy } = this.cam, X = x => ox + x * s, Y = y => oy - y * s;

    // ground band, grid and ticks
    ctx.fillStyle = '#0a0d13'; ctx.fillRect(P.l, Math.max(Y(0), top), P.r - P.l, P.b - Math.max(Y(0), top));
    this.labelH = LABEL_H;
    const step = niceStep(84 / s);
    ctx.save(); ctx.beginPath(); ctx.rect(L, top, Rr - L, gy - top + LABEL_H); ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,0.055)'; ctx.lineWidth = 1; ctx.beginPath();
    const x0 = Math.ceil(((L - ox) / s) / step) * step, x1 = (Rr - ox) / s;
    for (let x = x0; x <= x1; x += step) { const sx = Math.round(X(x)) + 0.5; ctx.moveTo(sx, top); ctx.lineTo(sx, Math.min(Y(0), gy)); }
    const yTop = (oy - top) / s;
    for (let y = Math.max(step, Math.ceil(((oy - gy) / s) / step) * step); y <= yTop; y += step) { const sy = Math.round(Y(y)) + 0.5; ctx.moveTo(L, sy); ctx.lineTo(Rr, sy); }
    ctx.stroke(); ctx.restore();
    ctx.font = `11px ${NUM}`; ctx.fillStyle = TEXT3; ctx.textBaseline = 'middle';
    ctx.textAlign = 'right';
    for (let y = Math.max(step, Math.ceil(((oy - gy) / s) / step) * step); y <= yTop; y += step) if (Y(y) > top + 16) ctx.fillText(tickLabel(y, step), L - 7, Y(y));   // clear of 'height'
    ctx.textAlign = 'center';
    if (Y(0) < P.b - 14) for (let x = x0; x <= x1; x += step) ctx.fillText(tickLabel(x, step), X(x), Y(0) + 12);
    ctx.textAlign = 'right'; ctx.fillText('height', L - 7, top + 4);

    ctx.save(); ctx.beginPath(); ctx.rect(L, top, Rr - L, P.b - top); ctx.clip();
    // ground line
    ctx.strokeStyle = 'rgba(220,228,238,0.55)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(L, Math.round(Y(0)) + 0.5); ctx.lineTo(Rr, Math.round(Y(0)) + 0.5); ctx.stroke();

    // objects
    const labels = [];
    for (const o of THROW_OBJECTS) {
      const sh = SHAPES[o.shape], wpx = sh.w * s, hpx = sh.h * s;
      if (Math.max(wpx, hpx) < 0.8 || X(o.x) > Rr + 10 || X(o.x + sh.w) < L - 10) continue;
      ctx.save(); ctx.translate(X(o.x), Y(0)); ctx.scale(s, -s);
      ctx.globalAlpha = clamp(Math.max(wpx, hpx) / 6, 0.25, 1);
      sh.draw(ctx, 1 / s, OBJ); ctx.restore();
      const lx = X(o.x + sh.w / 2);
      if (hpx > 13 && Y(sh.labelH || sh.h) > top + 30 && lx > L + 20 && lx < Rr - 20) labels.push({ sh, x: X(o.x + sh.w / 2), y: Y(sh.labelH || sh.h) - 8 });
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    for (const lb of labels) {
      ctx.font = `13px ${FONT}`; haloText(ctx, lb.sh.name, lb.x, lb.y - 13, TEXT2);
      ctx.font = `11px ${NUM}`; haloText(ctx, lb.sh.dims, lb.x, lb.y, TEXT3);
    }

    // paths and balls
    const hk = this.hoverKey;
    for (const r of this.runs) if (r.on) {
      const dim = hk && hk !== r.w.key;
      ctx.globalAlpha = dim ? 0.22 : 1;
      ctx.strokeStyle = r.w.colour; ctx.lineWidth = hk === r.w.key ? 3 : 2; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(X(0), Y(0));
      let i = 1;
      for (; i <= N && r.pt[i] <= r.tt; i++) ctx.lineTo(X(r.px[i]), Y(r.py[i]));
      if (!r.landed) ctx.lineTo(X(r.cur.x), Y(r.cur.y));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // the highest point of the hovered path
    const hr = this.runs.find(r => r.on && r.w.key === hk);
    if (hr && isFinite(hr.T.apo) && hr.tt >= hr.T.tApo) {
      const ax = X(hr.T.at(hr.T.tApo).x), ay = Y(hr.T.apo);
      ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(230,236,244,0.6)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax, Y(0)); ctx.stroke(); ctx.setLineDash([]);
      ctx.font = `12px ${NUM}`; ctx.textAlign = 'center'; haloText(ctx, `highest ${fmtLen(hr.T.apo)}`, ax, ay - 10);
    }
    for (const r of this.runs) if (r.on) {
      const bx = X(r.cur.x), by = Y(r.cur.y);
      if (bx < L - 6 || bx > Rr + 6 || by < top - 6) continue;
      ctx.globalAlpha = hk && hk !== r.w.key ? 0.3 : 1;
      ctx.beginPath(); ctx.arc(bx, by, 5, 0, 2 * Math.PI); ctx.fillStyle = r.w.colour; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = BG; ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // balls off the chart: an arrow at the edge pointing at the ball, with a label. Labels on the same side are stacked
    // so they never overlap, and each arrow moves with its label.
    ctx.font = `12px ${NUM}`; ctx.textBaseline = 'middle';
    const offs = [], clear = this.cam.auto ? 0 : 26;        // keep clear of the Auto zoom button at the top right
    for (const r of this.runs) if (r.on && !r.landed) {
      const bx = X(r.cur.x), by = Y(r.cur.y);
      if (bx >= L && bx <= Rr && by >= top) continue;
      const ex = clamp(bx, L + 10, Rr - 10), ey = clamp(by, top + 10 + (ex > Rr - 100 ? clear : 0), gy - 10);
      const below = ey < top + 20 ? 10 : 0;                 // at the top edge the label sits under its arrow
      offs.push({ r, bx, by, ex, ey, below, right: ex > Rr - 140, ly: ey + below });
    }
    for (const right of [true, false]) {
      let prev = right && clear ? top + 14 : -Infinity;
      for (const o of offs.filter(o => o.right === right).sort((a, b) => a.ly - b.ly)) {
        o.ly = Math.max(o.ly, prev + 16); prev = o.ly;
        if (o.ly > gy - 4) break;
        const ay = o.ly - o.below;
        ctx.save(); ctx.translate(o.ex, ay); ctx.rotate(Math.atan2(o.by - ay, o.bx - o.ex));
        ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-5, -5); ctx.lineTo(-5, 5); ctx.closePath(); ctx.fillStyle = o.r.w.colour; ctx.fill(); ctx.restore();
        ctx.textAlign = right ? 'right' : 'left';
        haloText(ctx, `${o.r.w.name}${o.r.esc ? ': escaping' : ''}  ${fmtLen(o.r.cur.y)} up`, o.ex + (right ? -12 : 12), o.ly);
      }
    }

    // landing labels under the ground: two rows, nudged apart, each joined to its landing point
    const labs = this.runs.filter(r => r.landed && X(r.T.range) >= L - 2 && X(r.T.range) <= Rr + 2)
      .map(r => ({ r, x: X(r.T.range), text: `${r.w.name}  ${fmtLen(r.T.range)}` })).sort((a, b) => a.x - b.x);
    ctx.font = `12px ${NUM}`;
    const rowsY = [...Array(nRows).keys()].map(k => Y(0) + 38 + 20 * k), rows = rowsY.map(() => []);
    labs.forEach((lb, i) => { lb.w = 18 + ctx.measureText(lb.text).width; rows[i % nRows].push(lb); });
    for (const row of rows) {
      let end = -Infinity;
      for (const lb of row) { lb.x0 = Math.max(lb.x - lb.w / 2, end + 10, P.l + 4); end = lb.x0 + lb.w; }
      let start = P.r - 4;
      for (let i = row.length - 1; i >= 0; i--) { const lb = row[i]; lb.x0 = Math.min(lb.x0, start - lb.w); start = lb.x0 - 10; }
    }
    rows.forEach((row, k) => {
      for (const lb of row) {
        const ly = rowsY[k], cx = lb.x0 + 7;
        if (ly > P.b - 4) continue;
        const dim = hk && hk !== lb.r.w.key;
        ctx.globalAlpha = dim ? 0.35 : 1;
        ctx.strokeStyle = lb.r.w.colour; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(lb.x, Y(0) + 1); ctx.lineTo(lb.x, Y(0) + 20); ctx.lineTo(cx, ly - 7); ctx.stroke();
        drawDisc(ctx, this.env.icons[lb.r.w.key], cx, ly, lb.r.w.key === 'saturn' ? 5 : 6);
        ctx.textAlign = 'left'; haloText(ctx, lb.text, lb.x0 + 17, ly + 1);
      }
    });
    ctx.globalAlpha = 1;
  }

  // the chips above the chart
  strip() {
    return this.runs.map(r => {
      let a = '', b = '', c = '', cls = '';
      if (r.on) {
        if (r.esc) { a = 'escapes'; b = `${fmtLen(r.cur.y)} up`; c = 'never lands'; cls = 'esc'; }
        else if (r.landed) { a = fmtLen(r.T.range); b = fmtLen(r.T.apo); c = fmtTime(r.T.tof); cls = 'done'; }
        else { a = fmtLen(r.cur.x); b = fmtLen(r.ey); c = fmtTime(r.tt); cls = 'live'; }
      }
      return { key: r.w.key, vals: [a, b, c], cls };
    });
  }
  stripHead() { return ['Range', 'Highest', 'Time']; }

  hover(mx, my) {
    const b = this.box; if (!b) return null;
    const { s, ox, oy } = this.cam;
    let best = null, bd = 14 * 14;
    for (const r of this.runs) if (r.on) {
      const n = r.landed ? N : r.pt.findIndex(t => t > r.tt);
      const lim = n < 0 ? N : n;
      for (let i = 0; i <= lim && i <= N; i++) {
        const dx = ox + r.px[i] * s - mx, dy = oy - r.py[i] * s - my, d = dx * dx + dy * dy;
        if (d < bd) { bd = d; best = { r, i }; }
      }
    }
    this.hoverKey = best ? best.r.w.key : null;
    if (!best) return null;
    const { r, i } = best, w = r.w;
    return `<b>${w.name}</b> <span class="g">g = ${sig(gravity(w), 3)} m/s²</span><br>` +
      `${fmtLen(r.px[i])} along, ${fmtLen(r.py[i])} up, after ${fmtTime(r.pt[i])}<br>` +
      (r.esc ? `Escapes: faster than ${w.name}’s escape speed (${fmtKmh(escapeSpeed(w))})` :
        `Lands ${fmtLen(r.T.range)} away after ${fmtTime(r.T.tof)}; highest ${fmtLen(r.T.apo)}`);
  }
  setHover(key) { this.hoverKey = key; }

  wheel(mx, my, dy) {
    const c = this.cam, f = Math.exp(-dy * 0.0016), ns = clamp(c.s * f, 1e-7, 4000);
    const wx = (mx - c.ox) / c.s, wy = (c.oy - my) / c.s;
    c.s = ns; c.ox = mx - wx * ns; c.oy = my + wy * ns; c.auto = false; this.env.autoButton(true);
  }
  pan(dx, dy) { const c = this.cam; c.ox += dx; c.oy += dy; c.auto = false; this.env.autoButton(true); }
  autoZoom() { this.cam.auto = true; this.env.autoButton(false); }

  table() {
    return {
      head: ['World', 'Gravity (m/s²)', 'Range', 'Highest point', 'Time in the air'],
      rows: this.runs.map(r => [r.w.name, sig(gravity(r.w), 3),
        r.esc ? 'escapes' : fmtLen(r.T.range, 4), r.esc ? '—' : fmtLen(r.T.apo, 4), r.esc ? 'never lands' : fmtTime(r.T.tof)]),
      note: `Thrown at ${this.kmh} km/h, ${this.deg}° above the ground, from ground level. ${this.env.airNote()}`,
    };
  }
}
