// Throw and Drop: the page, its controls and the animation loop.
import { WORLDS, BY_KEY, PRESETS, GROUPS, DROP_HEIGHTS } from './data.js';
import { gravity } from './physics.js';
import { ThrowMode } from './throw.js';
import { DropMode } from './drop.js';
import { sig, fmtTime, BG } from './util.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const cv = $('#scene'), ctx = cv.getContext('2d');
const icons = {};
let sel = PRESETS[0].keys.slice(), air = false;
const env = {
  icons, plot: { l: 0, r: 100, t: 0, b: 100 },
  worlds: () => sel.map(k => BY_KEY[k]),
  autoButton: on => { $('#autoZoom').hidden = !on; },
  air: () => air,
  airNote: () => air ? 'Earth-like air: a 145 g ball 7.4 cm across (a baseball’s mass and size), in still air as dense as Earth’s at sea level (1.225 kg/m³) on every world.' : 'No air.',
};
const modes = { throw: new ThrowMode(env), drop: new DropMode(env) };
const rate = { throw: 1, drop: 1 };
let mode = 'throw', M = modes.throw, t = 0, paused = false, last = performance.now(), chips = [], hold = false;
let W = 0, H = 0, dpr = 1;

// ---------- layout ----------
function layout() {
  W = innerWidth; H = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
  const cw = Math.round(W * dpr), ch = Math.round(H * dpr);
  if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
  // keep the bar clear of the "More animations" link: centred if there is room, else just right of the link,
  // else the link moves under the bar
  const ctl = $('#controls'), ma = $('.more-anim');
  ctl.style.left = ''; ctl.style.transform = ''; ma.style.top = '';
  let below = 0;
  if (!ctl.hidden && !ma.hidden) {
    const lr = ma.getBoundingClientRect().right + 10, cr = ctl.getBoundingClientRect();
    if (cr.left < lr) {
      if (W - 8 - lr >= cr.width) { ctl.style.left = lr + 'px'; ctl.style.transform = 'none'; }
      else { ma.style.top = (cr.bottom + 5) + 'px'; below = ma.getBoundingClientRect().height + 4; }
    }
  }
  const ctlB = ctl.hidden ? 0 : ctl.getBoundingClientRect().bottom;
  $('#head').style.top = (ctlB + 6 + below) + 'px';
  const hb = $('#head').getBoundingClientRect().bottom, fb = $('.foot').getBoundingClientRect().top;
  env.plot = { l: 12, r: W - 12, t: hb + 8, b: Math.min(H - 6, fb - 2) };
  const az = $('#autoZoom'); az.style.top = (hb + 12) + 'px';
}
addEventListener('resize', layout);
new ResizeObserver(layout).observe($('#head'));
new ResizeObserver(layout).observe($('#controls'));

// ---------- modes ----------
function setMode(m) {
  mode = m; M = modes[m];
  document.body.className = 'mode-' + m;
  $$('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m));
  $$('[data-show]').forEach(el => { el.hidden = !el.dataset.show.split(' ').includes(m); });
  $('#rate').value = String(rate[m]);
  $('#note').textContent = m === 'throw' ? 'Drag to pan, scroll to zoom, double-click to fit' : 'Point at a column for its numbers';
  if (location.hash !== '#' + m) history.replaceState(null, '', '#' + m);
  restart();
}
function restart() {
  M.reset(); t = 0;
  $('#title').textContent = M.title(); $('#sub').textContent = M.sub();
  buildStrip(); tip(null); layout();
}
function worldsChanged() { restart(); updateWorldsButton(); }

// ---------- the chips above the throw chart ----------
function buildStrip() {
  const el = $('#strip');
  if (mode !== 'throw') { el.hidden = true; el.innerHTML = ''; chips = []; return; }
  el.hidden = false;
  const head = M.stripHead();
  el.innerHTML = `<div class="chip key" aria-hidden="true"><span class="nm">&nbsp;</span>${head.map(h => `<span>${h}</span>`).join('')}</div>` +
    sel.map(k => `<div class="chip" data-key="${k}" style="--c:${BY_KEY[k].colour}"><span class="nm"><img src="img/worlds/${k}.webp" alt="">${BY_KEY[k].name}</span><span></span><span></span><span></span></div>`).join('');
  chips = [...el.querySelectorAll('.chip[data-key]')].map(c => ({ el: c, v: [...c.children].slice(1), cls: '' }));
  for (const c of chips) {
    c.el.addEventListener('pointerenter', () => M.setHover(c.el.dataset.key));
    c.el.addEventListener('pointerleave', () => M.setHover(null));
  }
}
function updateStrip() {
  if (!chips.length) return;
  M.strip().forEach((row, i) => {
    const c = chips[i]; if (!c) return;
    if (c.cls !== row.cls) { c.cls = row.cls; c.el.className = 'chip ' + row.cls; }
    row.vals.forEach((txt, j) => { if (c.v[j].textContent !== txt) c.v[j].textContent = txt; });
  });
}

// ---------- loop ----------
function clock(s) { return s < 10 ? s.toFixed(2) + ' s' : s < 60 ? s.toFixed(1) + ' s' : fmtTime(s); }
// one picture at time t; dz (seconds since the last picture, sped up on fast forward) paces the throw chart's auto zoom
function paint(dz) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
  M.draw(ctx, t, dz);
  updateStrip();
  const done = t >= M.endT;
  const ck = $('#clock'), txt = (done ? 'All down after ' : 't = ') + clock(t) + (rate[mode] !== 1 && !done ? `   (${$('#rate').selectedOptions[0]?.textContent || ''})` : '');
  if (ck.textContent !== txt) ck.textContent = txt;
  ck.classList.toggle('done', done);
}
function frame(now) {
  const dtR = Math.min(0.1, (now - last) / 1000); last = now;
  if (!hold) {
    if (!paused) t = Math.min(t + dtR * rate[mode], M.endT);
    paint(paused ? dtR : dtR * Math.max(1, rate[mode]));    // on fast forward the zoom keeps pace with the balls
  }
  requestAnimationFrame(frame);
}

