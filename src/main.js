import '@fontsource-variable/bricolage-grotesque/standard.css';
import '@fontsource-variable/instrument-sans';
import './device.js';
import './styles/base.css';
import './styles/sections.css';
import './styles/contact.css';
import site from './data/site.json';
import { mockup } from './mockups.js';
import { startMotion } from './motion.js';
import { setupContact } from './contact.js';
import { setupTheme } from './theme.js';
import { setupPhotoRub } from './photo-rub.js';

const $ = (id) => document.getElementById(id);

// Hero numbers
$('stats').innerHTML = site.stats
  .map(
    (s) => `
    <li class="stat">
      <span class="stat-icon" aria-hidden="true">✦</span>
      <span class="stat-value" data-count="${s.value}">${s.value}</span>
      <span class="stat-label">${s.label}</span>
    </li>`
  )
  .join('');

// Skills
$('skills').innerHTML = site.skills
  .map(
    (g) => `
    <div class="skill-group">
      <h3 class="skill-title">${g.group}</h3>
      <ul class="chips">${g.items.map((i) => `<li>${i}</li>`).join('')}</ul>
    </div>`
  )
  .join('');

// Project cards
$('project-grid').innerHTML = site.projects
  .map(
    (p) => `
    <article class="card">
      <div class="card-art">${mockup(p.mockup)}</div>
      <div class="card-meta">
        <span>${p.type}</span>
        ${p.year ? `<span>${p.year}</span>` : ''}
      </div>
      <h3 class="card-title"><a href="/project.html?p=${p.slug}">${p.name}</a></h3>
      <p class="card-line">${p.line}</p>
      ${p.result ? `<p class="card-result">${p.result}</p>` : ''}
      <ul class="card-tech">${p.tech.map((t) => `<li>${t}</li>`).join('')}</ul>
      <div class="card-links">
        <a class="btn btn-primary btn-sm" href="${p.demo}" target="_blank" rel="noopener">Live demo <span class="btn-arrow" aria-hidden="true">↗</span></a>
        <a class="btn btn-outline btn-sm" href="${p.github}" target="_blank" rel="noopener">GitHub</a>
        <a class="card-more" href="/project.html?p=${p.slug}">Details <span aria-hidden="true">→</span></a>
      </div>
    </article>`
  )
  .join('');

// Journey
$('journey-list').innerHTML = site.journey
  .map(
    (j) => `
    <li class="entry">
      <span class="entry-when">${j.when}</span>
      <div>
        <h3 class="entry-title"><span class="entry-name">${j.title}</span> <span class="entry-where">· ${j.where}</span></h3>
        <p class="entry-line">${j.line}</p>
      </div>
    </li>`
  )
  .join('');

// Currently learning
$('learning-list').innerHTML = site.learning
  .map(
    (l) => `
    <li class="learn">
      <span class="learn-tag"><span class="learn-dot" aria-hidden="true"></span>${l.tag}</span>
      <h3 class="learn-name">${l.name}</h3>
      <p class="learn-line">${l.line}</p>
    </li>`
  )
  .join('');

// Contact
setupContact(site.contact);

// Phones: a small "Hire me" button once the hero's own button has scrolled away,
// hidden again when Contact is in view.
const pill = $('hire-pill');
const seen = { hero: true, contact: false };
const updatePill = () => {
  const show = !seen.hero && !seen.contact;
  pill.classList.toggle('show', show);
  pill.setAttribute('aria-hidden', String(!show));
  pill.tabIndex = show ? 0 : -1;
};
const watch = (el, key) =>
  new IntersectionObserver(([e]) => {
    seen[key] = e.isIntersecting;
    updatePill();
  }).observe(el);
watch(document.querySelector('.hero-actions'), 'hero');
watch($('contact'), 'contact');

setupTheme();
setupPhotoRub();

$('year').textContent = new Date().getFullYear();

startMotion();
