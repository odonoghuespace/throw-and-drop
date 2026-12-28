// Motion near a world: a point mass (the world as a non-rotating sphere), no air.
// Exact two-body solutions, so the same code is right for a throw on Jupiter and one that escapes Phobos.
// Units: metres, seconds, m^3/s^2.

// Stumpff functions C(z), S(z) for the universal-variable form of Kepler's equation
function stumpff(z) {
  if (z > 1e-3) { const s = Math.sqrt(z); return [(1 - Math.cos(s)) / z, (s - Math.sin(s)) / (s * s * s)]; }
  if (z < -1e-3) { const s = Math.sqrt(-z); return [(Math.cosh(s) - 1) / -z, (Math.sinh(s) - s) / (s * s * s)]; }
  return [0.5 - z / 24 + z * z / 720 - z * z * z / 40320, 1 / 6 - z / 120 + z * z / 5040 - z * z * z / 362880];
}

// Where a body launched from R0 with velocity V0 (2D vectors, from the world's centre) is after dt seconds.
// Works for any path: bound, escaping, straight up or straight down.
export function propagate(R0, V0, mu, dt) {
  if (dt <= 0) return { R: R0.slice(), V: V0.slice(), r: Math.hypot(R0[0], R0[1]) };
  const r0 = Math.hypot(R0[0], R0[1]), v02 = V0[0] * V0[0] + V0[1] * V0[1], sm = Math.sqrt(mu);
  const rv = (R0[0] * V0[0] + R0[1] * V0[1]) / sm, alpha = 2 / r0 - v02 / mu;
  const F = x => { const z = alpha * x * x, [C, S] = stumpff(z); return rv * x * x * C + (1 - alpha * r0) * x * x * x * S + r0 * x - sm * dt; };
  // F rises steadily with x (dF/dx = r > 0): bracket the root, then Newton kept inside the bracket
  let lo = 0, hi = Math.max(sm * dt / r0, 1e-12);
  for (let k = 0; F(hi) < 0 && k < 200; k++) { lo = hi; hi *= 2; }
  let x = (lo + hi) / 2;
  for (let i = 0; i < 100; i++) {
    const z = alpha * x * x, [C, S] = stumpff(z);
    const f = rv * x * x * C + (1 - alpha * r0) * x * x * x * S + r0 * x - sm * dt;
    const df = rv * x * (1 - z * S) + (1 - alpha * r0) * x * x * C + r0;
    if (f > 0) hi = x; else lo = x;
    let nx = x - f / df;
    if (!(nx > lo && nx < hi)) nx = (lo + hi) / 2;
    if (Math.abs(nx - x) <= 1e-15 * Math.max(1, Math.abs(x))) { x = nx; break; }
    x = nx;
  }
  const z = alpha * x * x, [C, S] = stumpff(z);
  const f = 1 - x * x / r0 * C, g = dt - x * x * x * S / sm;
  const R = [f * R0[0] + g * V0[0], f * R0[1] + g * V0[1]], r = Math.hypot(R[0], R[1]);
  const fd = sm / (r * r0) * (alpha * x * x * x * S - x), gd = 1 - x * x / r * C;
  return { R, V: [fd * R0[0] + gd * V0[0], fd * R0[1] + gd * V0[1]], r };
}

// A throw from the surface: speed v (m/s) at angle deg above the ground, towards +x. The world's centre is at (0, -R).
// Returns the flight: time in the air (Infinity if it escapes), range along the ground, highest point, and position(t).
export function makeThrow(world, v, deg) {
  const { GM: mu, R } = world, a = deg * Math.PI / 180;
  const R0 = [0, R], V0 = [v * Math.cos(a), v * Math.sin(a)];
  const alpha = 2 / R - v * v / mu;
  let tof = Infinity, apo = Infinity, tApo = Infinity;
  if (alpha > 0) {                                       // bound: it comes down again, as far after the top as it went up before it
    const sma = 1 / alpha, h = R * V0[0], e = Math.sqrt(Math.max(0, 1 - h * h / (mu * sma)));
    const n = Math.sqrt(mu / (sma * sma * sma));
    if (e < 1e-12) { tof = Infinity; }                   // a circular orbit skimming the ground (only at exactly orbital speed, flat)
    else {
      const cosE = (1 - R / sma) / e, sinE = (R * V0[1]) / (e * Math.sqrt(mu * sma));   // r.v = e sqrt(mu a) sin E
      const E0 = Math.atan2(sinE, cosE);
      tApo = (Math.PI - E0 + e * Math.sin(E0)) / n;     // to the far point of the ellipse (E = pi)
      tof = 2 * tApo; apo = sma * (1 + e) - R;
    }
  }
  const at = t => {                                      // ground distance (arc length) and height above the ground
    const p = propagate(R0, V0, mu, Math.min(t, tof));
    let th = Math.atan2(p.R[0], p.R[1]);                 // angle round the world from the thrower (past halfway on small worlds)
    if (th < -1e-12) th += 2 * Math.PI;
    return { x: R * Math.max(th, 0), y: p.r - R, v: Math.hypot(p.V[0], p.V[1]) };
  };
  const range = isFinite(tof) ? at(tof).x : Infinity;
  if (!isFinite(apo) && v > 0 && alpha <= 0) apo = Infinity;
  return { world, v, deg, tof, tApo, range, apo, escapes: alpha <= 0, at };
}

