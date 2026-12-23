import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createPainter } from './paint/painter.js';
import './styles/paint.css';
import { startWave } from './wave.js';
import { lite } from './device.js';

gsap.registerPlugin(ScrollTrigger);

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export async function startMotion() {
  // People who turn motion off get the finished page straight away.
  if (reducedMotion()) {
    document.documentElement.classList.remove('paint-on');
    document.querySelectorAll('.entry').forEach((e) => e.classList.add('reached'));
    return;
  }

  // Smooth scrolling, kept in sync with ScrollTrigger. Phones keep their own native
  // scrolling, which is already smooth and doesn't compete with the painting.
  let lenis = null;
  if (!lite) {
    lenis = new Lenis({ anchors: true, lerp: 0.1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  // Wait for the fonts so every line is measured at its real size.
  await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]);

  const painter = createPainter({ lenis });
  journeyTimeline();
  startWave(lenis, lite);
  document.getElementById('replay')?.addEventListener('click', () => painter.replay());

  // ?film: the page scrolls itself slowly, handy for screen recordings.
  if (lenis && new URLSearchParams(location.search).has('film')) {
    setTimeout(() => {
      const distance = document.documentElement.scrollHeight - window.innerHeight;
      lenis.scrollTo(distance, { duration: distance / 85, easing: (t) => t });
    }, 3500);
  }
}

// Journey: the margin line draws down as you scroll, and each entry's dot fills
// in once the line reaches it.
function journeyTimeline() {
  const book = document.querySelector('.notebook');
  if (!book) return;
  book.style.setProperty('--progress', 0);
  ScrollTrigger.create({
    trigger: book,
    start: 'top 65%',
    end: 'bottom 65%',
    scrub: true,
    onUpdate: (self) => book.style.setProperty('--progress', self.progress.toFixed(4)),
  });
  book.querySelectorAll('.entry').forEach((entry) => {
    ScrollTrigger.create({
      trigger: entry,
      start: 'top+=22 65%',
      onEnter: () => entry.classList.add('reached'),
      onLeaveBack: () => entry.classList.remove('reached'),
    });
  });
}
