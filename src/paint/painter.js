import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { PAINTS, createBrush, placeBrush } from './brush.js';
import { PLAN } from './plan.js';
import { lite } from '../device.js';
import { buildLetters, showLetters, strokePoint, strokeLength } from './letters.js';

gsap.registerPlugin(ScrollTrigger);

const small = () => window.innerWidth < 720;
const BASE_SPEED = 1600; // px per second while a brush sweeps a row
const BRUSH_SIZE = 0.6; // overall brush size; 1 = 104px long
const brushScale = (s = 1) => BRUSH_SIZE * s * (small() ? 0.7 : 1);
const HIDDEN = 'inset(0 100% 0 0)';
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// On phones nothing waits for a brush: brush-painted letters are ink-drawn instead,
// and painted blocks are revealed by a single smooth wipe.
function liteSpec(spec) {
  if (!lite || spec.ink || spec.rise) return spec;
  if (spec.letters) return { ...spec, letters: undefined, ink: spec.letters, speed: 0.8 };
  return { ...spec, wipe: true };
}

// ---------- Measuring ----------

// Page coordinates of an element (they stay the same while you scroll).
function pageRect(el) {
  const r = el.getBoundingClientRect();
  return { x: r.left + window.scrollX, y: r.top + window.scrollY, w: r.width, h: r.height };
}

// Split an element into horizontal bands ("rows") for the brush to sweep.
// Text is split into its real lines; everything else into even strips.
function rowsFor(el, spec) {
  const box = el.getBoundingClientRect();
  const maxRow = spec.maxRow ?? 130;
  let rows = [];

  if (spec.mode !== 'box') {
    const range = document.createRange();
    range.selectNodeContents(el);
    const rects = [...range.getClientRects()]
      .filter((r) => r.width > 1 && r.height > 1)
      .sort((a, b) => a.top - b.top);
    for (const r of rects) {
      const last = rows[rows.length - 1];
      const overlap = last ? Math.min(last.bottom, r.bottom) - Math.max(last.top, r.top) : 0;
      if (last && overlap > Math.min(r.height, last.bottom - last.top) * 0.4) {
        last.top = Math.min(last.top, r.top);
        last.bottom = Math.max(last.bottom, r.bottom);
        last.left = Math.min(last.left, r.left);
        last.right = Math.max(last.right, r.right);
      } else {
        rows.push({ top: r.top, bottom: r.bottom, left: r.left, right: r.right });
      }
    }
    rows = rows.map((r) => ({
      top: r.top - box.top,
      bottom: r.bottom - box.top,
      left: Math.max(0, r.left - box.left),
      right: Math.min(box.width, r.right - box.left),
    }));
  }
  if (!rows.length) rows = [{ top: 0, bottom: box.height, left: 0, right: box.width }];

  // Rows must touch each other, so the painted area only ever grows
  // and nothing is left unpainted between lines.
  rows[0].top = 0;
  for (let i = 1; i < rows.length; i++) {
    const mid = (rows[i - 1].bottom + rows[i].top) / 2;
    rows[i - 1].bottom = mid;
    rows[i].top = mid;
  }
  rows[rows.length - 1].bottom = box.height;

  // Very tall rows (a big word, a card) are swept in several passes.
  return rows.flatMap((r) => {
    const n = Math.max(1, Math.round((r.bottom - r.top) / maxRow));
    const step = (r.bottom - r.top) / n;
    return Array.from({ length: n }, (_, i) => ({
      ...r,
      top: r.top + step * i,
      bottom: r.top + step * (i + 1),
    }));
  });
}

// The clip shape: every finished row is fully visible, the current row is
// visible up to the brush tip, with a slightly ragged wet edge.
function clipAt(w, h, row, isFirst, isLast, x, jag, pad) {
  const top = isFirst ? -pad : row.top;
  const bottom = isLast ? h + pad : row.bottom;
  const mid = bottom - top;
  const pts = [
    [-pad, -pad],
    [w + pad, -pad],
    [w + pad, top],
    [x + jag[0], top],
    [x + jag[1], top + mid * 0.33],
    [x + jag[2], top + mid * 0.66],
    [x + jag[3], bottom],
    [-pad, bottom],
  ];
  return `polygon(${pts.map(([a, b]) => `${a.toFixed(1)}px ${b.toFixed(1)}px`).join(',')})`;
}

// ---------- The painter ----------