// ---------- controls ----------
$$('[data-mode]').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
$('#rate').addEventListener('change', e => { rate[mode] = Number(e.target.value); });
$('#pause').addEventListener('click', () => setPaused(!paused));
function setPaused(p) { paused = p; $('#pause').textContent = p ? '▶' : '❚❚'; $('#pause').setAttribute('aria-label', p ? 'Play' : 'Pause'); }
$('#restart').addEventListener('click', () => { restart(); setPaused(false); });
// Earth-like air on every world, or none (as in the video)
function setAir(on) { air = on; $('#air').setAttribute('aria-pressed', on); restart(); }
$('#air').addEventListener('click', () => setAir(!air));

const tSpeed = $('#tSpeed'), tAngle = $('#tAngle');
function throwInputs() {
  const T = modes.throw;
  T.kmh = Number(tSpeed.value); T.v = T.kmh / 3.6; T.deg = Number(tAngle.value);
  $('#tSpeedOut').textContent = `${tSpeed.value} km/h`; $('#tAngleOut').textContent = `${tAngle.value}°`;
  if (mode === 'throw') restart();
}
tSpeed.addEventListener('input', throwInputs); tAngle.addEventListener('input', throwInputs);
$$('[data-order]').forEach(b => b.addEventListener('click', () => {
  $$('[data-order]').forEach(x => x.setAttribute('aria-pressed', x === b));
  modes.throw.order = b.dataset.order; restart();
}));

const dHeight = $('#dHeight');
dHeight.innerHTML = DROP_HEIGHTS.map((d, i) => `<option value="${i}"${d.def ? ' selected' : ''}>${d.short}: ${d.label}</option>`).join('');
dHeight.addEventListener('change', () => { modes.drop.hi = Number(dHeight.value); restart(); });

$('#autoZoom').addEventListener('click', () => M.autoZoom && M.autoZoom());
$('#hide').addEventListener('click', () => hideControls(true));
$('#show').addEventListener('click', () => hideControls(false));
function hideControls(h) { $('#controls').hidden = h; $('#show').hidden = !h; $('.more-anim').hidden = h; layout(); }

addEventListener('keydown', e => {
  if (e.target.closest('input, select, textarea, dialog') && e.key !== 'Escape') return;
  if (e.key === ' ') { e.preventDefault(); setPaused(!paused); }
  else if (e.key === 'r' || e.key === 'R') { restart(); setPaused(false); }
  else if (e.key === 'h' || e.key === 'H') hideControls(!$('#controls').hidden);
  else if (e.key === '1') setMode('throw'); else if (e.key === '2') setMode('drop');
  else if (e.key === 'e' || e.key === 'E') setAir(!air);
  else if ((e.key === 'a' || e.key === 'A') && M.autoZoom) M.autoZoom();
});

