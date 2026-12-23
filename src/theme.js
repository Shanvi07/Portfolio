// Light / dark theme. The first choice comes from the visitor's device;
// the toggle in the nav overrides it and is remembered.
const KEY = 'theme';
const root = document.documentElement;
const media = matchMedia('(prefers-color-scheme: dark)');

const current = () => root.dataset.theme || 'light';

function apply(theme, animate) {
  if (animate) {
    root.classList.add('theme-anim');
    setTimeout(() => root.classList.remove('theme-anim'), 500);
  }
  root.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#1B1113' : '#F3E9DA');
  document.querySelectorAll('.theme-toggle').forEach((b) => {
    b.setAttribute('aria-pressed', String(theme === 'dark'));
    b.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  });
  document.dispatchEvent(new CustomEvent('themechange', { detail: theme }));
}

export function setupTheme() {
  apply(current(), false);
  document.querySelectorAll('.theme-toggle').forEach((b) =>
    b.addEventListener('click', () => {
      const next = current() === 'dark' ? 'light' : 'dark';
      localStorage.setItem(KEY, next);
      apply(next, true);
    })
  );
  // follow the device until the visitor picks one
  media.addEventListener('change', (e) => {
    if (!localStorage.getItem(KEY)) apply(e.matches ? 'dark' : 'light', true);
  });
}
