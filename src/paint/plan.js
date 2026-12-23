// What appears, section by section, and how.
// Three styles:
//   ink    : the letters draw their own traced strokes, like a pen ('heading' or 'word' font style)
//   rise   : fades in and rises gently
//   (none) : a brush paints it on
//
// Options:
//   s       : CSS selector inside the section (every match is one "layer")
//   mode    : brush only. 'text' (default) follows real text lines, 'box' sweeps even strips
//   letters : brush paints the letters along their strokes ('heading' or 'word')
//   brushes : how many brushes share the letters
//   first   : do this before anything else in the section
//   after   : wait until these layers are done
//   delay   : extra wait in seconds (ink and rise only)
//   speed   : speed multiplier, scale: brush size multiplier
//   wipeTime: seconds for the one-sweep reveal used on phones
//   maxRow  : tallest strip one brush sweep covers, in px
//   count   : numbers inside count up
//   drop    : drop the taped print in before painting
export const PLAN = [
  {
    section: '.hero',
    items: [
      { s: '.print-sketch', mode: 'box', drop: true, maxRow: 80, speed: 0.8, wipeTime: 1.5 },
      { s: '.print-color', mode: 'box', after: '.print-sketch', maxRow: 80, speed: 0.75, wipeTime: 1.6 },
      { s: '.badge', rise: true },
      { s: '.hero .label', rise: true },
      { s: '.hero-name', ink: 'heading', speed: 0.55 },
      { s: '.hero-intro', rise: true, delay: 0.5 },
      { s: '.hero-actions', rise: true, delay: 0.5 },
      { s: '.stat', rise: true, count: true, delay: 0.5 },
      { s: '.hero-word', ink: 'word', speed: 1.4, stagger: 0.09, delay: 0.6 },
    ],
  },
  {
    section: '.about',
    items: [
      { s: '.label', rise: true },
      { s: '.heading', ink: 'heading' },
      { s: '.lead', rise: true },
      { s: '.muted', rise: true },
      { s: '.skill-group', rise: true },
    ],
  },
  {
    section: '.projects',
    repeat: true, // paint again every time the visitor comes back to it
    items: [
      { s: '.projects-bg', mode: 'box', first: true, scale: 1.1, maxRow: 220, speed: 2.8 },
      { s: '.label' },
      { s: '.heading', letters: 'heading', brushes: 3, speed: 1.1 },
      { s: '.card', mode: 'box', maxRow: 110, speed: 1.4 },
    ],
  },
  {
    section: '.currently',
    items: [
      { s: '.label', rise: true },
      { s: '.heading', ink: 'heading' },
      { s: '.currently-intro', rise: true },
      { s: '.learn', rise: true },
    ],
  },
  {
    section: '.journey',
    items: [
      { s: '.label', rise: true },
      { s: '.heading', ink: 'heading' },
      { s: '.notebook', rise: true },
      { s: '.entry', rise: true, after: '.notebook' },
    ],
  },
  {
    section: '.contact',
    items: [
      { s: '.label', rise: true },
      { s: '.heading', ink: 'heading' },
      { s: '.contact-rows li', rise: true },
      { s: '.talk-status', rise: true },
      { s: '.resume-card', rise: true },
      { s: '.contact-panel', rise: true },
      { s: '.built-card', rise: true },
    ],
  },
];
