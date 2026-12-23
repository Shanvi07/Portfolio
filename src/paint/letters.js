// Draws a heading again as SVG letters sitting exactly on top of the real text.
// The real text stays in the page (for screen readers and search) but turns transparent.
// Each SVG letter is revealed through a mask made of its traced strokes.
import data from '../data/strokes.json';
import { lite } from '../device.js';

const NS = 'http://www.w3.org/2000/svg';
let uid = 0;

const make = (tag, attrs = {}) => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
};

// Every visible character of an element with its on-screen box.
function characters(el, upper) {
  const out = [];
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    for (let i = 0; i < node.length; i++) {
      const ch = node.data[i];
      if (/\s/.test(ch)) continue;
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      const rect = range.getClientRects()[0];
      if (rect) out.push({ ch: upper ? ch.toUpperCase() : ch, rect });
    }
  }
  return out;
}

// Distance from the top of a line box to the text baseline, measured with a probe.
function baselineOffset(el, firstRect) {
  const probe = document.createElement('span');
  probe.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
  el.insertBefore(probe, el.firstChild);
  const top = probe.getBoundingClientRect().top;
  const first = characters(el, false)[0]?.rect ?? firstRect;
  probe.remove();
  return top - first.top;
}

export function buildLetters(el, styleKey) {
  el.querySelector(':scope > .letters')?.remove();
  // Real text stays visible unless the drawing succeeds. Skip any colour fade
  // (theme switch) so the colour read below is the final one.
  el.style.setProperty('transition', 'none', 'important');
  el.classList.remove('lettered');
  const glyphs = data.styles[styleKey];
  const cs = getComputedStyle(el);
  if (!glyphs) return el.style.removeProperty('transition'), null;
  const upper = cs.textTransform === 'uppercase';
  const chars = characters(el, upper);
  if (!chars.length || chars.some((c) => !glyphs[c.ch])) return el.style.removeProperty('transition'), null; // can't trace: fall back

  if (cs.position === 'static') el.style.position = 'relative';
  const color = cs.color; // read while the real text is still visible
  const box = el.getBoundingClientRect();
  const scale = parseFloat(cs.fontSize) / data.upm;
  const base = baselineOffset(el, chars[0].rect);

  const svg = make('svg', { class: 'letters', 'aria-hidden': 'true', width: box.width, height: box.height });
  const defs = make('defs');
  const rough = `rough-${++uid}`;
  const filter = make('filter', { id: rough, x: '-20%', y: '-20%', width: '140%', height: '140%' });
  filter.append(
    make('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.035', numOctaves: '2', seed: String(uid) }),
    make('feDisplacementMap', { in: 'SourceGraphic', scale: '55' })
  );
  // The rough ink edge is the heaviest effect for a phone to redraw, so phones draw clean strokes.
  if (!lite) defs.append(filter);
  svg.append(defs);

  const letters = chars.map(({ ch, rect }) => {
    const g = glyphs[ch];
    const id = `m-${++uid}`;
    const tx = rect.left - box.left;
    const ty = rect.top - box.top + base;
    const group = make('g', { transform: `translate(${tx} ${ty}) scale(${scale} ${-scale})` });
    const mask = make('mask', { id, maskUnits: 'userSpaceOnUse', x: -500, y: -800, width: g.adv + 1000, height: 2600 });
    const strokeGroup = make('g', lite ? {} : { filter: `url(#${rough})` });
    const strokes = g.strokes.map((pts) => {
      let d = `M${pts[0]} ${pts[1]}`;
      for (let i = 2; i < pts.length; i += 2) d += `L${pts[i]} ${pts[i + 1]}`;
      if (pts.length === 2) d += `L${pts[0] + 1} ${pts[1]}`;
      const path = make('path', {
        d,
        fill: 'none',
        stroke: '#fff',
        'stroke-width': g.w,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        pathLength: 1,
        'stroke-dasharray': '1 1',
        'stroke-dashoffset': 1,
        opacity: 0,
      });
      strokeGroup.append(path);
      return path;
    });
    mask.append(strokeGroup);
    defs.append(mask);

    const ink = make('path', { d: g.d, fill: color, mask: `url(#${id})`, opacity: 0.9 });
    const clean = make('path', { d: g.d, fill: color, opacity: 0 });
    group.append(ink, clean);
    svg.append(group);
    return { strokes, clean, scale, tx, ty };
  });

  el.append(svg);
  el.classList.add('lettered');
  el.offsetWidth; // apply the hidden text before fades are allowed again
  el.style.removeProperty('transition');
  return { svg, letters };
}

export function showLetters(model) {
  for (const l of model.letters) {
    l.strokes.forEach((p) => {
      p.setAttribute('stroke-dashoffset', 0);
      p.setAttribute('opacity', 1);
    });
    l.clean.setAttribute('opacity', 1);
  }
}

// A point along a stroke, in page coordinates, for the brush tip.
// (Mask contents are never drawn, so we do the font-units-to-page maths ourselves.)
export function strokePoint(model, letter, path, t) {
  const p = path.getPointAtLength(path.getTotalLength() * t);
  const box = model.svg.getBoundingClientRect();
  return {
    x: box.left + window.scrollX + letter.tx + p.x * letter.scale,
    y: box.top + window.scrollY + letter.ty - p.y * letter.scale,
  };
}

// Length of a stroke on screen, in px.
export const strokeLength = (letter, path) => path.getTotalLength() * letter.scale;