export function createPainter({ lenis } = {}) {
  const layer = document.createElement('div');
  layer.className = 'brush-layer';
  document.body.appendChild(layer);

  const brushCount = small() ? 3 : 5;
  const brushes = PAINTS.slice(0, brushCount).map((p) => createBrush(layer, p));

  const hud = createHud();
  let items = [];
  let queue = [];
  let triggers = [];
  let repeats = [];
  let done = 0;
  let run = 0; // bumps on replay/skip so old animations stop
  let finished = false;

  function collect() {
    items = [];
    for (const section of PLAN) {
      const root = document.querySelector(section.section);
      if (!root) continue;
      const sectionItems = [];
      for (const raw of section.items) {
        const spec = liteSpec(raw);
        root.querySelectorAll(spec.s).forEach((el) => {
          sectionItems.push({ el, spec, done: false, deps: [] });
        });
      }
      const first = sectionItems.filter((it) => it.spec.first);
      for (const it of sectionItems) {
        if (!it.spec.first) it.deps.push(...first);
        if (it.spec.after) it.deps.push(...sectionItems.filter((o) => o.el.matches(it.spec.after)));
      }
      items.push(...sectionItems);
      section.root = root;
      section.list = sectionItems;
    }
  }

  // Back to the unpainted state: letters get fresh SVG letters,
  // "rise" items wait to fade up, and brush-painted items start fully clipped.
  function resetItem(it) {
    it.done = false;
    it.el.classList.remove('painted');
    const style = it.spec.ink || it.spec.letters;
    it.model = style ? buildLetters(it.el, style) : null;
    if (it.spec.rise) {
      it.el.style.clipPath = '';
      gsap.set(it.el, { opacity: 0, y: 22 });
    } else {
      it.el.style.clipPath = it.model ? '' : HIDDEN;
    }
    if (it.spec.count) {
      const n = it.el.querySelector('[data-count]');
      if (n) n.textContent = '0';
    }
  }

  function hideAll() {
    items.forEach(resetItem);
    document.querySelectorAll('[data-drop]').forEach((el) => gsap.set(el, { opacity: 0 }));
  }

  function showAll() {
    for (const it of items) finishItem(it);
    document.querySelectorAll('[data-drop]').forEach((el) => gsap.set(el, { opacity: 1, y: 0, rotation: 3 }));
  }

  function finishItem(it) {
    it.done = true;
    it.el.style.clipPath = '';
    it.el.classList.add('painted');
    if (it.spec.rise) gsap.set(it.el, { clearProps: 'opacity,transform' });
    if (it.model) showLetters(it.model);
    if (it.spec.count) {
      const n = it.el.querySelector('[data-count]');
      if (n) n.textContent = n.dataset.count;
    }
  }

  function armTriggers() {
    triggers.forEach((t) => t.kill());
    repeats.forEach((t) => t.kill());
    triggers = PLAN.filter((s) => s.root).map((s) =>
      ScrollTrigger.create({
        trigger: s.root,
        start: 'top 80%',
        once: true,
        onEnter: () => queueSection(s),
      })
    );
    // Sections marked "repeat" paint again each time they come back into view,
    // once the visitor has fully left them and the last painting has finished.
    repeats = PLAN.filter((s) => s.root && s.repeat).map((s) => {
      let left = false;
      const back = () => {
        if (!left || !s.list.every((it) => it.done)) return;
        left = false;
        repaintSection(s);
      };
      return ScrollTrigger.create({
        trigger: s.root,
        start: 'top 80%',
        end: 'bottom 20%',
        onLeave: () => (left = true),
        onLeaveBack: () => (left = true),
        onEnter: back,
        onEnterBack: back,
      });
    });
  }

  function queueSection(s) {
    let k = 0;
    for (const it of s.list) if (!needsBrush(it)) it.delay = (it.spec.delay ?? 0) + k++ * 0.08;
    queue.push(...s.list.filter((it) => !it.done));
    pump();
  }

  function repaintSection(s) {
    // bring back any brushes the finale put away; brushes still at work are left alone
    brushes.forEach((b) => {
      gsap.set(b.el, { opacity: 1 });
      if (b.busy) return;
      gsap.killTweensOf(b);
      b.awayTween = null;
      b.rot = 18;
      b.svg.style.rotate = '';
      b.x = window.scrollX + window.innerWidth + 60;
      b.y = window.scrollY + window.innerHeight * 0.4;
      b.away = true;
      placeBrush(b);
    });
    s.list.forEach(resetItem);
    done -= s.list.length;
    finished = false;
    queueSection(s);
  }

  // Ink drawing and rise need no brush; everything else waits for a free brush.
  const needsBrush = (it) => !(it.spec.ink || it.spec.rise || it.spec.wipe);
  const ready = (it) => it.deps.every((d) => d.done);

  function nextReady() {
    const i = queue.findIndex((it) => needsBrush(it) && ready(it));
    return i === -1 ? null : queue.splice(i, 1)[0];
  }

  function pump() {
    for (let i = 0; i < queue.length; ) {
      const it = queue[i];
      if (!needsBrush(it) && ready(it)) {
        queue.splice(i, 1);
        animate(it, run);
      } else i++;
    }
    for (const b of brushes) {
      if (b.busy) continue;
      const it = nextReady();
      if (!it) break;
      paint(b, it, run);
    }
    // brushes with nothing to do leave the screen
    brushes.forEach((b) => !b.busy && !finished && sendAway(b));
    updateHud();
  }

  // Resolve when a tween ends for any reason, so an interrupted move can never leave a brush waiting forever.
  const tween = (target, vars) =>
    new Promise((resolve) => gsap.to(target, { ...vars, onComplete: resolve, onInterrupt: resolve }));
  const wait = (seconds) => new Promise((resolve) => gsap.delayedCall(seconds, resolve));

  function move(b, x, y, duration, ease) {
    // a brush that was about to leave the screen has a new job: cancel the exit
    b.awayTween?.kill();
    b.awayTween = null;
    b.away = false;
    return tween(b, { x, y, duration, ease, overwrite: 'auto', onUpdate: () => placeBrush(b) });
  }

  function sendAway(b) {
    if (b.away) return;
    b.away = true;
    b.awayTween = gsap.to(b, {
      x: window.scrollX + window.innerWidth + 80,
      y: b.y - 60,
      duration: 0.7,
      delay: 0.25,
      ease: 'power2.in',
      overwrite: 'auto',
      onUpdate: () => placeBrush(b),
    });
  }

  function complete(it, myRun) {
    if (myRun !== run) return;
    finishItem(it);
    done++;
    pump();
    if (done === items.length) finale(myRun);
  }

  function startCounter(it) {
    const counter = it.spec.count ? it.el.querySelector('[data-count]') : null;
    if (!counter) return null;
    const target = parseFloat(counter.dataset.count);
    const decimals = (counter.dataset.count.split('.')[1] || '').length;
    const obj = { v: 0 };
    return gsap.to(obj, {
      v: target,
      duration: 0.9,
      ease: 'power2.out',
      onUpdate: () => (counter.textContent = obj.v.toFixed(decimals)),
    });
  }

  // No-brush items: ink-drawn letters, or a gentle fade-and-rise.
  async function animate(it, myRun) {
    await wait(it.delay ?? 0);
    if (myRun !== run) return;
    if (it.model && it.spec.ink) {
      await inkLetters(it, myRun);
    } else if (it.spec.wipe) {
      await wipe(it, myRun);
    } else {
      startCounter(it);
      await tween(it.el, { opacity: 1, y: 0, duration: 0.75, ease: 'power3.out' });
    }
    complete(it, myRun);
  }

  // Phones: the block is uncovered left to right in one sweep, like a single brush pass.
  async function wipe(it, myRun) {
    const { spec, el } = it;
    if (spec.drop) await dropIn(el.closest('[data-drop]'));
    if (myRun !== run) return;
    startCounter(it);
    const st = { p: 0 };
    await tween(st, {
      p: 100,
      duration: spec.wipeTime ?? (spec.mode === 'box' ? 0.9 : 0.6),
      ease: 'power2.inOut',
      onUpdate: () => (el.style.clipPath = `inset(0 ${(100 - st.p).toFixed(2)}% 0 0)`),
    });
  }

  // Each letter draws its own strokes like a pen, letters slightly staggered.
  async function inkLetters(it, myRun) {
    const { spec, model } = it;
    const speed = BASE_SPEED * (spec.speed ?? 0.6);
    await Promise.all(
      model.letters.map(async (letter, i) => {
        await wait(i * (spec.stagger ?? 0.07));
        for (const path of letter.strokes) {
          if (myRun !== run) return;
          path.setAttribute('opacity', 1);
          const st = { t: 0 };
          await tween(st, {
            t: 1,
            duration: clamp(strokeLength(letter, path) / speed, 0.12, 0.6),
            ease: 'power1.inOut',
            onUpdate: () => path.setAttribute('stroke-dashoffset', 1 - st.t),
          });
        }
        gsap.to(letter.clean, { attr: { opacity: 1 }, duration: 0.35 });
      })
    );
  }

  async function paint(b, it, myRun) {
    b.busy = true;
    updateHud();
    const { spec, el } = it;
    const speed = BASE_SPEED * (spec.speed ?? 1) * (small() ? 1.25 : 1);
    b.svg.style.scale = brushScale(spec.scale);

    if (spec.drop) await dropIn(el.closest('[data-drop]'));
    if (myRun !== run) return;

    if (it.model) {
      await paintLetters(b, it, myRun);
    } else {
      await paintRows(b, it, myRun, speed);
    }
    if (myRun !== run) return;
    b.busy = false;
    complete(it, myRun);
  }

  // Sweep the element row by row, growing its clip behind the brush tip.
  async function paintRows(b, it, myRun, speed) {
    const { spec, el } = it;
    const rows = rowsFor(el, spec);
    const pad = spec.mode === 'box' ? 40 : 8;
    const counterTween = startCounter(it);

    for (let i = 0; i < rows.length; i++) {
      if (myRun !== run) return;
      const row = rows[i];
      const origin = pageRect(el);
      const y = origin.y + (row.top + row.bottom) / 2;
      const x0 = row.left - 6;
      const x1 = row.right + 6;
      const jag = Array.from({ length: 4 }, () => (Math.random() - 0.5) * 14);

      // fly to the start of the row
      const dist = Math.hypot(origin.x + x0 - b.x, y - b.y);
      await move(b, origin.x + x0, y, Math.min(0.75, Math.max(0.16, dist / 2400)), 'power2.inOut');
      if (myRun !== run) return;

      // sweep along it, revealing the element behind the tip
      const state = { x: x0 };
      await tween(state, {
        x: x1,
        duration: Math.min(1.4, Math.max(0.14, (x1 - x0) / speed)),
        ease: 'sine.inOut',
        onUpdate: () => {
          b.x = origin.x + state.x;
          b.y = y + Math.sin(state.x / 18) * 1.5;
          placeBrush(b);
          el.style.clipPath = clipAt(origin.w, origin.h, row, i === 0, i === rows.length - 1, state.x, jag, pad);
        },
      });
    }
    counterTween?.progress(1);
  }

  // Paint a heading letter by letter. A small team of brushes shares the letters;
  // each brush pulls every stroke of its letter while the stroke's dash grows behind it.
  async function paintLetters(lead, it, myRun) {
    const { spec } = it;
    const want = small() ? Math.min(2, spec.brushes ?? 2) : spec.brushes ?? 2;
    const team = [lead];
    for (const o of brushes) {
      if (team.length >= want) break;
      if (!o.busy) {
        o.busy = true;
        team.push(o);
      }
    }
    updateHud();

    const model = it.model;
    const speed = BASE_SPEED * (spec.speed ?? 1) * (small() ? 1.2 : 1);
    let next = 0;

    await Promise.all(
      team.map(async (br) => {
        br.svg.style.scale = brushScale(spec.scale);
        while (next < model.letters.length) {
          if (myRun !== run) return;
          const letter = model.letters[next++];
          for (const path of letter.strokes) {
            const start = strokePoint(model, letter, path, 0);
            const dist = Math.hypot(start.x - br.x, start.y - br.y);
            await move(br, start.x, start.y, clamp(dist / 2600, 0.1, 0.6), 'power2.inOut');
            if (myRun !== run) return;
            path.setAttribute('opacity', 1);
            const st = { t: 0 };
            await tween(st, {
              t: 1,
              duration: clamp(strokeLength(letter, path) / speed, 0.1, 1),
              ease: 'power1.inOut',
              onUpdate: () => {
                path.setAttribute('stroke-dashoffset', 1 - st.t);
                const p = strokePoint(model, letter, path, st.t);
                br.x = p.x;
                br.y = p.y;
                placeBrush(br);
              },
            });
          }
          // the rough paint settles into the clean letter
          gsap.to(letter.clean, { attr: { opacity: 1 }, duration: 0.35 });
        }
      })
    );
    team.slice(1).forEach((o) => (o.busy = false));
  }

  function dropIn(el) {
    if (!el || el.dataset.dropped) return Promise.resolve();
    el.dataset.dropped = '1';
    return new Promise((resolve) =>
      gsap.fromTo(
        el,
        { opacity: 0, y: -90, rotation: -9 },
        { opacity: 1, y: 0, rotation: 3, duration: 0.85, ease: 'back.out(1.5)', onComplete: resolve }
      )
    );
  }

  // At the end, one small burgundy brush comes to rest by "Back to top".
  async function finale(myRun) {
    finished = true;
    updateHud();
    const anchor = document.querySelector('[data-brush-rest]');
    if (!anchor) return;
    const r = pageRect(anchor);
    const b = brushes[0];
    brushes.slice(1).forEach((o) => gsap.set(o.el, { opacity: 0 }));
    if (Math.abs(b.y - r.y) > window.innerHeight) {
      b.x = window.scrollX + window.innerWidth + 60;
      b.y = r.y - 120;
    }
    b.svg.style.scale = brushScale();
    await move(b, r.x + r.w / 2, r.y - 4, 1.1, 'power3.inOut');
    if (myRun !== run) return;
    gsap.to(b, { rot: 32, duration: 0.6, ease: 'power2.out', onUpdate: () => (b.svg.style.rotate = `${b.rot}deg`) });
  }

  function parkBrushes() {
    const vw = window.innerWidth;
    brushes.forEach((b, i) => {
      gsap.killTweensOf(b);
      gsap.set(b.el, { opacity: 1 });
      b.x = window.scrollX + vw + 60;
      b.y = window.scrollY + 120 + i * 90;
      b.lastX = b.x;
      b.rot = 18;
      b.busy = false;
      b.away = true;
      placeBrush(b);
    });
  }

  function start() {
    run++;
    finished = false;
    done = 0;
    queue = [];
    document.querySelectorAll('[data-drop]').forEach((el) => delete el.dataset.dropped);
    parkBrushes();
    hideAll();
    ScrollTrigger.refresh();
    armTriggers();
    updateHud();
  }

  function replay() {
    gsap.globalTimeline.getChildren(true, true, false).forEach((t) => t.kill());
    if (lenis) lenis.scrollTo(0, { immediate: true });
    else window.scrollTo({ top: 0, behavior: 'instant' });
    start();
  }

  function skip() {
    run++;
    gsap.globalTimeline.getChildren(true, true, false).forEach((t) => t.kill());
    queue = [];
    triggers.forEach((t) => t.kill());
    brushes.forEach((b) => (b.busy = false));
    showAll();
    done = items.length;
    finale(run);
  }

  // ---------- The little status bar ----------
  function createHud() {
    const el = document.createElement('div');
    el.className = 'paint-hud';
    el.innerHTML = `
      <span class="hud-dot" aria-hidden="true"></span>
      <span class="hud-brushes"></span>
      <span class="hud-sep" aria-hidden="true">·</span>
      <span class="hud-layers"></span>
      <button type="button" class="hud-btn" data-skip>Skip</button>
      <button type="button" class="hud-btn" data-replay aria-label="Replay the painting">↺</button>`;
    document.body.appendChild(el);
    el.querySelector('[data-skip]').addEventListener('click', () => skip());
    el.querySelector('[data-replay]').addEventListener('click', () => replay());
    return el;
  }

  function updateHud() {
    const busy = brushes.filter((b) => b.busy).length;
    hud.classList.toggle('is-idle', busy === 0);
    hud.querySelector('.hud-brushes').textContent = finished
      ? 'Painted'
      : `${busy} brush${busy === 1 ? '' : 'es'} painting`;
    hud.querySelector('.hud-layers').textContent = `${done} / ${items.length} layers`;
    hud.querySelector('[data-skip]').hidden = finished;
  }

  // Letters are drawn from measurements and the current text colour,
  // so redraw them when the width or the theme changes.
  function redrawLetters() {
    for (const it of items) {
      if (!it.model) continue;
      const model = buildLetters(it.el, it.spec.letters || it.spec.ink);
      if (!model) {
        // Couldn't redraw: drop the drawing and show the real text instead.
        it.model = null;
        continue;
      }
      it.model = model;
      if (it.done) showLetters(model);
    }
  }

  let lastWidth = window.innerWidth;
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (window.innerWidth === lastWidth) return;
      lastWidth = window.innerWidth;
      redrawLetters();
    }, 200);
  });
  document.addEventListener('themechange', redrawLetters);

  collect();
  start();
  document.documentElement.classList.add('paint-ready');

  return { replay, skip, done: () => finished };
}
