// Shared helpers: number formats, ticks, world discs and curved ground.
export const FONT = '"Gill Sans", "Gill Sans MT", Calibri, "Segoe UI", sans-serif';
export const NUM = '"Segoe UI", system-ui, -apple-system, sans-serif';
export const TEXT = '#e8ecf1', TEXT2 = '#aab3bd', TEXT3 = '#7f8a96', BG = '#05070b';

export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// x to n significant figures, with thousands separators and no exponent
export function sig(x, n = 3) {
  if (!isFinite(x)) return '∞';
  if (x === 0) return '0';
  const e = Math.floor(Math.log10(Math.abs(x)));
  let d = clamp(n - 1 - e, 0, 9);
  if (Math.abs(Number(x.toFixed(d))) >= 10 ** (e + 1)) d = Math.max(0, d - 1);   // 9.996 -> 10.0, not 10.00
  return Number(x.toFixed(d)).toLocaleString('en-GB', { minimumFractionDigits: d, maximumFractionDigits: d });
}
export function fmtLen(m, n = 3) {
  if (!isFinite(m)) return '∞';
  if (m === 0) return '0 m';
  const a = Math.abs(m);
  if (a < 0.01) return sig(m * 1000, n) + ' mm';
  if (a < 1) return sig(m * 100, n) + ' cm';
  if (a < 1000) return sig(m, n) + ' m';
  if (a < 1e5) return sig(m / 1000, n) + ' km';
  if (a < 1e9) return Math.round(m / 1000).toLocaleString('en-GB') + ' km';
  return sig(m / 1e9, n) + ' million km';
}
export function fmtTime(s) {
  if (!isFinite(s)) return '∞';
  if (s < 59.95) return sig(s, 3) + ' s';
  if (s < 3600) { const m = Math.floor(s / 60), r = Math.floor(s - 60 * m); return `${m} min ${r} s`; }
  if (s < 2 * 86400) { const h = Math.floor(s / 3600), m = Math.floor((s - 3600 * h) / 60); return `${h} h ${m} min`; }
  if (s < 2 * 365.25 * 86400) return sig(s / 86400, 3) + ' days';
  return sig(s / (365.25 * 86400), 3) + ' years';
}
export function fmtSpeed(v) {
  const a = Math.abs(v);
  if (a < 1000) return sig(v, 3) + ' m/s';
  return sig(v / 1000, 3) + ' km/s';
}
export const fmtKmh = v => sig(v * 3.6, 3) + ' km/h';

// the smallest 1, 2 or 5 x 10^k that is at least x
export function niceStep(x) {
  const p = 10 ** Math.floor(Math.log10(x)), f = x / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
}
export function tickLabel(m, step) {
  if (Math.abs(m) < step * 1e-6) m = 0;
  if (step >= 1000) return (m / 1000).toLocaleString('en-GB', { maximumFractionDigits: 3 }) + ' km';
  return m.toLocaleString('en-GB', { maximumFractionDigits: 3 }) + ' m';
}

// A world's map on a disc: centre (cx, cy), disc radius r (px). Saturn's image includes its rings.
export function drawDisc(ctx, ic, cx, cy, r) {
  if (!ic || !ic.img.complete || !ic.img.naturalWidth) {
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 2 * Math.PI); ctx.fillStyle = ic ? ic.mean : '#888'; ctx.fill(); return;
  }
  const size = 2 * r / ic.disc;
  ctx.drawImage(ic.img, cx - size / 2, cy - size / 2, size, size);
}

// The ground of world w under a column: a circle of radius Rpx (px) whose top is at (cx, gy), clipped to rect {l, r, t, b}.
// Far too big to see whole: drawn as a curved edge (true sag), filled with the map's average colour. Small enough: the map itself.
export function drawGround(ctx, w, ic, cx, gy, Rpx, rect) {
  const D = Math.max(rect.r - rect.l, rect.b - rect.t);
  const aImg = ic ? clamp((2.5 * D - Rpx) / (1.5 * D), 0, 1) : 0;    // the 512 px map is never blown up much more than 2x
  const base = ic ? ic.mean : '#666';
  if (aImg < 1) {
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const x = rect.l + (rect.r - rect.l) * i / 40, dx = x - cx;
      const sag = Math.abs(dx) >= Rpx ? 1e9 : dx * dx / (Rpx + Math.sqrt(Rpx * Rpx - dx * dx));
      pts.push(x, Math.min(gy + sag, rect.b + 4));
    }
    ctx.save(); ctx.globalAlpha = 1 - aImg;
    ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    ctx.lineTo(rect.r, rect.b + 4); ctx.lineTo(rect.l, rect.b + 4); ctx.closePath();
    if (w.surface === 'gas') {
      const g = ctx.createLinearGradient(0, gy, 0, Math.min(rect.b, gy + 160));
      g.addColorStop(0, shade(base, 0.85, 0.9)); g.addColorStop(1, shade(base, 0.5, 0));
      ctx.fillStyle = g;
    } else if (w.surface === 'star') ctx.fillStyle = '#f39a3a';
    else ctx.fillStyle = shade(base, 0.78, 1);
    ctx.fill();
    ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    ctx.strokeStyle = w.surface === 'star' ? '#ffd27a' : shade(base, 1.25, 1);
    ctx.lineWidth = 1.5;
    if (w.surface === 'gas') ctx.setLineDash([5, 4]);
    ctx.stroke(); ctx.setLineDash([]);
    ctx.restore();
  }
  if (aImg > 0) { ctx.save(); ctx.globalAlpha = aImg; drawDisc(ctx, ic, cx, gy + Rpx, Rpx); ctx.restore(); }
}

// text with a dark outline, so it stays readable over paths and maps
export function haloText(ctx, text, x, y, fill = TEXT, w = 4) {
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineWidth = w; ctx.strokeStyle = 'rgba(5,7,11,0.88)'; ctx.strokeText(text, x, y);
  ctx.fillStyle = fill; ctx.fillText(text, x, y); ctx.restore();
}

// '#rrggbb' scaled in brightness by k, with alpha a
export function shade(hex, k, a = 1) {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(clamp(v * k, 0, 255)));
  return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
}

// Drop columns: how many rows of columns (bands), so no column is narrower than minCol px
export function bandLayout(n, width, minCol = 78) {
  const perMax = Math.max(1, Math.floor(width / minCol)), bands = Math.ceil(n / perMax);
  return { bands, per: Math.ceil(n / bands) };
}
// height of columnHead() with nLines lines under the name
export function headHeight(colW, nLines) {
  return 2 + 2 * clamp(colW * 0.16, 9, 17) + clamp(colW * 0.105, 11, 16) + 4 + nLines * clamp(colW * 0.1, 12, 16) + 6;
}

// Column header for Drop: icon, name, and one or two lines under it. Returns the y below it.
export function columnHead(ctx, w, ic, x0, colW, top, lines) {
  const cx = x0 + colW / 2, rIcon = clamp(colW * 0.16, 9, 17);
  drawDisc(ctx, ic, cx, top + rIcon, w.key === 'saturn' ? rIcon * 0.8 : rIcon);
  const fs = clamp(colW * 0.105, 11, 16);
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = TEXT; ctx.font = `${fs}px ${FONT}`;
  let y = top + 2 * rIcon + fs + 4;
  ctx.fillText(w.name, cx, y);
  ctx.font = `${clamp(colW * 0.085, 10, 13)}px ${NUM}`;
  for (const [txt, col] of lines) { y += clamp(colW * 0.1, 12, 16); ctx.fillStyle = col || TEXT2; ctx.fillText(txt, cx, y); }
  return y + 6;
}