// ---------- pointer: tooltips, and pan/zoom on the throw chart ----------
const tipEl = $('#tip');
function tip(html, x, y) {
  if (!html) { tipEl.hidden = true; return; }
  tipEl.innerHTML = html; tipEl.hidden = false;
  const r = tipEl.getBoundingClientRect();
  tipEl.style.left = Math.min(x + 14, W - r.width - 8) + 'px';
  tipEl.style.top = (y + 16 + r.height > H - 4 ? y - r.height - 12 : y + 16) + 'px';
}
let drag = null;
cv.addEventListener('pointerdown', e => {
  if (mode !== 'throw') return;
  drag = { x: e.clientX, y: e.clientY, moved: false }; cv.setPointerCapture(e.pointerId);
});
cv.addEventListener('pointermove', e => {
  if (drag && e.buttons) {
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (drag.moved || Math.hypot(dx, dy) > 4) { drag.moved = true; M.pan(dx, dy); drag.x = e.clientX; drag.y = e.clientY; tip(null); cv.classList.add('drag'); }
    return;
  }
  tip(M.hover(e.clientX, e.clientY), e.clientX, e.clientY);
});
const endDrag = () => { drag = null; cv.classList.remove('drag'); };
cv.addEventListener('pointerup', endDrag); cv.addEventListener('pointercancel', endDrag);
cv.addEventListener('pointerleave', () => { tip(null); M.setHover(null); });
cv.addEventListener('wheel', e => { if (mode !== 'throw') return; e.preventDefault(); M.wheel(e.clientX, e.clientY, e.deltaY); tip(null); }, { passive: false });
cv.addEventListener('dblclick', () => M.autoZoom && M.autoZoom());

// ---------- dialogs ----------
$('#sourcesBtn').addEventListener('click', () => $('#sources').showModal());
$('#tableBtn').addEventListener('click', () => {
  const tb = M.table();
  $('#tableTitle').textContent = M.title();
  $('#tableBody').innerHTML = `<table><thead><tr>${tb.head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>` +
    tb.rows.map((r, i) => `<tr><td><span class="sw" style="background:${env.worlds()[i].colour}"></span>${r[0]}</td>${r.slice(1).map(c => `<td>${c}</td>`).join('')}</tr>`).join('') +
    `</tbody></table><p class="note">${tb.note}</p>`;
  $('#tableDlg').showModal();
});

function buildWorldsDialog() {
  $('#presets').innerHTML = PRESETS.map(p => `<button type="button" data-preset="${p.id}">${p.label}</button>`).join('') + '<button type="button" data-preset="none">Clear</button>';
  $('#worldGroups').innerHTML = GROUPS.map(g => `<fieldset><legend>${g.label}</legend>` +
    WORLDS.filter(w => w.group === g.id).map(w => `<label class="wpick"><input type="checkbox" value="${w.key}"><img src="img/worlds/${w.key}.webp" alt="">` +
      `<span>${w.name}</span><small>${sig(gravity(w), 3)} m/s²</small></label>`).join('') + '</fieldset>').join('');
  $$('#worldGroups input').forEach(cb => cb.addEventListener('change', () => {
    const on = $$('#worldGroups input:checked').map(x => x.value);
    if (!on.length) { cb.checked = true; return; }                   // keep at least one
    sel = WORLDS.map(w => w.key).filter(k => on.includes(k)); worldsChanged();
  }));
  $$('#presets [data-preset]').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.preset === 'none') { sel = [sel.includes('earth') ? 'earth' : sel[0]]; }
    else sel = PRESETS.find(p => p.id === b.dataset.preset).keys.slice();
    syncWorldsDialog(); worldsChanged();
  }));
}
function syncWorldsDialog() { $$('#worldGroups input').forEach(cb => { cb.checked = sel.includes(cb.value); }); }
function updateWorldsButton() { $('#worldsBtn').textContent = `Worlds (${sel.length})`; }
$('#worldsBtn').addEventListener('click', () => { syncWorldsDialog(); $('#worldsDlg').showModal(); });

// for checking the page from a test script, and for recording a preview frame by frame:
// render(t, dz) stops the live loop and draws time t, with dz seconds of zoom easing since the last picture; live() starts the loop again
window.__tdl = {
  get t() { return t; }, set t(v) { t = v; }, get mode() { return mode; }, get air() { return air; }, modes, icons, setMode, setPaused, setAir,
  setWorlds(keys) { sel = WORLDS.map(w => w.key).filter(k => keys.includes(k)); worldsChanged(); },
  render(tNew, dt) { hold = true; t = Math.min(tNew, M.endT); paint(dt); },
  live() { hold = false; last = performance.now(); },
};

// ---------- start ----------
async function boot() {
  buildWorldsDialog(); updateWorldsButton();
  let meta = {};
  try { meta = await (await fetch('img/worlds/icons.json')).json(); } catch (e) { /* plain discs */ }
  for (const w of WORLDS) {
    const img = new Image(); img.decoding = 'async'; img.src = `img/worlds/${w.key}.webp`;
    icons[w.key] = { img, disc: meta[w.key]?.disc || 0.98, mean: meta[w.key]?.mean || w.colour };
  }
  const want = location.hash.slice(1);
  setMode(modes[want] ? want : 'throw');
  requestAnimationFrame(t0 => { last = t0; requestAnimationFrame(frame); });
}
boot();