// Straight up or down along a radius (a drop from rest, or anything sent straight up at v0): exact radial Kepler motion.
// h0: start height above the ground; v0: starting speed, + up. Returns { tLand (Infinity if it escapes), tTop, top, at(t) -> {y, v} }.
export function makeRadial(world, h0, v0) {
  const { GM: mu, R } = world, r0 = R + h0;
  const alpha = 2 / r0 - v0 * v0 / mu;                   // 1/a for bound paths
  const k = alpha * r0;
  if (Math.abs(k) < 1e-9) {                              // exactly escape speed (upward): r^1.5 = r0^1.5 + 1.5 sqrt(2 mu) t
    const c = 1.5 * Math.sqrt(2 * mu);
    return { tLand: Infinity, tTop: Infinity, top: Infinity, escapes: true,
      at: t => { const r = Math.pow(Math.pow(r0, 1.5) + c * t, 2 / 3); return { y: r - R, v: Math.sqrt(2 * mu / r) }; } };
  }
  if (alpha > 0) {                                       // bound: r = a (1 - cos E), t = sqrt(a^3/mu) (E - sin E) + const
    const a = 1 / alpha, n = Math.sqrt(mu / (a * a * a));
    // start: cos E0 = 1 - r0/a; going up means E0 in (0, pi), falling means E0 in (pi, 2 pi). psi = pi - E0 keeps precision near the top.
    const cosE0 = 1 - r0 / a, sinE0 = Math.sqrt(Math.max(0, (r0 / a) * (2 - r0 / a))) * (v0 >= 0 ? 1 : -1);
    const psi0 = Math.atan2(sinE0, -cosE0);              // = pi - E0
    const M = psi => psi + Math.sin(psi);                // time from the top, in units of 1/n, for psi = pi - E (E before the top: psi > 0)
    const tTop = M(psi0) / n;                            // time to the top from the start (negative if already falling)
    const top = 2 * a - R;
    // landing: r = R again, after the top. cos E = 1 - R/a; psiL = pi - E_land (E_land > pi, so psiL < 0)
    const sinL = Math.sqrt(Math.max(0, (R / a) * (2 - R / a))), psiL = -Math.atan2(sinL, -(1 - R / a));
    const tLand = tTop - M(psiL) / n;
    const at = t => {
      t = Math.min(t, tLand);
      const target = (tTop - t) * n;                     // = psi + sin psi, decreasing with t
      let lo = -Math.PI, hi = Math.PI, psi = Math.max(-3, Math.min(3, target / 2));
      for (let i = 0; i < 80; i++) {
        const f = psi + Math.sin(psi) - target, df = 1 + Math.cos(psi);
        if (f > 0) hi = psi; else lo = psi;
        let np = df > 1e-14 ? psi - f / df : (lo + hi) / 2;
        if (!(np > lo && np < hi)) np = (lo + hi) / 2;
        if (Math.abs(np - psi) < 1e-15) { psi = np; break; }
        psi = np;
      }
      const y = top - 2 * a * Math.sin(psi / 2) ** 2;     // r = a (1 + cos psi) = 2a - 2a sin^2(psi/2)
      const r = R + y;
      return { y, v: Math.sqrt(Math.max(0, mu * (2 / r - alpha))) * (psi > 0 ? 1 : -1) };
    };
    return { tLand, tTop, top, escapes: false, at };
  }
  // faster than escape: r = a (cosh H - 1), t = sqrt(a^3/mu) (sinh H - H) + const
  const a = -1 / alpha, n = Math.sqrt(mu / (a * a * a));
  const H0 = Math.acosh(1 + r0 / a), T0 = Math.sinh(H0) - H0;
  return { tLand: Infinity, tTop: Infinity, top: Infinity, escapes: true,
    at: t => {
      const target = T0 + n * t;
      let H = Math.max(H0, Math.asinh(target)), lo = H0, hi = Math.max(H0 + 1, Math.asinh(target) + 2);
      for (let i = 0; i < 100; i++) {
        const f = Math.sinh(H) - H - target, df = Math.cosh(H) - 1;
        if (f > 0) hi = H; else lo = H;
        let nh = df > 1e-14 ? H - f / df : (lo + hi) / 2;
        if (!(nh > lo && nh < hi)) nh = (lo + hi) / 2;
        if (Math.abs(nh - H) < 1e-14 * Math.max(1, H)) { H = nh; break; }
        H = nh;
      }
      const r = a * (Math.cosh(H) - 1);
      return { y: r - R, v: Math.sqrt(Math.max(0, mu * (2 / r - alpha))) };
    } };
}

export const gravity = w => w.GM / (w.R * w.R);
export const escapeSpeed = w => Math.sqrt(2 * w.GM / w.R);
