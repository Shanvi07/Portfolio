// The sage edge under Projects: two soft waves that ripple while the page scrolls
// and settle back to a gentle sway when it stops.
import { gsap } from 'gsap';

const W = 1440;
const STEPS = 24;

function wavePath(base, amp, phase, freq) {
  let d = `M0 0H${W}V${base}`;
  for (let i = STEPS; i >= 0; i--) {
    const x = (W / STEPS) * i;
    const y = base + Math.sin((x / W) * Math.PI * 2 * freq + phase) * amp;
    d += `L${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return d + 'Z';
}

export function startWave(lenis, lite = false) {
  const svg = document.querySelector('.projects-wave');
  if (!svg) return;
  const back = svg.querySelector('#wave-back');
  const front = svg.querySelector('#wave-front');

  let visible = false;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting), { rootMargin: '100px' }).observe(svg);

  // Without smooth scrolling, measure the scroll speed from the page itself.
  let lastY = window.scrollY;
  const velocity = () => {
    if (lenis) return lenis.velocity || 0;
    const v = window.scrollY - lastY;
    lastY = window.scrollY;
    return v * 0.5;
  };

  let amp = 10;
  let phase = 0;
  let frame = 0;
  gsap.ticker.add((time, dt) => {
    if (!visible) return;
    // phones redraw the wave every other frame: it still moves, at half the cost
    if (lite && frame++ % 2) return;
    // scrolling stirs the edge; it calms down on its own
    const stir = Math.min(Math.abs(velocity()) * 0.5, lite ? 8 : 14);
    amp += (10 + stir - amp) * 0.06;
    phase += (dt / 1000) * (0.8 + stir * 0.12);
    front.setAttribute('d', wavePath(30, amp, phase, 1.6));
    back.setAttribute('d', wavePath(46, amp * 0.85, -phase * 0.8 + 1.3, 1.1));
  });
}
