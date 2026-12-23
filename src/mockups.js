// Small line drawings of each project, used on the project cards.
const frame = (inner) => `
<svg viewBox="0 0 240 150" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <rect x="6" y="6" width="228" height="138" rx="8"/>
  <path d="M6 24h228"/>
  <circle cx="18" cy="15" r="2.5"/><circle cx="28" cy="15" r="2.5"/><circle cx="38" cy="15" r="2.5"/>
  <rect x="70" y="11" width="100" height="8" rx="4"/>
  ${inner}
</svg>`;

const drawings = {
  playlist: `
    <rect x="20" y="36" width="80" height="96" rx="6"/>
    <rect x="140" y="36" width="80" height="96" rx="6"/>
    ${[50, 72, 94, 116].map((y) => `<rect x="28" y="${y - 6}" width="12" height="12" rx="2"/><path d="M46 ${y - 2}h42M46 ${y + 3}h26"/>`).join('')}
    ${[50, 72, 94].map((y) => `<rect x="148" y="${y - 6}" width="12" height="12" rx="2"/><path d="M166 ${y - 2}h42M166 ${y + 3}h26"/>`).join('')}
    <path d="M108 78h24M126 72l6 6-6 6"/>
    <path d="M148 116h60" stroke-dasharray="3 4"/>`,
  freight: `
    <path d="M20 40h70M20 50h46"/>
    <rect x="20" y="60" width="44" height="14" rx="7"/>
    <path d="M110 120c20-40 50-10 70-50s30-20 40-30" stroke-dasharray="4 5"/>
    <path d="M110 120m-5 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0M220 40m-5 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0"/>
    <rect x="24" y="96" width="44" height="26" rx="3"/>
    <path d="M68 104h14l8 9v9H68z"/>
    <circle cx="38" cy="126" r="5"/><circle cx="80" cy="126" r="5"/>`,
  coffee: `
    <path d="M20 44h86M20 56h64M20 68h74"/>
    <rect x="20" y="82" width="46" height="14" rx="7"/>
    <path d="M150 54h52l-6 72a6 6 0 0 1-6 6h-28a6 6 0 0 1-6-6z"/>
    <path d="M146 54h60M152 46h48v8h-48z"/>
    <path d="M162 84c8 6 20 6 28 0"/>
    <path d="M166 36c0-6 6-6 6-12M182 36c0-6 6-6 6-12"/>`,
};

export const mockup = (name) => frame(drawings[name] || '');

// The "From sketch. To live." scene: same layout, drawn two ways.
export function sketchScene(mode) {
  const live = mode === 'live';
  const ink = live ? '#2B1416' : '#790B13';
  const fill = (c) => (live ? c : 'none');
  const dash = live ? '' : 'stroke-dasharray="5 4"';
  const stroke = live ? 'none' : ink;
  return `
<svg viewBox="0 0 960 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <rect width="960" height="420" fill="${live ? '#F3E9DA' : '#FFFBF4'}"/>
  ${live ? '' : Array.from({ length: 14 }, (_, i) => `<path d="M0 ${i * 30 + 15}H960" stroke="#E6D8C3" stroke-width="1"/>`).join('')}
  <rect x="60" y="60" width="200" height="22" rx="11" fill="${fill('#EADDC8')}" stroke="${stroke}" ${dash} stroke-width="2"/>
  <rect x="60" y="110" width="330" height="56" rx="6" fill="${fill(ink)}" stroke="${stroke}" ${dash} stroke-width="2"/>
  <rect x="60" y="180" width="270" height="56" rx="6" fill="${fill(ink)}" stroke="${stroke}" ${dash} stroke-width="2"/>
  <rect x="60" y="260" width="360" height="12" rx="6" fill="${fill('#5E6B5A')}" stroke="${stroke}" ${dash} stroke-width="2"/>
  <rect x="60" y="282" width="280" height="12" rx="6" fill="${fill('#5E6B5A')}" stroke="${stroke}" ${dash} stroke-width="2"/>
  <rect x="60" y="320" width="150" height="40" rx="20" fill="${fill('#790B13')}" stroke="${stroke}" ${dash} stroke-width="2"/>
  <g transform="rotate(3 740 210)">
    <rect x="620" y="60" width="240" height="300" fill="${fill('#FFFBF4')}" stroke="${live ? 'none' : ink}" ${dash} stroke-width="2"/>
    <rect x="636" y="76" width="208" height="240" fill="${fill('#9DA898')}" stroke="${stroke}" ${dash} stroke-width="2"/>
    <circle cx="740" cy="170" r="44" fill="${fill('#E7C3A6')}" stroke="${stroke}" ${dash} stroke-width="2"/>
    <path d="M660 316c10-50 40-70 80-70s70 20 80 70" fill="${fill('#D9CBB7')}" stroke="${stroke}" ${dash} stroke-width="2"/>
    <rect x="705" y="48" width="70" height="20" fill="${live ? 'rgba(157,168,152,.7)' : 'none'}" stroke="${stroke}" ${dash} stroke-width="2"/>
  </g>
  ${live ? '' : `<text x="60" y="400" fill="${ink}" font-family="Instrument Sans, sans-serif" font-size="16" letter-spacing="3">WIREFRAME · V1</text>`}
  ${live ? `<text x="60" y="400" fill="#5E6B5A" font-family="Instrument Sans, sans-serif" font-size="16" letter-spacing="3">LIVE · V1</text>` : ''}
</svg>`;
}
