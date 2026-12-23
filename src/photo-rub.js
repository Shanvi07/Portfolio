// The photo reacts to the visitor: moving the mouse over it (or swiping a finger across
// it) rubs the colour away and shows the pencil sketch underneath, like a soft brush.
// The colour then paints itself back in.
const FADE = 0.035; // how fast the colour returns each frame
const QUIET_MS = 2600; // after this long without strokes the sketch is cleared fully

export function setupPhotoRub() {
  const photo = document.querySelector('.print-photo');
  const sketchImg = photo?.querySelector('.print-sketch');
  const colorImg = photo?.querySelector('.print-color');
  if (!photo || !sketchImg || !colorImg) return;

  const canvas = document.createElement('canvas');
  canvas.className = 'print-rub';
  canvas.setAttribute('aria-hidden', 'true');
  photo.append(canvas);
  const ctx = canvas.getContext('2d');

  // the strokes live in their own layer, used as a mask for the sketch
  const mask = document.createElement('canvas');
  const mctx = mask.getContext('2d');

  let size = 0;
  let ratio = 1;
  let last = null;
  let lastStroke = 0;
  let running = false;

  function resize() {
    ratio = Math.min(window.devicePixelRatio || 1, 2);
    size = Math.round(photo.clientWidth * ratio);
    canvas.width = canvas.height = mask.width = mask.height = size;
  }

  // Ready once the photo has finished painting in (or straight away without the animation).
  const ready = () =>
    colorImg.classList.contains('painted') || !document.documentElement.classList.contains('paint-on');

  function point(e) {
    const r = photo.getBoundingClientRect();
    // the print is slightly rotated; this small offset is not worth correcting
    return { x: ((e.clientX - r.left) / r.width) * size, y: ((e.clientY - r.top) / r.height) * size };
  }

  function dab(x, y) {
    const radius = size * 0.11;
    const g = mctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, 'rgba(0,0,0,0.9)');
    g.addColorStop(0.55, 'rgba(0,0,0,0.7)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    mctx.fillStyle = g;
    mctx.beginPath();
    mctx.arc(x, y, radius, 0, Math.PI * 2);
    mctx.fill();
  }

  // fill the gap between two pointer positions so fast strokes stay continuous
  function stroke(p) {
    if (last) {
      const dist = Math.hypot(p.x - last.x, p.y - last.y);
      const steps = Math.max(1, Math.ceil(dist / (size * 0.03)));
      for (let i = 1; i <= steps; i++) dab(last.x + ((p.x - last.x) * i) / steps, last.y + ((p.y - last.y) * i) / steps);
    } else dab(p.x, p.y);
    last = p;
    lastStroke = performance.now();
    if (!running) {
      running = true;
      requestAnimationFrame(frame);
    }
  }

  function frame(now) {
    // let the colour come back
    mctx.globalCompositeOperation = 'destination-out';
    mctx.fillStyle = `rgba(0,0,0,${FADE})`;
    mctx.fillRect(0, 0, size, size);
    mctx.globalCompositeOperation = 'source-over';

    // the sketch, shown only where the strokes are
    ctx.globalCompositeOperation = 'copy';
    ctx.drawImage(mask, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.drawImage(sketchImg, 0, 0, size, size);

    if (now - lastStroke > QUIET_MS) {
      mctx.clearRect(0, 0, size, size);
      ctx.clearRect(0, 0, size, size);
      running = false;
      return;
    }
    requestAnimationFrame(frame);
  }

  function move(e) {
    if (!ready()) return;
    if (!size) resize();
    stroke(point(e));
  }

  photo.addEventListener('pointermove', move);
  photo.addEventListener('pointerdown', (e) => {
    last = null;
    move(e);
  });
  // each new stroke starts fresh instead of joining the previous one
  ['pointerleave', 'pointerup', 'pointercancel'].forEach((t) => photo.addEventListener(t, () => (last = null)));
  window.addEventListener('resize', () => (size = 0));
}
