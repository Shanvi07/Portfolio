// One small paint brush, drawn in SVG. The point (0, 0) is the bristle tip: that is the
// spot that "paints", so every position we give a brush is where its tip goes.

export const PAINTS = ['#790B13', '#C48B86', '#C9A27A', '#2B1416', '#9DA898'];

const svg = (paint) => `
<svg class="brush-svg" viewBox="-8 -102 16 104" width="16" height="104" aria-hidden="true">
  <path d="M-2.2 -102 C-2.8 -84 -3.6 -58 -4 -38 L4 -38 C3.6 -58 2.8 -84 2.2 -102 Z" fill="#A9744A"/>
  <path d="M-0.9 -99 C-1.2 -80 -1.7 -60 -2 -42" stroke="#C99467" stroke-width="0.9" fill="none" stroke-linecap="round"/>
  <rect x="-4.6" y="-40" width="9.2" height="13" rx="1.5" fill="#B8B2A8"/>
  <path d="M-4.6 -35h9.2" stroke="#8E877C" stroke-width="0.7"/>
  <path d="M-4.6 -27.5 C-5.4 -17 -2.6 -6 0 0 C2.6 -6 5.4 -17 4.6 -27.5 Z" fill="${paint}"/>
</svg>`;

export function createBrush(layer, paint) {
  const el = document.createElement('div');
  el.className = 'brush';
  el.innerHTML = svg(paint);
  layer.appendChild(el);
  return {
    el,
    svg: el.firstElementChild,
    paint,
    busy: false,
    x: 0,
    y: 0,
    rot: 18,
    lastX: 0,
  };
}

// Put the brush where its x/y say, and lean it into the direction it is moving.
export function placeBrush(b) {
  const vx = b.x - b.lastX;
  b.lastX = b.x;
  const target = 18 + Math.max(-22, Math.min(22, vx * 1.6));
  b.rot += (target - b.rot) * 0.25;
  b.el.style.transform = `translate(${b.x}px, ${b.y}px)`;
  b.svg.style.rotate = `${b.rot}deg`;
}
