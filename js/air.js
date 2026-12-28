// Earth-like air: a ball with a baseball's mass and size, in still air as dense as Earth's at sea level, on any world.
// With drag there is no exact formula, so each path is integrated step by step: Dormand–Prince 5(4) with error control.
// The landing and the highest point are found to full accuracy within their steps, and cubic Hermite interpolation
// between the steps gives the ball's place at any time. Same frame and units as physics.js: metres and seconds, the
// thrower at (0, 0) and the world's centre at (0, -R). Gravity is the same point mass as without air.
import { gravity } from './physics.js';

export const AIR = { rho: 1.225, mu: 1.7894e-5 };   // US Standard Atmosphere 1976 at sea level (15 °C): kg/m^3, Pa s
export const BALL = { m: 0.145, d: 0.074 };         // a baseball: 142–149 g, 7.3–7.5 cm across
const NU = AIR.mu / AIR.rho, KD = AIR.rho * Math.PI * BALL.d * BALL.d / 4 / (2 * BALL.m);

// drag coefficient of a smooth sphere at Reynolds number Re: Clift & Gauvin (1971), for Re up to about 3 x 10^5
export const dragCd = Re => 24 / Re * (1 + 0.15 * Re ** 0.687) + 0.42 / (1 + 4.25e4 * Re ** -1.16);
// drag deceleration = -c x velocity, with c = (rho A / 2m) Cd |v|; written so that it stays finite as v -> 0 (Stokes drag)
function dragC(v) {
  const Re = v * BALL.d / NU;
  return KD * (24 * NU / BALL.d * (1 + 0.15 * Re ** 0.687) + (v > 0 ? 0.42 * v / (1 + 4.25e4 * Re ** -1.16) : 0));
}
// the fastest a ball can fall where gravity is g: drag equals its weight
export function terminalSpeed(w, g = gravity(w)) {
  let lo = 0, hi = 1;
  while (dragC(hi) * hi < g) hi *= 2;
  for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (dragC(m) * m < g) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

// one Dormand–Prince 5(4) step of length h from state y with derivative k1: the new state, its derivative, the error estimate
function dp(f, y, k1, h) {
  const n = y.length, s = new Array(n), y1 = new Array(n), e = new Array(n);
  for (let i = 0; i < n; i++) s[i] = y[i] + h * (k1[i] / 5);
  const k2 = f(s);
  for (let i = 0; i < n; i++) s[i] = y[i] + h * (3 / 40 * k1[i] + 9 / 40 * k2[i]);
  const k3 = f(s);
  for (let i = 0; i < n; i++) s[i] = y[i] + h * (44 / 45 * k1[i] - 56 / 15 * k2[i] + 32 / 9 * k3[i]);
  const k4 = f(s);
  for (let i = 0; i < n; i++) s[i] = y[i] + h * (19372 / 6561 * k1[i] - 25360 / 2187 * k2[i] + 64448 / 6561 * k3[i] - 212 / 729 * k4[i]);
  const k5 = f(s);
  for (let i = 0; i < n; i++) s[i] = y[i] + h * (9017 / 3168 * k1[i] - 355 / 33 * k2[i] + 46732 / 5247 * k3[i] + 49 / 176 * k4[i] - 5103 / 18656 * k5[i]);
  const k6 = f(s);
  for (let i = 0; i < n; i++) y1[i] = y[i] + h * (35 / 384 * k1[i] + 500 / 1113 * k3[i] + 125 / 192 * k4[i] - 2187 / 6784 * k5[i] + 11 / 84 * k6[i]);
  const k7 = f(y1);
  for (let i = 0; i < n; i++) e[i] = h * (71 / 57600 * k1[i] - 71 / 16695 * k3[i] + 71 / 1920 * k4[i] - 17253 / 339200 * k5[i] + 22 / 525 * k6[i] - k7[i] / 40);
  return { y: y1, k: k7, e };
}

// where within the step from y (length h, ending in st) g(state) falls to zero: regula falsi (Illinois) on the step length,
// every trial a full step, so the result is as accurate as the steps themselves
function root(f, y, k, h, st, g) {
  let a = 0, ga = g(y), b = h, gb = g(st.y), side = 0, best = { tau: h, ...st };
  for (let i = 0; i < 80 && b - a > 1e-14 * h; i++) {
    let tau = (a * gb - b * ga) / (gb - ga);
    if (!(tau > a && tau < b)) tau = (a + b) / 2;
    const s = dp(f, y, k, tau), gc = g(s.y);
    if (gc > 0) { a = tau; ga = gc; if (side === 1) gb /= 2; side = 1; }
    else { b = tau; gb = gc; best = { tau, ...s }; if (side === -1) ga /= 2; side = -1; if (gc === 0) break; }
  }
  return best;
}

// integrate dy/dt = f(y) from y0 until land(y) falls through zero; the last step ends on the ground.
// apex(y), if given, marks the highest point, where it turns from + to -. Steps are at most hMax long, so that
// short, smooth flights still get enough steps for the interpolation in between.
function run(f, y0, { h0, hMax = Infinity, atol, rtol = 1e-10, land, apex, tMax = 1e8, maxSteps = 100000 }) {
  let t = 0, y = y0, k = f(y), h = h0, tApex = NaN, yApex = null;
  const T = [0], Y = [y], K = [k];
  for (let n = 0; n < maxSteps && t < tMax; n++) {
    h = Math.min(h, hMax);
    const st = dp(f, y, k, h);
    let err = 0;
    for (let i = 0; i < y.length; i++) err += (st.e[i] / (atol[i] + rtol * Math.max(Math.abs(y[i]), Math.abs(st.y[i])))) ** 2;
    err = Math.sqrt(err / y.length);
    const down = land(st.y) < 0;
    if (!(err <= 1) || (down && T.length === 1 && land(y) <= 0)) {     // too big a step (or a first step past the landing)
      h *= err > 1 ? Math.max(0.1, 0.9 * err ** -0.2) : 0.1; continue;
    }
    if (apex && !yApex && apex(y) > 0 && apex(st.y) <= 0) { const r = root(f, y, k, h, st, apex); tApex = t + r.tau; yApex = r.y; }
    if (down) {
      const r = root(f, y, k, h, st, land);
      T.push(t + r.tau); Y.push(r.y); K.push(r.k);
      return { T, Y, K, tApex, yApex, landed: true };
    }
    t += h; y = st.y; k = st.k; T.push(t); Y.push(y); K.push(k);
    h *= err > 0 ? Math.min(5, Math.max(0.2, 0.9 * err ** -0.2)) : 5;
  }
  return { T, Y, K, tApex, yApex, landed: false };
}

// the state at time t: cubic Hermite between the two steps around it
function interp(T, Y, K, t) {
  let lo = 0, hi = T.length - 1;
  if (t <= 0) return Y[0];
  if (t >= T[hi]) return Y[hi];
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (T[m] <= t) lo = m; else hi = m; }
  const h = T[hi] - T[lo], u = (t - T[lo]) / h, u2 = u * u, u3 = u2 * u;
  const a = 2 * u3 - 3 * u2 + 1, b = (u3 - 2 * u2 + u) * h, c = 3 * u2 - 2 * u3, d = (u3 - u2) * h;
  const y0 = Y[lo], y1 = Y[hi], k0 = K[lo], k1 = K[hi];
  return y0.map((v, i) => a * v + b * k0[i] + c * y1[i] + d * k1[i]);
}

