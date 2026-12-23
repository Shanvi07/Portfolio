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
