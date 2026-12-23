import '@fontsource-variable/bricolage-grotesque/standard.css';
import '@fontsource-variable/instrument-sans';
import './styles/base.css';
import './styles/sections.css';
import site from './data/site.json';
import { mockup, sketchScene } from './mockups.js';
import { startMotion } from './motion.js';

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
      <h3 class="card-title">${p.name}</h3>
      <p class="card-line">${p.line}</p>
      ${p.result ? `<p class="card-result">${p.result}</p>` : ''}
      <ul class="card-tech">${p.tech.map((t) => `<li>${t}</li>`).join('')}</ul>
      <div class="card-links">
        <a class="btn btn-primary btn-sm" href="${p.demo}" target="_blank" rel="noopener">Live demo <span class="btn-arrow" aria-hidden="true">↗</span></a>
        <a class="btn btn-outline btn-sm" href="${p.github}" target="_blank" rel="noopener">GitHub</a>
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

// Sketch-to-live slider
$('compare-sketch').innerHTML = sketchScene('sketch');
$('compare-live').innerHTML = sketchScene('live');
const compare = $('compare');
const range = $('compare-range');
const setPos = () => compare.style.setProperty('--pos', `${range.value}%`);
range.addEventListener('input', setPos);
setPos();

// Contact
const { email, linkedin, github, formspree } = site.contact;
$('email-link').href = `mailto:${email}`;
$('email-link').textContent = email;
$('linkedin-link').href = linkedin;
$('github-link').href = github;

$('copy-email').addEventListener('click', async (e) => {
  const btn = e.currentTarget;
  try {
    await navigator.clipboard.writeText(email);
    btn.textContent = 'Copied';
  } catch {
    btn.textContent = 'Press Ctrl+C';
  }
  setTimeout(() => (btn.textContent = 'Copy'), 1800);
});

const form = $('contact-form');
const status = $('form-status');
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (formspree.includes('YOUR_FORM_ID')) {
    status.textContent = 'The form is not connected yet. Please email me instead.';
    return;
  }
  status.textContent = 'Sending…';
  try {
    const res = await fetch(formspree, {
      method: 'POST',
      body: new FormData(form),
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) throw new Error();
    form.reset();
    status.textContent = 'Thanks! I will get back to you soon.';
  } catch {
    status.textContent = 'Something went wrong. Please email me instead.';
  }
});

$('year').textContent = new Date().getFullYear();

startMotion();