// A throw from the ground in Earth-like air, as makeThrow in physics.js: speed v (m/s) at deg above the ground, towards +x.
// It always comes down: drag slows the ball below escape speed within a few hundred metres.
// path(N) gives N + 1 points spaced evenly along the path, for drawing.
export function makeThrowAir(world, v, deg) {
  const { GM, R } = world, g = gravity(world), a = deg * Math.PI / 180;
  const f = s => {
    const x = s[0], Y = R + s[1], r2 = x * x + Y * Y, gr = GM / (r2 * Math.sqrt(r2)), c = dragC(Math.hypot(s[2], s[3]));
    return [s[2], s[3], -gr * x - c * s[2], -gr * Y - c * s[3]];
  };
  const hgt = s => (s[0] * s[0] + s[1] * (2 * R + s[1])) / (Math.hypot(s[0], R + s[1]) + R);   // r - R, without cancellation
  const up = s => s[0] * s[2] + (R + s[1]) * s[3];                                               // r.v: + while rising
  const tau = Math.min(v / g, 1 / dragC(v)), Ls = v * tau;
  const sol = run(f, [0, 0, v * Math.cos(a), v * Math.sin(a)],
    { h0: 1e-3 * tau, hMax: 2 * v * Math.sin(a) / g / 16, atol: [1e-10 * Ls, 1e-10 * Ls, 1e-10 * v, 1e-10 * v], land: hgt, apex: up });
  const { T, Y, K } = sol, n = T.length - 1;
  const place = s => {
    let th = Math.atan2(s[0], R + s[1]);
    if (th < -1e-12) th += 2 * Math.PI;
    return { x: R * Math.max(th, 0), y: hgt(s), v: Math.hypot(s[2], s[3]) };
  };
  const last = { ...place(Y[n]), y: sol.landed ? 0 : hgt(Y[n]) };
  const at = t => t >= T[n] ? last : place(interp(T, Y, K, t));
  const tof = sol.landed ? T[n] : Infinity;
  const path = N => {
    // a fine polyline through the steps, then N + 1 points evenly spaced along it
    const ft = [], fx = [], fy = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < 8; j++) {
      const tt = T[i] + (T[i + 1] - T[i]) * j / 8, p = at(tt); ft.push(tt); fx.push(p.x); fy.push(p.y);
    }
    ft.push(T[n]); fx.push(last.x); fy.push(last.y);
    const cl = [0];
    for (let i = 1; i < ft.length; i++) cl.push(cl[i - 1] + Math.hypot(fx[i] - fx[i - 1], fy[i] - fy[i - 1]));
    const L = cl[cl.length - 1], out = { x: new Float64Array(N + 1), y: new Float64Array(N + 1), t: new Float64Array(N + 1) };
    for (let k = 0, j = 0; k <= N; k++) {
      let tt;
      if (!(L > 0)) tt = T[n] * k / N;
      else {
        const s = L * k / N;
        while (j < cl.length - 2 && cl[j + 1] < s) j++;
        const u = cl[j + 1] > cl[j] ? Math.min(1, Math.max(0, (s - cl[j]) / (cl[j + 1] - cl[j]))) : 0;
        tt = ft[j] + u * (ft[j + 1] - ft[j]);
      }
      if (k === N) tt = T[n];
      const p = at(tt); out.x[k] = p.x; out.y[k] = p.y; out.t[k] = tt;
    }
    return out;
  };
  return {
    world, v, deg, tof, range: sol.landed ? last.x : Infinity, escapes: !sol.landed, air: true, at, path,
    tApo: sol.yApex ? sol.tApex : 0, apo: sol.yApex ? hgt(sol.yApex) : 0, steps: n,
  };
}

// A drop from rest at height h0 in Earth-like air, as makeRadial(world, h0, 0) in physics.js.
export function makeDropAir(world, h0) {
  const { GM, R } = world, g = gravity(world), vt = terminalSpeed(world, g);
  const f = s => [s[1], -GM / ((R + s[0]) * (R + s[0])) - dragC(Math.abs(s[1])) * s[1]];
  const tff = Math.sqrt(2 * h0 / g);
  const sol = run(f, [h0, 0], { h0: 1e-3 * tff, hMax: tff / 16, atol: [1e-10 * h0, 1e-10 * Math.min(vt, g * tff)], land: s => s[0] });
  const { T, Y, K } = sol, n = T.length - 1;
  const at = t => { const s = t >= T[n] ? Y[n] : interp(T, Y, K, t); return { y: Math.max(0, s[0]), v: s[1] }; };
  return { tLand: sol.landed ? T[n] : Infinity, tTop: 0, top: h0, escapes: !sol.landed, air: true, at, vt, steps: n };
}
