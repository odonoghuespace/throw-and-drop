// Familiar objects, drawn at true size. Each draw(c, u, st) works in metres: origin at the object's left end on the
// ground, y up (the caller flips the canvas). u = metres per screen pixel (for line widths and detail), st = colours.
// Outlines are simplified; the sizes in each `dims` are the real ones.

function poly(c, pts, close = true) {
  c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  if (close) c.closePath();
}
function shape(c, st, u, fn, fill = st.fill, stroke = st.stroke) {
  c.beginPath(); fn();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1.1 * u; c.stroke(); }
}
function lines(c, st, u, segs, alpha = 0.6, wpx = 0.8) {   // segs: [x0, y0, x1, y1, ...] pairs of points
  c.beginPath();
  for (let i = 0; i < segs.length; i += 4) { c.moveTo(segs[i], segs[i + 1]); c.lineTo(segs[i + 2], segs[i + 3]); }
  c.globalAlpha *= alpha; c.strokeStyle = st.stroke; c.lineWidth = wpx * u; c.stroke(); c.globalAlpha /= alpha;
}
function circle(c, x, y, r) { c.moveTo(x + r, y); c.arc(x, y, r, 0, 2 * Math.PI); }

export const SHAPES = {
  person: {
    name: 'Person', dims: '1.75 m tall', w: 0.5, h: 1.75,
    draw(c, u, st) {
      shape(c, st, u, () => {
        circle(c, 0.25, 1.635, 0.115);
        poly(c, [0.21, 1.53, 0.07, 1.47, 0.03, 1.40, 0.01, 0.88, 0.06, 0.86, 0.09, 1.30, 0.10, 0.95, 0.12, 0.0, 0.235, 0.0,
          0.25, 0.80, 0.265, 0.0, 0.38, 0.0, 0.40, 0.95, 0.41, 1.30, 0.44, 0.86, 0.49, 0.88, 0.47, 1.40, 0.43, 1.47, 0.29, 1.53]);
      });
    },
  },
  car: {
    name: 'Car', dims: '3.5 m long, 1.5 m high', w: 3.5, h: 1.5,
    draw(c, u, st) {
      shape(c, st, u, () => poly(c, [0, 0.32, 0, 0.86, 0.12, 0.95, 0.75, 1.0, 1.15, 1.45, 1.35, 1.5, 2.2, 1.5, 2.45, 1.42, 2.9, 1.02,
        3.38, 0.92, 3.5, 0.78, 3.5, 0.32]));
      shape(c, st, u, () => poly(c, [1.22, 1.03, 1.36, 1.38, 2.15, 1.40, 2.62, 1.03]), null);
      shape(c, st, u, () => { circle(c, 0.75, 0.3, 0.3); circle(c, 2.8, 0.3, 0.3); }, st.dark);
    },
  },
  bus: {
    name: 'London bus', dims: '11.2 m long, 4.4 m high', w: 11.23, h: 4.39,
    draw(c, u, st) {
      shape(c, st, u, () => { c.roundRect(0, 0.3, 11.23, 4.09, [0.1, 0.1, 0.5, 0.5]); });
      shape(c, st, u, () => {
        c.rect(0.5, 3.05, 10.4, 0.9); c.rect(0.6, 1.55, 3.9, 0.95); c.rect(6.0, 1.55, 3.0, 0.95); c.rect(10.7, 1.2, 0.45, 1.4);
        c.rect(4.75, 0.38, 1.05, 2.15); c.rect(9.25, 0.38, 1.1, 2.15);
      }, null);
      shape(c, st, u, () => { circle(c, 2.05, 0.5, 0.5); circle(c, 8.55, 0.5, 0.5); }, st.dark);
    },
  },
  b737: {
    name: 'Boeing 737-800', dims: '39.5 m long, 12.5 m high', w: 39.5, h: 12.5,
    draw(c, u, st) {
      shape(c, st, u, () => poly(c, [5.6, 4.98, 1.9, 12.5, 0.25, 12.5, 0.35, 11.9, 0.9, 4.8]));
      shape(c, st, u, () => poly(c, [0, 4.35, 1.2, 4.75, 6.0, 5.0, 35.6, 5.0, 37.8, 4.6, 39.0, 3.9, 39.5, 3.15, 39.1, 2.4, 37.6, 1.6,
        34.5, 1.25, 7.5, 1.25, 4.0, 2.4, 0.8, 3.7]));
      shape(c, st, u, () => poly(c, [13.5, 1.9, 22.5, 2.25, 21.2, 1.35, 14.5, 1.3]));
      shape(c, st, u, () => c.roundRect(19.6, 0.6, 4.6, 1.85, 0.8));
      shape(c, st, u, () => poly(c, [36.6, 4.15, 37.9, 4.1, 38.5, 3.75, 37.0, 3.8]), null);
      lines(c, st, u, [0.6, 5.45, 5.2, 5.25, 17.5, 1.3, 17.5, 0.55, 35.2, 1.25, 35.2, 0.4]);
      shape(c, st, u, () => { circle(c, 17.5, 0.55, 0.55); circle(c, 35.2, 0.4, 0.4); }, st.dark);
      if (u < 0.12) { c.save(); c.setLineDash([0.22, 0.32]); lines(c, st, u, [8.5, 3.8, 35, 3.8], 0.7, 2.2); c.restore(); }
    },
  },
  pisa: {
    name: 'Leaning Tower of Pisa', dims: '56 m high', w: 15.5, h: 56,
    draw(c, u, st) {
      c.save(); c.translate(7.75, 0); c.rotate(-3.97 * Math.PI / 180); c.translate(-7.75, 0);   // leans 3.97 degrees
      shape(c, st, u, () => { c.rect(0, 0, 15.5, 52); c.rect(2.0, 52, 11.5, 4); });
      const segs = [];
      for (let k = 0; k <= 6; k++) { const y = 11.4 + k * 6.77; segs.push(-0.3, y, 15.8, y); }
      for (let k = 0; k < 6; k++) {                                         // columns of the six arcaded floors
        const y0 = 11.4 + k * 6.77 + 0.8, y1 = y0 + 5.2;
        for (let j = 1; j < 8; j++) { const x = j * 15.5 / 8; segs.push(x, y0, x, y1); }
      }
      for (let j = 1; j < 6; j++) { const x = 2.0 + j * 11.5 / 6; segs.push(x, 52.6, x, 55.4); }
      for (let j = 1; j < 5; j++) { const x = j * 15.5 / 5; segs.push(x, 2.0, x, 9.5); }
      lines(c, st, u, segs, 0.45);
      c.restore();
    },
  },
  pyramid: {
    name: 'Great Pyramid of Giza', dims: '138.5 m high (146.6 m when built), 230 m wide', w: 230.3, h: 138.5, labelH: 146.6,
    draw(c, u, st) {
      shape(c, st, u, () => poly(c, [0, 0, 108.8, 138.5, 121.5, 138.5, 230.3, 0]), st.sand, st.sandLine);
      c.save(); c.setLineDash([3 * u, 3 * u]); lines(c, st, u, [108.8, 138.5, 115.15, 146.6, 115.15, 146.6, 121.5, 138.5], 0.7, 1); c.restore();
      const segs = [];
      for (let y = 12; y < 138; y += 12) { const hw = 115.15 * (1 - y / 146.6); segs.push(115.15 - hw, y, 115.15 + hw, y); }
      lines(c, st, u, segs, 0.25);
    },
  },
  eiffel: {
    name: 'Eiffel Tower', dims: '330 m high, 125 m wide', w: 125, h: 330,
    draw(c, u, st) {
      const P = [[0, 62.5], [12, 56], [25, 49.5], [40, 42.5], [57.6, 35.3], [75, 29], [95, 24.5], [115.7, 20], [140, 15.5], [170, 11.6],
        [200, 8.8], [230, 6.6], [260, 5.0], [276.1, 4.4], [290, 3.4], [300, 2.6], [305, 1.2], [330, 0.4]];
      shape(c, st, u, () => {
        c.moveTo(0, 0);
        for (const [y, hw] of P) c.lineTo(62.5 - hw, y);
        for (let i = P.length - 1; i >= 0; i--) c.lineTo(62.5 + P[i][1], P[i][0]);
        c.lineTo(100, 0);
        for (let k = 0; k <= 24; k++) { const a = Math.PI * k / 24; c.lineTo(62.5 + 37.5 * Math.cos(a), 39 * Math.sin(a)); }
        c.closePath();
      });
      const segs = [62.5 - 37.5, 57.6, 62.5 + 37.5, 57.6, 62.5 - 37.5, 52.5, 62.5 + 37.5, 52.5, 62.5 - 22, 115.7, 62.5 + 22, 115.7,
        62.5 - 5.6, 276.1, 62.5 + 5.6, 276.1];
      const hw = y => { for (let i = 1; i < P.length; i++) if (y <= P[i][0]) { const [y0, a] = P[i - 1], [y1, b] = P[i]; return a + (b - a) * (y - y0) / (y1 - y0); } return 0.4; };
      for (const [y0, y1] of [[57.6, 115.7], [115.7, 160], [160, 210], [210, 276.1]]) {   // lattice crosses
        const a = hw(y0) * 0.92, b = hw(y1) * 0.92;
        segs.push(62.5 - a, y0, 62.5 + b, y1, 62.5 + a, y0, 62.5 - b, y1);
      }
      lines(c, st, u, segs, 0.4);
    },
  },
  burj: {
    name: 'Burj Khalifa', dims: '828 m high', w: 84, h: 828,
    draw(c, u, st) {
      const P = [[0, 42], [155, 42], [155, 36], [300, 36], [300, 30], [420, 30], [420, 23], [520, 23], [520, 16], [585, 16], [585, 10],
        [640, 10], [640, 5], [700, 3.5], [760, 2], [828, 0.3]];
      shape(c, st, u, () => {
        c.moveTo(0, 0);
        for (const [y, hw] of P) c.lineTo(42 - hw, y);
        for (let i = P.length - 1; i >= 0; i--) c.lineTo(42 + P[i][1], P[i][0]);
        c.lineTo(84, 0); c.closePath();
      });
      lines(c, st, u, [42, 0, 42, 640], 0.3);
    },
  },
  goldengate: {
    name: 'Golden Gate Bridge', dims: '2.7 km long, towers 227 m high, deck 67 m up', w: 2737, h: 227,
    draw(c, u, st) {
      const T1 = 728.5, T2 = 2008.5, A1 = 385.5, A2 = 2351.5, mid = (T1 + T2) / 2;
      const segs = [];
      for (let x = 25; x < A1; x += 45) segs.push(x, 0, x, 64);
      for (let x = A2 + 40; x < 2737; x += 45) segs.push(x, 0, x, 64);
      const cab = x => x < T1 ? 69 + (227 - 69) * (x - A1) / (T1 - A1) - 18 * Math.sin(Math.PI * (x - A1) / (T1 - A1))
        : x > T2 ? 69 + (227 - 69) * (A2 - x) / (A2 - T2) - 18 * Math.sin(Math.PI * (A2 - x) / (A2 - T2))
          : 69.5 + (227 - 69.5) * ((x - mid) / (mid - T1)) ** 2;
      const step = u * 4 < 15 ? 15 : u * 4 < 50 ? 50 : 0;                  // suspenders (every 15 m), when they would show
      if (step) for (let x = A1 + step; x < A2; x += step) if (Math.abs(x - T1) > 8 && Math.abs(x - T2) > 8) segs.push(x, 67, x, cab(x));
      lines(c, st, u, segs, 0.45);
      shape(c, st, u, () => { c.rect(0, 64, 2737, 3); c.rect(A1 - 15, 0, 30, 70); c.rect(A2 - 15, 0, 30, 70); });
      shape(c, st, u, () => {
        for (const T of [T1, T2]) poly(c, [T - 9, 0, T - 5.5, 227, T + 5.5, 227, T + 9, 0]);
      });
      c.beginPath();
      for (let x = A1; x <= A2; x += 4) x === A1 ? c.moveTo(x, cab(x)) : c.lineTo(x, cab(x));
      c.strokeStyle = st.stroke; c.lineWidth = 1.3 * u; c.stroke();
    },
  },
  bigben: {
    name: 'Big Ben (Elizabeth Tower)', dims: '96 m high', w: 12, h: 96,
    draw(c, u, st) {
      shape(c, st, u, () => {
        poly(c, [0, 0, 0, 54, -0.6, 54, -0.6, 63, 0.4, 63, 0.4, 73, -0.2, 73, 6, 96, 12.2, 73, 11.6, 73, 11.6, 63, 12.6, 63, 12.6, 54, 12, 54, 12, 0]);
      });
      shape(c, st, u, () => circle(c, 6, 58.5, 3.4), st.dark);
      lines(c, st, u, [6, 58.5, 6, 61, 6, 58.5, 7.6, 58.5, 2, 64.5, 2, 71.5, 4, 64.5, 4, 71.5, 8, 64.5, 8, 71.5, 10, 64.5, 10, 71.5,
        0, 18, 12, 18, 0, 36, 12, 36, 3, 2, 3, 52, 9, 2, 9, 52], 0.45);
    },
  },
  diving: {
    name: 'Diving platform', dims: '10 m high', w: 6.5, h: 10,
    draw(c, u, st) {
      shape(c, st, u, () => { c.rect(0, 0, 2.2, 10); c.rect(0, 9.7, 6.5, 0.3); c.rect(0, 7.2, 6.0, 0.3); c.rect(0, 4.7, 5.5, 0.3); c.rect(0, 2.7, 5.0, 0.3); });
      lines(c, st, u, [0.2, 10, 0.2, 11, 0.2, 11, 1.6, 11, 1.6, 10, 1.6, 11], 0.7);
    },
  },
};
