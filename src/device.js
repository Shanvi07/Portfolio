// Phones get a lighter version of the animations: the same look, with less work per frame.
// A phone is a touch screen with no mouse and a small screen side.
export const lite =
  window.matchMedia('(hover: none) and (pointer: coarse)').matches &&
  Math.min(window.screen.width, window.screen.height) < 768;

if (lite) document.documentElement.classList.add('lite');
